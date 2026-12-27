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
  assertDeploymentMatchesRelease,
  assertProjectConfiguration,
  isSuccessfulProductionDeployment,
  previousCanonicalDeploymentId,
  requireProductionUrl,
  resolveSourceRun,
  selectRollbackTarget,
  validateReleaseMetadata,
} from '../deploy/production-lib.mjs';
import { prepareProduction } from '../deploy/prepare-production.mjs';
import { finalizeProduction } from '../deploy/finalize-production.mjs';
import { verifyPublicRelease } from '../deploy/verify-public-release.mjs';
import { executeRollback } from '../deploy/rollback-production.mjs';

const SHA = 'a'.repeat(40);
const OTHER_SHA = 'b'.repeat(40);
const DIGEST = 'c'.repeat(64);
const TREE_DIGEST = 'd'.repeat(64);
const BUILT_AT = '2026-12-27T20:00:00.000Z';
const DEPLOYED_AT = '2026-12-27T21:00:00.000Z';
const ID_A = '11111111-1111-4111-8111-111111111111';
const ID_B = '22222222-2222-4222-8222-222222222222';
const ID_C = '33333333-3333-4333-8333-333333333333';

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
  const source = temporaryDirectory(t, 'sintera-production-source-');
  write(source, 'index.html', fixtureHtml());
  write(source, 'favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  write(source, 'image.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
  write(source, 'social.png', 'png fixture');
  write(source, 'style.css', '@font-face { src: url("/font.woff2"); }');
  write(source, 'font.woff2', 'font fixture');
  return source;
}

function validMetadata() {
  return {
    schemaVersion: 1,
    sourceRevision: SHA,
    buildRevision: SHA,
    artifactId: 12345,
    artifactSha256: DIGEST,
    artifactTreeSha256: TREE_DIGEST,
    builtAtUtc: BUILT_AT,
    deployedAtUtc: DEPLOYED_AT,
  };
}

function validSource(overrides = {}) {
  const run = {
    id: 987,
    name: 'Pull Request CI',
    event: 'push',
    status: 'completed',
    conclusion: 'success',
    head_branch: 'main',
    head_sha: SHA,
    head_repository: { full_name: 'ai-sintera/site' },
    run_started_at: BUILT_AT,
    created_at: BUILT_AT,
    ...overrides.run,
  };
  const jobs = [
    { name: 'Site quality and build', conclusion: 'success' },
    { name: 'SDD validation', conclusion: 'success' },
    { name: 'Required PR checks', conclusion: 'success' },
  ];
  const artifacts = [
    {
      id: 12345,
      name: `site-dist-${SHA}`,
      expired: false,
      digest: `sha256:${DIGEST}`,
      workflow_run: { id: 987 },
    },
  ];
  return {
    run,
    jobs: overrides.jobs ?? jobs,
    artifacts: overrides.artifacts ?? artifacts,
    currentMainRevision: overrides.currentMainRevision ?? SHA,
  };
}

function deployment(id, createdOn, sourceRevision = SHA, overrides = {}) {
  return {
    id,
    environment: 'production',
    is_skipped: false,
    created_on: createdOn,
    url: `https://${id}.example.pages.dev/`,
    latest_stage: { name: 'deploy', status: 'success' },
    stages: [{ name: 'deploy', status: 'success' }],
    deployment_trigger: {
      metadata: {
        branch: 'main',
        commit_hash: sourceRevision,
        commit_dirty: false,
      },
    },
    ...overrides,
  };
}

function projectWith(current, projectName = 'sintera-site') {
  return {
    name: projectName,
    production_branch: 'main',
    canonical_deployment: current,
  };
}

test('source resolution accepts only the current green main run and exact artifact', () => {
  const resolved = resolveSourceRun(validSource());
  assert.deepEqual(resolved, {
    runId: 987,
    sourceRevision: SHA,
    buildRevision: SHA,
    artifactId: 12345,
    artifactDigest: `sha256:${DIGEST}`,
    builtAtUtc: BUILT_AT,
  });

  const rejectedRuns = [
    [{ conclusion: 'failure' }, /success/],
    [{ conclusion: 'cancelled' }, /success/],
    [{ event: 'pull_request' }, /push/],
    [{ head_branch: 'feature' }, /main/],
    [{ head_sha: OTHER_SHA }, /current main/i],
    [{ head_repository: { full_name: 'fork/site' } }, /repository/],
    [{ status: 'in_progress' }, /completed/],
    [{ name: 'Other workflow' }, /Pull Request CI/],
  ];
  for (const [run, pattern] of rejectedRuns) {
    assert.throws(
      () => resolveSourceRun(validSource({ run })),
      pattern,
      JSON.stringify(run),
    );
  }
  assert.throws(
    () => resolveSourceRun(validSource({ currentMainRevision: OTHER_SHA })),
    /current main/i,
  );
});

