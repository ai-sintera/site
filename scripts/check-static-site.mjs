import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';

const STATIC_ORIGIN = 'https://static.sintera.invalid';
const ASSET_LINK_RELATIONS = new Set([
  'apple-touch-icon',
  'icon',
  'manifest',
  'modulepreload',
  'preload',
  'stylesheet',
]);

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(absolute);
    return entry.isFile() ? [absolute] : [];
  });
}

function relative(directory, file) {
  return path.relative(directory, file).split(path.sep).join('/');
}

function routeFor(directory, file) {
  const name = relative(directory, file);
  if (name === 'index.html') return '/';
  if (name.endsWith('/index.html')) return `/${name.slice(0, -10)}`;
  return `/${name}`;
}

function safeOutputPath(root, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    throw new Error(`invalid URL encoding in ${pathname}`);
  }
  if (decoded.includes('\0') || decoded.split('/').includes('..')) {
    throw new Error(`unsafe output path ${pathname}`);
  }
  const candidate = path.resolve(root, `.${decoded}`);
  if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) {
    throw new Error(`output path escapes dist: ${pathname}`);
  }
  return candidate;
}

function isFile(file) {
  return existsSync(file) && statSync(file).isFile();
}

function findLinkTarget(root, pathname) {
  const exact = safeOutputPath(root, pathname);
  if (pathname.endsWith('/')) return path.join(exact, 'index.html');
  if (isFile(exact)) return exact;
  const directoryIndex = path.join(exact, 'index.html');
  if (isFile(directoryIndex)) return directoryIndex;
  const htmlFile = `${exact}.html`;
  if (isFile(htmlFile)) return htmlFile;
  return exact;
}

function parseReference(raw, route) {
  if (!raw || !raw.trim()) throw new Error('empty URL');
  if (
    Array.from(raw).some((character) => {
      const code = character.charCodeAt(0);
      return code <= 0x1f || code === 0x7f;
    })
  ) {
    throw new Error(`control character in URL ${JSON.stringify(raw)}`);
  }
  return new URL(raw.trim(), new URL(route, STATIC_ORIGIN));
}

function metaContent(document, selector) {
  return document.querySelector(selector)?.getAttribute('content')?.trim();
}

function srcsetUrls(value) {
  return value
    .split(',')
    .map((candidate) => candidate.trim().split(/\s+/)[0])
    .filter(Boolean);
}

