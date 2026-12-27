import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { validateStaticSite } from '../scripts/check-static-site.mjs';

function write(root, name, contents = 'fixture') {
  const file = path.join(root, name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

function html({ head = '', body = '' } = {}) {
  return `<!doctype html>
<html lang="en">
  <head>
    <title>Fixture</title>
    <link rel="icon" href="/favicon.svg">
    <link rel="stylesheet" href="/style.css">
    <meta property="og:title" content="Fixture">
    <meta property="og:description" content="Static fixture">
    <meta property="og:image" content="/social.png">
    <meta name="twitter:card" content="summary_large_image">
    ${head}
  </head>
  <body>
    <a href="#main-content">Skip to content</a>
    <main id="main-content">
      <h1>Fixture</h1>
      <section id="overview"><a href="#overview">Overview</a></section>
      <img src="/image.svg" alt="">
      <a href="https://example.com/docs">External documentation</a>
      ${body}
    </main>
  </body>
</html>`;
}

function fixture(t, options) {
  const root = mkdtempSync(path.join(tmpdir(), 'sintera-static-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  write(root, 'index.html', html(options));
  write(root, 'favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  write(root, 'image.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  write(root, 'social.png', 'png fixture');
  write(root, 'style.css', '@font-face { src: url("./font.woff2"); }');
  write(root, 'font.woff2', 'font fixture');
  return root;
}

test('accepts a complete static page and local assets', (t) => {
  const root = fixture(t);
  const result = validateStaticSite(root);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.summary, {
    pages: 1,
    links: 2,
    assets: 5,
    stylesheets: 1,
  });
});

test('rejects a missing internal route', (t) => {
  const root = fixture(t, { body: '<a href="/missing/">Missing</a>' });
  const { errors } = validateStaticSite(root);
  assert.ok(
    errors.some((error) => error.includes('missing internal link /missing/')),
  );
});

test('rejects a missing HTML asset', (t) => {
  const root = fixture(t, {
    head: '<link rel="preload" href="/missing.woff2" as="font">',
  });
  const { errors } = validateStaticSite(root);
  assert.ok(
    errors.some((error) => error.includes('missing asset /missing.woff2')),
  );
});

test('rejects a missing fragment target', (t) => {
  const root = fixture(t, { body: '<a href="#missing">Missing</a>' });
  const { errors } = validateStaticSite(root);
  assert.ok(
    errors.some((error) => error.includes('missing fragment #missing')),
  );
});

test('rejects a missing CSS font asset', (t) => {
  const root = fixture(t);
  write(root, 'style.css', '@font-face { src: url("/missing.woff2"); }');
  const { errors } = validateStaticSite(root);
  assert.ok(
    errors.some((error) => error.includes('missing CSS asset /missing.woff2')),
  );
});

test('rejects third-party asset requests', (t) => {
  const root = fixture(t, {
    head: '<script src="https://example.com/tracker.js"></script>',
  });
  const { errors } = validateStaticSite(root);
  assert.ok(
    errors.some((error) => error.includes('external or unsupported asset')),
  );
});

test('reports required shell and metadata omissions together', (t) => {
  const root = fixture(t);
  write(root, 'index.html', '<html><head></head><body></body></html>');
  const { errors } = validateStaticSite(root);
  for (const expected of [
    'missing html lang',
    'exactly one main landmark',
    'exactly one h1',
    'missing skip link',
    'missing favicon link',
    'og:title',
    'og:description',
    'og:image',
    'twitter:card',
  ]) {
    assert.ok(
      errors.some((error) => error.includes(expected)),
      expected,
    );
  }
});

test('rejects duplicate fragment identifiers', (t) => {
  const root = fixture(t, {
    body: '<p id="duplicate"></p><span id="duplicate"></span>',
  });
  const { errors } = validateStaticSite(root);
  assert.ok(errors.some((error) => error.includes('duplicate id "duplicate"')));
});

test('rejects encoded traversal outside static output', (t) => {
  const root = fixture(t, {
    body: '<a href="/%2e%2e%2fpackage.json">Outside</a>',
  });
  const { errors } = validateStaticSite(root);
  assert.ok(errors.some((error) => error.includes('unsafe output path')));
});

test('reports an absent output directory', (t) => {
  const root = path.join(
    mkdtempSync(path.join(tmpdir(), 'sintera-static-')),
    'dist',
  );
  t.after(() => rmSync(path.dirname(root), { recursive: true, force: true }));
  const { errors } = validateStaticSite(root);
  assert.deepEqual(errors, [`static output directory does not exist: ${root}`]);
});