test('source resolution rejects missing, duplicate, and unsuccessful required jobs', () => {
  for (const name of [
    'Site quality and build',
    'SDD validation',
    'Required PR checks',
  ]) {
    const jobs = validSource().jobs;
    assert.throws(
      () =>
        resolveSourceRun(
          validSource({ jobs: jobs.filter((job) => job.name !== name) }),
        ),
      new RegExp(name),
    );
    assert.throws(
      () =>
        resolveSourceRun(
          validSource({
            jobs: jobs.map((job) =>
              job.name === name ? { ...job, conclusion: 'skipped' } : job,
            ),
          }),
        ),
      new RegExp(name),
    );
    assert.throws(
      () => resolveSourceRun(validSource({ jobs: [...jobs, jobs[0]] })),
      /exactly one/i,
    );
  }
});

test('source artifact selection rejects ambiguity, expiry, and provenance drift', () => {
  const original = validSource().artifacts[0];
  const cases = [
    [[], /exactly one/],
    [[original, original], /exactly one/],
    [[{ ...original, expired: true }], /exactly one/],
    [[{ ...original, name: `site-dist-${OTHER_SHA}` }], /exactly one/],
    [[{ ...original, workflow_run: { id: 1 } }], /exactly one/],
    [[{ ...original, digest: 'invalid' }], /digest/],
  ];
  for (const [artifacts, pattern] of cases) {
    assert.throws(() => resolveSourceRun(validSource({ artifacts })), pattern);
  }
});

test('preparation copies validated static bytes and rejects unsafe or forged inputs', (t) => {
  const source = sourceFixture(t);
  const output = path.join(
    temporaryDirectory(t, 'sintera-production-out-'),
    'out',
  );
  const prepared = prepareProduction({
    sourceDirectory: source,
    outputDirectory: output,
  });
  assert.match(prepared.artifactTreeSha256, /^[0-9a-f]{64}$/);
  assert.equal(
    readFileSync(path.join(output, 'index.html'), 'utf8'),
    readFileSync(path.join(source, 'index.html'), 'utf8'),
  );
  assert.throws(
    () =>
      prepareProduction({ sourceDirectory: source, outputDirectory: output }),
    /already exist/,
  );

  const forged = sourceFixture(t);
  write(forged, 'release.json', '{"sourceRevision":"forged"}');
  assert.throws(
    () =>
      prepareProduction({
        sourceDirectory: forged,
        outputDirectory: path.join(
          temporaryDirectory(t, 'sintera-production-forged-'),
          'out',
        ),
      }),
    /release\.json/,
  );

  const linked = sourceFixture(t);
  symlinkSync(
    path.join(linked, 'index.html'),
    path.join(linked, 'linked.html'),
  );
  assert.throws(
    () =>
      prepareProduction({
        sourceDirectory: linked,
        outputDirectory: path.join(
          temporaryDirectory(t, 'sintera-production-linked-'),
          'out',
        ),
      }),
    /symbolic link/,
  );
});

test('finalization emits closed public metadata and detects tree drift or reuse', (t) => {
  const source = sourceFixture(t);
  const output = path.join(
    temporaryDirectory(t, 'sintera-production-final-'),
    'out',
  );
  const prepared = prepareProduction({
    sourceDirectory: source,
    outputDirectory: output,
  });
  const metadata = finalizeProduction({
    preparedDirectory: output,
    sourceRevision: SHA,
    artifactId: 12345,
    artifactDigest: `sha256:${DIGEST}`,
    artifactTreeSha256: prepared.artifactTreeSha256,
    builtAtUtc: BUILT_AT,
    now: new Date(DEPLOYED_AT),
  });
  assert.deepEqual(metadata, {
    ...validMetadata(),
    artifactTreeSha256: prepared.artifactTreeSha256,
  });
  assert.deepEqual(
    JSON.parse(readFileSync(path.join(output, 'release.json'), 'utf8')),
    metadata,
  );
  assert.doesNotMatch(JSON.stringify(metadata), /token|secret|authorization/i);
  assert.throws(
    () =>
      finalizeProduction({
        preparedDirectory: output,
        sourceRevision: SHA,
        artifactId: 12345,
        artifactDigest: `sha256:${DIGEST}`,
        artifactTreeSha256: prepared.artifactTreeSha256,
        builtAtUtc: BUILT_AT,
      }),
    /already exists/,
  );

  const drifted = sourceFixture(t);
  const driftedOutput = path.join(
    temporaryDirectory(t, 'sintera-production-drift-'),
    'out',
  );
  const driftedPrepare = prepareProduction({
    sourceDirectory: drifted,
    outputDirectory: driftedOutput,
  });
  writeFileSync(path.join(driftedOutput, 'font.woff2'), 'changed');
  assert.throws(
    () =>
      finalizeProduction({
        preparedDirectory: driftedOutput,
        sourceRevision: SHA,
        artifactId: 12345,
        artifactDigest: `sha256:${DIGEST}`,
        artifactTreeSha256: driftedPrepare.artifactTreeSha256,
        builtAtUtc: BUILT_AT,
      }),
    /tree hash/i,
  );
});

