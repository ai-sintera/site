import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { validateStaticSite } from '../scripts/check-static-site.mjs';
import {
  appendJobOutputs,
  appendStepSummary,
  requireEnvironment,
} from './production-lib.mjs';

export function walkStaticFiles(directory, prefix = '') {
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
    if (entry.isDirectory()) return walkStaticFiles(absolute, relative);
    if (!entry.isFile()) {
      throw new Error(`Unsupported artifact file type: ${relative}`);
    }
    return [{ absolute, relative }];
  });
}

export function computeArtifactTreeSha256(directory) {
  const hash = createHash('sha256');
  const files = walkStaticFiles(directory);
  for (const file of files) {
    hash.update(file.relative);
    hash.update('\0');
    hash.update(readFileSync(file.absolute));
    hash.update('\0');
  }
  return { artifactTreeSha256: hash.digest('hex'), fileCount: files.length };
}

export function prepareProduction({ sourceDirectory, outputDirectory }) {
  if (
    !existsSync(sourceDirectory) ||
    !lstatSync(sourceDirectory).isDirectory()
  ) {
    throw new Error('Source artifact must be an existing real directory.');
  }
  if (existsSync(outputDirectory)) {
    throw new Error('Output directory must not already exist.');
  }
  const source = path.resolve(sourceDirectory);
  const output = path.resolve(outputDirectory);
  const relativeOutput = path.relative(source, output);
  if (
    relativeOutput === '' ||
    (!relativeOutput.startsWith(`..${path.sep}`) && relativeOutput !== '..')
  ) {
    throw new Error('Output directory must be outside the source artifact.');
  }

  const validation = validateStaticSite(source);
  if (validation.errors.length > 0) {
    throw new Error(
      `Source artifact failed static validation:\n${validation.errors.join('\n')}`,
    );
  }
  const sourceFiles = walkStaticFiles(source);
  if (sourceFiles.some((file) => file.relative === 'release.json')) {
    throw new Error(
      'Source artifact must not contain a pre-existing release.json.',
    );
  }
  const sourceTree = computeArtifactTreeSha256(source);

  mkdirSync(output, { recursive: false });
  for (const file of sourceFiles) {
    const destination = path.join(output, file.relative);
    mkdirSync(path.dirname(destination), { recursive: true });
    copyFileSync(file.absolute, destination);
  }
  const outputTree = computeArtifactTreeSha256(output);
  if (outputTree.artifactTreeSha256 !== sourceTree.artifactTreeSha256) {
    throw new Error('Copied artifact tree hash does not match its source.');
  }
  return outputTree;
}

function main() {
  const environment = process.env;
  const result = prepareProduction({
    sourceDirectory: requireEnvironment(environment, 'SOURCE_DIRECTORY'),
    outputDirectory: requireEnvironment(environment, 'OUTPUT_DIRECTORY'),
  });
  appendJobOutputs(environment, {
    artifact_tree_sha256: result.artifactTreeSha256,
    file_count: result.fileCount,
  });
  appendStepSummary(
    environment,
    `## Production artifact preparation\n\n- Static files: ${result.fileCount}\n- Artifact tree SHA-256: ${result.artifactTreeSha256}\n- Build or provider credential use: none`,
  );
  console.log(
    `Prepared ${result.fileCount} static files with tree hash ${result.artifactTreeSha256}.`,
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