export function validateStaticSite(directory) {
  const root = path.resolve(directory);
  const errors = [];
  const assets = new Set();
  let linkCount = 0;
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    return {
      errors: [`static output directory does not exist: ${directory}`],
      summary: { pages: 0, links: 0, assets: 0, stylesheets: 0 },
    };
  }

  const files = walk(root);
  const htmlFiles = files.filter((file) => file.endsWith('.html'));
  if (htmlFiles.length === 0) errors.push('dist contains no HTML pages');
  if (!isFile(path.join(root, 'index.html'))) {
    errors.push('dist/index.html is missing');
  }

  const pages = new Map();
  for (const file of htmlFiles) {
    const route = routeFor(root, file);
    const document = parse(readFileSync(file, 'utf8'));
    const ids = new Set();
    for (const element of document.querySelectorAll('[id]')) {
      const id = element.getAttribute('id');
      if (!id) continue;
      if (ids.has(id)) errors.push(`${route}: duplicate id "${id}"`);
      ids.add(id);
    }

    if (!document.querySelector('html')?.getAttribute('lang')?.trim()) {
      errors.push(`${route}: missing html lang`);
    }
    if (document.querySelectorAll('main').length !== 1) {
      errors.push(`${route}: expected exactly one main landmark`);
    }
    if (document.querySelectorAll('h1').length !== 1) {
      errors.push(`${route}: expected exactly one h1`);
    }
    if (!document.querySelector('a[href="#main-content"]')) {
      errors.push(`${route}: missing skip link to #main-content`);
    }
    for (const image of document.querySelectorAll('img')) {
      if (image.getAttribute('alt') === undefined) {
        errors.push(`${route}: image is missing an alt attribute`);
      }
    }

    const references = [];
    for (const anchor of document.querySelectorAll('a')) {
      const href = anchor.getAttribute('href');
      if (href !== undefined) {
        references.push({ kind: 'link', raw: href, source: 'a[href]' });
      }
    }

    const icon = document
      .querySelectorAll('link')
      .find((link) =>
        (link.getAttribute('rel') ?? '').split(/\s+/).includes('icon'),
      );
    if (!icon) errors.push(`${route}: missing favicon link`);

    for (const link of document.querySelectorAll('link[href]')) {
      const relations = (link.getAttribute('rel') ?? '').split(/\s+/);
      if (relations.some((relation) => ASSET_LINK_RELATIONS.has(relation))) {
        references.push({
          kind: 'asset',
          raw: link.getAttribute('href'),
          source: `link[rel="${relations.join(' ')}"]`,
        });
      }
    }
    for (const element of document.querySelectorAll('[src]')) {
      references.push({
        kind: 'asset',
        raw: element.getAttribute('src'),
        source: `${element.tagName.toLowerCase()}[src]`,
      });
    }
    for (const element of document.querySelectorAll('[srcset]')) {
      for (const raw of srcsetUrls(element.getAttribute('srcset') ?? '')) {
        references.push({ kind: 'asset', raw, source: 'img/source[srcset]' });
      }
    }

    for (const [selector, label] of [
      ['meta[property="og:title"]', 'og:title'],
      ['meta[property="og:description"]', 'og:description'],
      ['meta[property="og:image"]', 'og:image'],
      ['meta[name="twitter:card"]', 'twitter:card'],
    ]) {
      const content = metaContent(document, selector);
      if (!content) errors.push(`${route}: missing or empty ${label}`);
      if (label === 'og:image' && content) {
        references.push({ kind: 'asset', raw: content, source: label });
      }
    }
    const twitterImage = metaContent(document, 'meta[name="twitter:image"]');
    if (twitterImage) {
      references.push({
        kind: 'asset',
        raw: twitterImage,
        source: 'twitter:image',
      });
    }
    pages.set(file, { route, ids, references });
  }

  for (const page of pages.values()) {
    for (const reference of page.references) {
      let url;
      try {
        url = parseReference(reference.raw, page.route);
      } catch (error) {
        errors.push(`${page.route}: ${reference.source}: ${error.message}`);
        continue;
      }
      if (url.origin !== STATIC_ORIGIN) {
        if (
          reference.kind === 'link' &&
          ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)
        ) {
          continue;
        }
        if (reference.kind === 'asset' && url.protocol === 'data:') continue;
        errors.push(
          `${page.route}: external or unsupported asset ${reference.source}: ${reference.raw}`,
        );
        continue;
      }
      if (url.protocol !== 'https:') {
        errors.push(
          `${page.route}: unsupported URL scheme in ${reference.source}: ${reference.raw}`,
        );
        continue;
      }

      let target;
      try {
        target =
          reference.kind === 'asset'
            ? safeOutputPath(root, url.pathname)
            : findLinkTarget(root, url.pathname);
      } catch (error) {
        errors.push(`${page.route}: ${reference.source}: ${error.message}`);
        continue;
      }
      if (!isFile(target)) {
        const label = reference.kind === 'asset' ? 'asset' : 'internal link';
        errors.push(
          `${page.route}: missing ${label} ${url.pathname} from ${reference.source}`,
        );
        continue;
      }
      if (reference.kind === 'asset') assets.add(target);
      else linkCount += 1;

      if (url.hash) {
        const targetPage = pages.get(target);
        if (!targetPage) {
          errors.push(
            `${page.route}: fragment target is not HTML: ${reference.raw}`,
          );
          continue;
        }
        let fragment;
        try {
          fragment = decodeURIComponent(url.hash.slice(1));
        } catch {
          errors.push(
            `${page.route}: invalid fragment encoding: ${reference.raw}`,
          );
          continue;
        }
        if (!targetPage.ids.has(fragment)) {
          errors.push(
            `${page.route}: missing fragment #${fragment} in ${targetPage.route}`,
          );
        }
      } else if (reference.kind === 'link' && reference.raw.includes('#')) {
        errors.push(`${page.route}: empty fragment in ${reference.raw}`);
      }
    }
  }

  const stylesheets = files.filter((file) => file.endsWith('.css'));
  for (const stylesheet of stylesheets) {
    const route = `/${relative(root, stylesheet)}`;
    const css = readFileSync(stylesheet, 'utf8');
    for (const match of css.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/g)) {
      const raw = match[2];
      if (raw.startsWith('data:') || raw.startsWith('#')) continue;
      let url;
      try {
        url = parseReference(raw, route);
      } catch (error) {
        errors.push(`${route}: ${error.message}`);
        continue;
      }
      if (url.origin !== STATIC_ORIGIN) {
        errors.push(`${route}: external CSS asset ${raw}`);
        continue;
      }
      try {
        const target = safeOutputPath(root, url.pathname);
        if (!isFile(target)) errors.push(`${route}: missing CSS asset ${raw}`);
        else assets.add(target);
      } catch (error) {
        errors.push(`${route}: ${error.message}`);
      }
    }
  }

  return {
    errors,
    summary: {
      pages: pages.size,
      links: linkCount,
      assets: assets.size,
      stylesheets: stylesheets.length,
    },
  };
}

function main() {
  const directory = process.argv[2] ?? 'dist';
  const { errors, summary } = validateStaticSite(directory);
  if (errors.length > 0) {
    for (const error of errors) console.error(`ERROR: ${error}`);
    console.error(
      `Static site validation failed with ${errors.length} error(s).`,
    );
    process.exitCode = 1;
    return;
  }
  console.log(
    `Static site validation passed: ${summary.pages} HTML page(s), ` +
      `${summary.links} internal link(s), ${summary.assets} asset(s), ` +
      `${summary.stylesheets} stylesheet(s).`,
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