test('release metadata validation rejects extra secrets and malformed provenance', () => {
  const metadata = validMetadata();
  assert.deepEqual(validateReleaseMetadata(metadata), metadata);
  assert.throws(
    () => validateReleaseMetadata({ ...metadata, token: 'secret' }),
    /additional/i,
  );
  assert.throws(
    () => validateReleaseMetadata({ ...metadata, sourceRevision: 'short' }),
    /sourceRevision/,
  );
  assert.throws(
    () => validateReleaseMetadata({ ...metadata, buildRevision: OTHER_SHA }),
    /match/,
  );
  assert.throws(
    () => validateReleaseMetadata({ ...metadata, artifactId: 0 }),
    /artifactId/,
  );
  assert.throws(
    () => validateReleaseMetadata({ ...metadata, artifactSha256: 'bad' }),
    /artifactSha256/,
  );
  assert.throws(
    () => validateReleaseMetadata({ ...metadata, deployedAtUtc: 'not-a-date' }),
    /deployedAtUtc/,
  );
  assert.throws(
    () =>
      validateReleaseMetadata({
        ...metadata,
        builtAtUtc: 'December 27, 2026',
      }),
    /builtAtUtc/,
  );
  assert.throws(
    () =>
      validateReleaseMetadata({
        ...metadata,
        builtAtUtc: '2026-12-28T00:00:00.000Z',
      }),
    /before|after|order/i,
  );
});

test('production URLs are clean HTTPS roots without credentials or sensitive query data', () => {
  assert.equal(
    requireProductionUrl('https://sintera.example'),
    'https://sintera.example/',
  );
  assert.equal(
    requireProductionUrl('https://sintera.example/site'),
    'https://sintera.example/site/',
  );
  for (const value of [
    'http://sintera.example',
    'https://user:pass@sintera.example',
    'https://sintera.example/?token=secret',
    'https://sintera.example/#fragment',
    'not a URL',
  ]) {
    assert.throws(
      () => requireProductionUrl(value),
      /HTTPS|credential|query|fragment|URL/i,
    );
  }
});

test('public verification retries propagation and requires exact metadata and HTML', async () => {
  const metadata = validMetadata();
  const requests = [];
  let releaseAttempts = 0;
  const fetchImpl = async (url, options) => {
    requests.push({ url, options });
    if (String(url).endsWith('/release.json')) {
      releaseAttempts += 1;
      if (releaseAttempts === 1)
        return { ok: false, status: 503, text: async () => 'unavailable' };
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(metadata),
      };
    }
    return {
      ok: true,
      status: 200,
      text: async () => '<html><main><h1>Live</h1></main></html>',
    };
  };
  await verifyPublicRelease({
    productionUrl: 'https://sintera.example',
    expectedMetadata: metadata,
    fetchImpl,
    maxAttempts: 2,
    sleep: async () => {},
  });
  assert.equal(releaseAttempts, 2);
  assert.equal(requests.length, 3);
  for (const request of requests) {
    assert.equal(request.options.headers['Cache-Control'], 'no-cache');
    assert.equal(request.options.headers.Authorization, undefined);
    assert.equal(request.options.redirect, 'error');
  }

  await assert.rejects(
    verifyPublicRelease({
      productionUrl: 'https://sintera.example',
      expectedMetadata: metadata,
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({ ...metadata, sourceRevision: OTHER_SHA }),
      }),
      maxAttempts: 1,
      sleep: async () => {},
    }),
    /sourceRevision|metadata/i,
  );
});

test('provider project and deployment validation require successful main production', () => {
  const current = deployment(ID_B, '2026-12-27T21:00:00.000Z');
  assert.equal(
    assertProjectConfiguration(projectWith(current), 'sintera-site').name,
    'sintera-site',
  );
  assert.throws(
    () => assertProjectConfiguration(projectWith(current), 'other'),
    /project/i,
  );
  const wrongBranch = projectWith(current);
  wrongBranch.production_branch = 'develop';
  assert.throws(
    () => assertProjectConfiguration(wrongBranch, 'sintera-site'),
    /main/,
  );
  assert.equal(previousCanonicalDeploymentId(projectWith(current)), ID_B);
  assert.equal(previousCanonicalDeploymentId(projectWith(null)), null);

  assert.equal(isSuccessfulProductionDeployment(current), true);
  for (const candidate of [
    deployment(ID_A, BUILT_AT, SHA, { environment: 'preview' }),
    deployment(ID_A, BUILT_AT, SHA, { is_skipped: true }),
    deployment(ID_A, BUILT_AT, SHA, {
      latest_stage: { name: 'deploy', status: 'failure' },
    }),
    deployment(ID_A, BUILT_AT, SHA, { stages: [] }),
  ]) {
    assert.equal(isSuccessfulProductionDeployment(candidate), false);
  }
});

