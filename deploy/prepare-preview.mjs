import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';

import { validateStaticSite } from '../scripts/check-static-site.mjs';
import {
  PREVIEW_RETENTION_DAYS,
  appendJobOutputs,
  appendStepSummary,
  previewBasePathFor,
  previewUrlFor,
  requireEnvironment,
  requirePrNumber,
  requireSha,
} from './preview-lib.mjs';

const URL_ATTRIBUTES = ['action', 'data', 'href', 'poster', 'src'];
const SRCSET_ATTRIBUTES = ['imagesrcset', 'srcset'];
const META_IMAGE_NAMES = new Set([
  'og:image',
  'og:image:url',
  'twitter:image',
  'twitter:image:src',
]);

function isRootRelative(value) {
  return /^\s*\/(?!\/)/.test(value);
}

function rewriteRootReference(value, basePath) {
  return value.replace(/^(\s*)\/(?!\/)/, `$1${basePath}`);
}

function rewriteSrcset(value, basePath) {
  return value.replace(
    /(^|,)(\s*)(\/(?!\/)[^\s,]+)/g,
    (_match, start, space, url) => {
      return `${start}${space}${rewriteRootReference(url, basePath)}`;
    },
  );
}

export function rewriteCss(css, basePath) {
  let rewritten = css.replace(
    /url\(\s*(['"]?)(.*?)\1\s*\)/g,
    (match, quote, raw) => {
      if (!isRootRelative(raw)) return match;
      return `url(${quote}${rewriteRootReference(raw, basePath)}${quote})`;
    },
  );
  rewritten = rewritten.replace(
    /(@import\s+)(['"])(\/(?!\/)[^'"]*)\2/g,
    (_match, prefix, quote, url) =>
      `${prefix}${quote}${basePath}${url.slice(1)}${quote}`,
  );
  return rewritten;
}

function forEachReference(document, callback) {
  for (const element of document.querySelectorAll('*')) {
    for (const attribute of URL_ATTRIBUTES) {
      const value = element.getAttribute(attribute);
      if (value !== undefined) callback(element, attribute, value, false);
    }
    for (const attribute of SRCSET_ATTRIBUTES) {
      const value = element.getAttribute(attribute);
      if (value !== undefined) callback(element, attribute, value, true);
    }
    if (element.tagName.toLowerCase() === 'meta') {
      const name =
        element.getAttribute('property') ?? element.getAttribute('name');
      const value = element.getAttribute('content');
      if (META_IMAGE_NAMES.has(name) && value !== undefined) {
        callback(element, 'content', value, false);
      }
    }
  }
}

export function rewriteHtml(html, basePath) {
  const document = parse(html);
  forEachReference(document, (element, attribute, value, srcset) => {
    const rewritten = srcset
      ? rewriteSrcset(value, basePath)
      : rewriteRootReference(value, basePath);
    if (rewritten !== value) element.setAttribute(attribute, rewritten);
  });
  for (const element of document.querySelectorAll('[style]')) {
    element.setAttribute(
      'style',
      rewriteCss(element.getAttribute('style'), basePath),
    );
  }
  for (const style of document.querySelectorAll('style')) {
    style.set_content(rewriteCss(style.text, basePath));
  }
  return document.toString();
}

function walk(directory, prefix = '') {
  const entries = readdirSync(directory, { withFileTypes: true }).sort(
    (left, right) => {
      return left.name < right.name ? -1 : left.name > right.name ? 1 : 0;
    },
  );
  return entries.flatMap((entry) => {
    if (
      entry.name.includes('\0') ||
      entry.name.includes('\\') ||
      entry.name === '.git'
    ) {
      throw new Error(
        `Unsafe artifact path segment: ${JSON.stringify(entry.name)}`,
      );
    }
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    const absolute = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(
        `Static artifact must not contain a symbolic link: ${relative}`,
      );
    }
    if (entry.isDirectory()) return walk(absolute, relative);
    if (!entry.isFile())
      throw new Error(`Unsupported artifact file type: ${relative}`);
    return [{ absolute, relative }];
  });
}

function assertNoRootReferences(files, basePath) {
  for (const file of files) {
    if (file.relative.endsWith('.html')) {
      const document = parse(readFileSync(file.absolute, 'utf8'));
      forEachReference(document, (_element, attribute, value, srcset) => {
        const values = srcset
          ? value.split(',').map((part) => part.trim())
          : [value];
        if (
          values.some(
            (item) => isRootRelative(item) && !item.trim().startsWith(basePath),
          )
        ) {
          throw new Error(
            `Unadapted root-relative ${attribute} in ${file.relative}.`,
          );
        }
      });
      for (const element of document.querySelectorAll('[style]')) {
        const style = element.getAttribute('style');
        const rootReferences = [
          ...style.matchAll(/url\(\s*(['"]?)(\/(?!\/)[^'")\s]*)\1\s*\)/g),
          ...style.matchAll(/@import\s+(['"])(\/(?!\/)[^'"]*)\1/g),
        ];
        if (rootReferences.some((match) => !match[2].startsWith(basePath))) {
          throw new Error(
            `Unadapted root-relative inline CSS in ${file.relative}.`,
          );
        }
      }
    } else if (file.relative.endsWith('.css')) {
      const css = readFileSync(file.absolute, 'utf8');
      const rootReferences = [
        ...css.matchAll(/url\(\s*(['"]?)(\/(?!\/)[^'")\s]*)\1\s*\)/g),
        ...css.matchAll(/@import\s+(['"])(\/(?!\/)[^'"]*)\1/g),
      ];
      if (rootReferences.some((match) => !match[2].startsWith(basePath))) {
        throw new Error(
          `Unadapted root-relative CSS reference in ${file.relative}.`,
        );
      }
    }
  }
}

function validTimestamp(value, name) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()))
    throw new Error(`${name} must be an ISO timestamp.`);
  return date.toISOString();
}

export function preparePreview({
  sourceDirectory,
  outputDirectory,
  prNumber,
  sourceRevision,
  buildRevision,
  artifactId,
  artifactDigest,
  builtAtUtc,
  now = new Date(),
}) {
  const number = requirePrNumber(prNumber);
  requireSha(sourceRevision, 'sourceRevision');
  requireSha(buildRevision, 'buildRevision');
  if (!Number.isSafeInteger(Number(artifactId)) || Number(artifactId) <= 0) {
    throw new Error('artifactId must be a positive integer.');
  }
  if (!/^sha256:[0-9a-f]{64}$/.test(artifactDigest ?? '')) {
    throw new Error('artifactDigest must contain a valid SHA-256 digest.');
  }
  if (!existsSync(sourceDirectory))
    throw new Error('Source artifact directory does not exist.');
  if (existsSync(outputDirectory))
    throw new Error('Output directory must not already exist.');

  const validation = validateStaticSite(sourceDirectory);
  if (validation.errors.length > 0) {
    throw new Error(
      `Source artifact failed static validation:\n${validation.errors.join('\n')}`,
    );
  }
  const sourceFiles = walk(sourceDirectory);
  const treeHash = createHash('sha256');
  for (const file of sourceFiles) {
    treeHash.update(file.relative);
    treeHash.update('\0');
    treeHash.update(readFileSync(file.absolute));
    treeHash.update('\0');
  }

  mkdirSync(outputDirectory, { recursive: false });
  const basePath = previewBasePathFor(number);
  for (const file of sourceFiles) {
    const destination = path.join(outputDirectory, file.relative);
    mkdirSync(path.dirname(destination), { recursive: true });
    if (file.relative.endsWith('.html')) {
      writeFileSync(
        destination,
        rewriteHtml(readFileSync(file.absolute, 'utf8'), basePath),
        'utf8',
      );
    } else if (file.relative.endsWith('.css')) {
      writeFileSync(
        destination,
        rewriteCss(readFileSync(file.absolute, 'utf8'), basePath),
        'utf8',
      );
    } else {
      copyFileSync(file.absolute, destination);
    }
  }

  const preparedAt = validTimestamp(now, 'preparedAtUtc');
  const expiresAt = new Date(
    new Date(preparedAt).getTime() +
      PREVIEW_RETENTION_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();
  const metadata = {
    schemaVersion: 1,
    prNumber: number,
    sourceRevision,
    buildRevision,
    artifactId: Number(artifactId),
    artifactSha256: artifactDigest.slice('sha256:'.length),
    artifactTreeSha256: treeHash.digest('hex'),
    builtAtUtc: validTimestamp(builtAtUtc, 'builtAtUtc'),
    preparedAtUtc: preparedAt,
    expiresAtUtc: expiresAt,
    previewUrl: previewUrlFor(number),
  };
  writeFileSync(
    path.join(outputDirectory, 'preview.json'),
    `${JSON.stringify(metadata, null, 2)}\n`,
    'utf8',
  );
  const outputFiles = walk(outputDirectory).map((file) => ({
    ...file,
    absolute: file.absolute,
  }));
  assertNoRootReferences(outputFiles, basePath);
  return metadata;
}

function main() {
  const environment = process.env;
  const metadata = preparePreview({
    sourceDirectory: requireEnvironment(environment, 'SOURCE_DIRECTORY'),
    outputDirectory: requireEnvironment(environment, 'OUTPUT_DIRECTORY'),
    prNumber: requireEnvironment(environment, 'PR_NUMBER'),
    sourceRevision: requireEnvironment(environment, 'PR_HEAD_SHA'),
    buildRevision: requireEnvironment(environment, 'BUILD_SHA'),
    artifactId: requireEnvironment(environment, 'ARTIFACT_ID'),
    artifactDigest: requireEnvironment(environment, 'ARTIFACT_DIGEST'),
    builtAtUtc: requireEnvironment(environment, 'BUILT_AT_UTC'),
  });
  appendJobOutputs(environment, {
    artifact_sha256: metadata.artifactSha256,
    artifact_tree_sha256: metadata.artifactTreeSha256,
    prepared_at_utc: metadata.preparedAtUtc,
    expires_at_utc: metadata.expiresAtUtc,
  });
  appendStepSummary(
    environment,
    `## Preview preparation\n\n- Preview: ${metadata.previewUrl}\n- Pull request head: ${metadata.sourceRevision}\n- Tested CI build: ${metadata.buildRevision}\n- Artifact SHA-256: ${metadata.artifactSha256}\n- Expires: ${metadata.expiresAtUtc}`,
  );
  console.log(
    `Prepared ${metadata.previewUrl} from artifact ${metadata.artifactId}.`,
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
