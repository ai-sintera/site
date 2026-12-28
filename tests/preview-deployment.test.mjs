import assert from 'node:assert/strict';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  previewBasePathFor,
  previewComment,
  previewUrlFor,
  reportConclusion,
  selectSourceArtifact,
} from '../deploy/preview-lib.mjs';
import {
  preparePreview,
  rewriteCss,
  rewriteHtml,
} from '../deploy/prepare-preview.mjs';
import { planCleanup } from '../deploy/cleanup-preview.mjs';

const SHA = 'a'.repeat(40);
const BUILD_SHA = 'b'.repeat(40);
const DIGEST = `sha256:${'c'.repeat(64)}`;

function temporaryDirectory(t, prefix) {
  const directory = mkdtempSync(path.join(tmpdir(), prefix));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function write(root, name, contents = 'fixture') {
  const file = path.join(root, name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

function fixtureHtml() {
  return `<!doctype html><html lang="en"><head><title>Fixture</title>
<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/style.css">
<meta property="og:title" content="Fixture"><meta property="og:description" content="Static fixture">
<meta property="og:image" content="/social.png"><meta name="twitter:card" content="summary_large_image">
</head><body><a href="#main-content">Skip to content</a><main id="main-content"><h1>Fixture</h1>
<a href="/">Home</a><img src="/image.svg" alt=""></main></body></html>`;
}

function sourceFixture(t) {
  const source = temporaryDirectory(t, 'sintera-preview-source-');
  write(source, 'index.html', fixtureHtml());
  write(source, 'favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  write(source, 'image.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  write(source, 'social.png', 'png fixture');
  write(source, 'style.css', '@font-face { src: url("/font.woff2"); }');
  write(source, 'font.woff2', 'font fixture');
  return source;
}

function options(source, output, overrides = {}) {
  return {
    sourceDirectory: source,
    outputDirectory: output,
    prNumber: 17,
    sourceRevision: SHA,
    buildRevision: BUILD_SHA,
    artifactId: 12345,
    artifactDigest: DIGEST,
    builtAtUtc: '2026-12-27T20:00:00.000Z',
    now: new Date('2026-12-27T21:00:00.000Z'),
    ...overrides,
  };
}

test('preview paths and URLs are unique HTTPS paths without query data', () => {
  assert.equal(previewBasePathFor(17), '/site/previews/pr-17/');
  assert.equal(
    previewUrlFor(17),
    'https://ai-sintera.github.io/site/previews/pr-17/',
  );
  for (const invalid of [0, -1, 1.5, '17?token=secret', '17/..', '', null]) {
    assert.throws(() => previewUrlFor(invalid), /positive integer/);
  }
});

test('artifact selection accepts only one unexpired same-run revision-labelled artifact', () => {
  const artifact = {
    id: 123,
    name: `site-dist-${BUILD_SHA}`,
    expired: false,
    digest: DIGEST,
    workflow_run: { id: 999 },
  };
  assert.deepEqual(selectSourceArtifact([artifact], 999), {
    id: 123,
    buildRevision: BUILD_SHA,
    digest: DIGEST,
  });
  assert.throws(() => selectSourceArtifact([], 999), /exactly one/);
  assert.throws(
    () => selectSourceArtifact([artifact, artifact], 999),
    /exactly one/,
  );
  assert.throws(
    () => selectSourceArtifact([{ ...artifact, expired: true }], 999),
    /exactly one/,
  );
  assert.throws(
    () =>
      selectSourceArtifact([{ ...artifact, workflow_run: { id: 998 } }], 999),
    /exactly one/,
  );
  assert.throws(
    () => selectSourceArtifact([{ ...artifact, name: 'site-dist-old' }], 999),
    /exactly one/,
  );
  assert.throws(
    () => selectSourceArtifact([{ ...artifact, digest: 'not-a-digest' }], 999),
    /digest/,
  );
});

test('report conclusion fails closed for every dependency result combination', () => {
  const results = ['success', 'failure', 'cancelled', 'skipped'];
  for (const resolve of results) {
    for (const prepare of results) {
      for (const publish of results) {
        const expected =
          resolve === 'success' &&
          prepare === 'success' &&
          publish === 'success'
            ? 'success'
            : [resolve, prepare, publish].includes('cancelled')
              ? 'cancelled'
              : 'failure';
        assert.equal(reportConclusion({ resolve, prepare, publish }), expected);
      }
    }
  }
});

test('PR preview comment contains provenance and retention but no sensitive query', () => {
  const comment = previewComment({
    prNumber: 17,
    sourceRevision: SHA,
    buildRevision: BUILD_SHA,
    artifactSha256: 'c'.repeat(64),
    expiresAtUtc: '2027-01-26T21:00:00.000Z',
  });
  assert.match(comment, /<!-- sintera-preview -->/);
  assert.match(
    comment,
    /https:\/\/ai-sintera.github.io\/site\/previews\/pr-17\//,
  );
  assert.match(comment, /30-day expiry/);
  assert.doesNotMatch(comment, /[?&](?:token|access_token|key|secret)=/i);
});

test('HTML and CSS adaptation rewrites only root-relative local references', () => {
  const base = previewBasePathFor(17);
  const html = rewriteHtml(
    `<html><head><link rel="stylesheet" href="/style.css"><meta property="og:image" content="/social.png"></head>` +
      `<body style="background-image:url('/bg.png')"><a href="/">Home</a><a href="#main">Fragment</a>` +
      `<a href="https://example.com/a">External</a><img srcset="/one.png 1x, /two.png 2x" src="/one.png">` +
      `<img src="data:image/png;base64,AA=="><script src="//cdn.example/x.js"></script></body></html>`,
    base,
  );
  for (const expected of [
    `href="${base}"`,
    `href="${base}style.css"`,
    `content="${base}social.png"`,
    `src="${base}one.png"`,
    `${base}one.png 1x, ${base}two.png 2x`,
    `url('${base}bg.png')`,
  ]) {
    assert.ok(html.includes(expected), expected);
  }
  assert.match(html, /href="#main"/);
  assert.match(html, /https:\/\/example.com\/a/);
  assert.match(html, /data:image\/png;base64,AA==/);
  assert.match(html, /src="\/\/cdn.example\/x.js"/);

  const css = rewriteCss(
    `@import "/import.css";a{background:url(/a.png)}b{background:url("//cdn/x")}c{background:url(data:image/png;base64,AA==)}`,
    base,
  );
  assert.ok(css.includes(`@import "${base}import.css"`));
  assert.ok(css.includes(`url(${base}a.png)`));
  assert.ok(css.includes(`url("//cdn/x")`));
  assert.ok(css.includes('url(data:image/png;base64,AA==)'));
});

test('preparation validates, adapts, and emits deterministic public provenance', (t) => {
  const source = sourceFixture(t);
  const parent = temporaryDirectory(t, 'sintera-preview-output-');
  const output = path.join(parent, 'prepared');
  const first = preparePreview(options(source, output));
  assert.equal(first.sourceRevision, SHA);
  assert.equal(first.buildRevision, BUILD_SHA);
  assert.equal(first.artifactSha256, 'c'.repeat(64));
  assert.equal(first.builtAtUtc, '2026-12-27T20:00:00.000Z');
  assert.equal(first.preparedAtUtc, '2026-12-27T21:00:00.000Z');
  assert.equal(first.expiresAtUtc, '2027-01-26T21:00:00.000Z');
  assert.match(first.artifactTreeSha256, /^[0-9a-f]{64}$/);
  assert.equal(first.prNumber, 17);
  assert.doesNotMatch(JSON.stringify(first), /token|secret|email/i);

  const deployedHtml = readFileSync(path.join(output, 'index.html'), 'utf8');
  const deployedCss = readFileSync(path.join(output, 'style.css'), 'utf8');
  assert.match(deployedHtml, /\/site\/previews\/pr-17\/image.svg/);
  assert.match(deployedCss, /\/site\/previews\/pr-17\/font.woff2/);
  assert.deepEqual(
    JSON.parse(readFileSync(path.join(output, 'preview.json'), 'utf8')),
    first,
  );

  rmSync(output, { recursive: true });
  const second = preparePreview(options(source, output));
  assert.deepEqual(second, first);
});

test('preparation rejects symlinks, unsafe metadata, and reused output directories', (t) => {
  const source = sourceFixture(t);
  symlinkSync('/etc/passwd', path.join(source, 'leak'));
  const parent = temporaryDirectory(t, 'sintera-preview-output-');
  assert.throws(
    () => preparePreview(options(source, path.join(parent, 'prepared'))),
    /symbolic link/,
  );

  const validSource = sourceFixture(t);
  const output = path.join(parent, 'existing');
  mkdirSync(output);
  assert.throws(
    () => preparePreview(options(validSource, output)),
    /must not already exist/,
  );
  assert.throws(
    () =>
      preparePreview(
        options(validSource, path.join(parent, 'bad-sha'), {
          sourceRevision: 'main',
        }),
      ),
    /sourceRevision/,
  );
});

test('close cleanup removes only the requested PR directory', async (t) => {
  const pages = temporaryDirectory(t, 'sintera-preview-pages-');
  write(pages, 'previews/pr-1/index.html', 'one');
  write(pages, 'previews/pr-2/index.html', 'two');
  const removed = await planCleanup({
    pagesDirectory: pages,
    mode: 'closed',
    prNumber: 1,
  });
  assert.deepEqual(removed, [1]);
  assert.throws(() =>
    readFileSync(path.join(pages, 'previews/pr-1/index.html')),
  );
  assert.equal(
    readFileSync(path.join(pages, 'previews/pr-2/index.html'), 'utf8'),
    'two',
  );
  assert.deepEqual(
    await planCleanup({ pagesDirectory: pages, mode: 'closed', prNumber: 1 }),
    [],
  );
});

test('scheduled cleanup removes expired and closed previews but retains active ones', async (t) => {
  const pages = temporaryDirectory(t, 'sintera-preview-pages-');
  const metadata = (expiry) =>
    JSON.stringify({ expiresAtUtc: expiry, sourceRevision: SHA });
  write(
    pages,
    'previews/pr-1/preview.json',
    metadata('2026-12-27T00:00:00.000Z'),
  );
  write(
    pages,
    'previews/pr-2/preview.json',
    metadata('2027-02-01T00:00:00.000Z'),
  );
  write(
    pages,
    'previews/pr-3/preview.json',
    metadata('2027-02-01T00:00:00.000Z'),
  );
  write(pages, 'previews/pr-4/index.html', 'unknown metadata');
  const states = { 2: 'closed', 3: 'open', 4: 'open' };
  const removed = await planCleanup({
    pagesDirectory: pages,
    mode: 'schedule',
    now: new Date('2027-01-01T00:00:00.000Z'),
    getPullRequest: async (number) => ({ state: states[number] }),
  });
  assert.deepEqual(removed, [1, 2]);
  assert.equal(
    JSON.parse(readFileSync(path.join(pages, 'previews/pr-3/preview.json')))
      .expiresAtUtc,
    '2027-02-01T00:00:00.000Z',
  );
  assert.equal(
    readFileSync(path.join(pages, 'previews/pr-4/index.html'), 'utf8'),
    'unknown metadata',
  );
});