test('rollback selection finds the real predecessor without relying on list order', () => {
  const older = deployment(ID_C, '2026-12-27T19:00:00.000Z');
  const previous = deployment(ID_A, '2026-12-27T20:00:00.000Z');
  const current = deployment(ID_B, '2026-12-27T21:00:00.000Z');
  const project = projectWith(current);
  assert.deepEqual(
    selectRollbackTarget({
      project,
      deployments: [current, older, previous],
      targetDeploymentId: ID_A,
    }),
    { alreadyCurrent: false, target: previous, current },
  );
  assert.deepEqual(
    selectRollbackTarget({
      project,
      deployments: [],
      targetDeploymentId: ID_B,
    }),
    { alreadyCurrent: true, target: current, current },
  );
  assert.throws(
    () =>
      selectRollbackTarget({
        project,
        deployments: [current, older, previous],
        targetDeploymentId: ID_C,
      }),
    /immediate|previous/i,
  );
  assert.throws(
    () =>
      selectRollbackTarget({
        project,
        deployments: [current, older, previous],
        targetDeploymentId: 'missing',
      }),
    /target/i,
  );
  assert.throws(
    () =>
      selectRollbackTarget({
        project: projectWith(previous),
        deployments: [previous, current],
        targetDeploymentId: ID_B,
      }),
    /previous|predecessor/i,
  );
  const malformed = deployment(ID_C, 'not-a-timestamp');
  assert.throws(
    () =>
      selectRollbackTarget({
        project,
        deployments: [current, previous, malformed],
        targetDeploymentId: ID_A,
      }),
    /timestamp/i,
  );
  const ambiguousA = deployment(ID_A, previous.created_on);
  const ambiguousC = deployment(ID_C, previous.created_on);
  assert.throws(
    () =>
      selectRollbackTarget({
        project,
        deployments: [current, ambiguousA, ambiguousC],
        targetDeploymentId: ID_A,
      }),
    /ambig|timestamp/i,
  );
});

test('provider commit metadata must match public immutable release provenance', () => {
  const metadata = validMetadata();
  const target = deployment(ID_A, DEPLOYED_AT);
  assert.equal(assertDeploymentMatchesRelease(target, metadata), target);
  assert.throws(
    () =>
      assertDeploymentMatchesRelease(
        deployment(ID_A, DEPLOYED_AT, OTHER_SHA),
        metadata,
      ),
    /commit/i,
  );
  assert.throws(
    () =>
      assertDeploymentMatchesRelease(
        deployment(ID_A, DEPLOYED_AT, SHA, {
          deployment_trigger: {
            metadata: {
              branch: 'develop',
              commit_hash: SHA,
              commit_dirty: false,
            },
          },
        }),
        metadata,
      ),
    /branch/i,
  );
  assert.throws(
    () =>
      assertDeploymentMatchesRelease(
        deployment(ID_A, DEPLOYED_AT, SHA, {
          deployment_trigger: {
            metadata: { branch: 'main', commit_hash: SHA, commit_dirty: true },
          },
        }),
        metadata,
      ),
    /dirty/i,
  );
});

test('rollback execution mutates once and treats an already-canonical retry as a no-op', async () => {
  const previous = deployment(ID_A, '2026-12-27T20:00:00.000Z');
  const current = deployment(ID_B, '2026-12-27T21:00:00.000Z');
  const metadata = validMetadata();
  let mutations = 0;
  let confirmations = 0;
  const dependencies = {
    deployments: [previous, current],
    targetDeploymentId: ID_A,
    readTargetMetadata: async (target) => {
      assert.equal(target.id, ID_A);
      return metadata;
    },
    applyRollback: async (target, expectedCurrent) => {
      mutations += 1;
      assert.equal(target.id, ID_A);
      assert.equal(expectedCurrent.id, ID_B);
    },
    confirmRollback: async (target) => {
      confirmations += 1;
      assert.equal(target.id, ID_A);
    },
  };
  const result = await executeRollback({
    project: projectWith(current),
    ...dependencies,
  });
  assert.equal(result.alreadyCurrent, false);
  assert.equal(mutations, 1);
  assert.equal(confirmations, 1);

  const retry = await executeRollback({
    ...dependencies,
    project: projectWith(previous),
    deployments: [],
  });
  assert.equal(retry.alreadyCurrent, true);
  assert.equal(mutations, 1);
  assert.equal(confirmations, 2);
});
