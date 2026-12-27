import { appendFileSync } from 'node:fs';

export const PRODUCTION_REPOSITORY = 'ai-sintera/site';
export const MAIN_BRANCH = 'main';
export const CI_WORKFLOW_NAME = 'Pull Request CI';
export const REQUIRED_CI_JOBS = [
  'Site quality and build',
  'SDD validation',
  'Required PR checks',
];

const RELEASE_FIELDS = [
  'schemaVersion',
  'sourceRevision',
  'buildRevision',
  'artifactId',
  'artifactSha256',
  'artifactTreeSha256',
  'builtAtUtc',
  'deployedAtUtc',
];

export function requireEnvironment(environment, name) {
  const value = environment[name];
  if (value === undefined || value === '') {
    throw new Error(`Required environment variable ${name} is empty.`);
  }
  return value;
}

export function appendJobOutputs(environment, values) {
  const output = requireEnvironment(environment, 'GITHUB_OUTPUT');
  const lines = Object.entries(values).map(
    ([name, value]) => `${name}=${String(value)}`,
  );
  appendFileSync(output, `${lines.join('\n')}\n`, 'utf8');
}

export function appendStepSummary(environment, markdown) {
  appendFileSync(
    requireEnvironment(environment, 'GITHUB_STEP_SUMMARY'),
    `${markdown.trim()}\n`,
    'utf8',
  );
}

export function requireSha(value, name = 'sourceRevision') {
  if (!/^[0-9a-f]{40}$/.test(value ?? '')) {
    throw new Error(`${name} must be a full 40-character lowercase Git SHA.`);
  }
  return value;
}

export function requireDeploymentId(value, name = 'deployment ID') {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value ?? '',
    )
  ) {
    throw new Error(`${name} must be a UUID returned by Cloudflare Pages.`);
  }
  return value;
}

export function requireProjectName(value) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(value ?? '')) {
    throw new Error('Cloudflare Pages project name is invalid.');
  }
  return value;
}

export function timestampUtc(value, name) {
  const date = new Date(value);
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      value,
    ) ||
    !Number.isFinite(date.getTime())
  ) {
    throw new Error(`${name} must be a valid RFC3339 timestamp.`);
  }
  return date.toISOString();
}

export function resolveSourceRun({
  run,
  jobs,
  artifacts,
  currentMainRevision,
}) {
  if (!Number.isSafeInteger(run?.id) || run.id <= 0) {
    throw new Error('Source CI run ID must be a positive integer.');
  }
  if (run.name !== CI_WORKFLOW_NAME) {
    throw new Error(`Source workflow is not ${CI_WORKFLOW_NAME}.`);
  }
  if (run.event !== 'push') {
    throw new Error('Production source CI run must originate from a push.');
  }
  if (run.head_repository?.full_name !== PRODUCTION_REPOSITORY) {
    throw new Error(
      `Production source repository must be ${PRODUCTION_REPOSITORY}.`,
    );
  }
  if (run.status !== 'completed') {
    throw new Error('Source CI run is not completed.');
  }
  if (run.conclusion !== 'success') {
    throw new Error(`Source CI conclusion is ${run.conclusion}, not success.`);
  }
  if (run.head_branch !== MAIN_BRANCH) {
    throw new Error(`Production source branch must be ${MAIN_BRANCH}.`);
  }
  const sourceRevision = requireSha(run.head_sha, 'Source run head');
  requireSha(currentMainRevision, 'Current main revision');
  if (sourceRevision !== currentMainRevision) {
    throw new Error(
      'Source CI run is stale: its head does not match the current main revision.',
    );
  }

  if (!Array.isArray(jobs)) throw new Error('Source CI jobs are unavailable.');
  for (const name of REQUIRED_CI_JOBS) {
    const matching = jobs.filter((job) => job.name === name);
    if (matching.length !== 1) {
      throw new Error(`Expected exactly one ${name} job.`);
    }
    if (matching[0].conclusion !== 'success') {
      throw new Error(`${name} did not succeed.`);
    }
  }

  if (!Array.isArray(artifacts)) {
    throw new Error('Source CI artifacts are unavailable.');
  }
  const expectedName = `site-dist-${sourceRevision}`;
  const matching = artifacts.filter(
    (artifact) =>
      !artifact.expired &&
      artifact.workflow_run?.id === run.id &&
      artifact.name === expectedName,
  );
  if (matching.length !== 1) {
    throw new Error(
      `Expected exactly one unexpired same-run ${expectedName} artifact; found ${matching.length}.`,
    );
  }
  const [artifact] = matching;
  if (!Number.isSafeInteger(artifact.id) || artifact.id <= 0) {
    throw new Error('Source artifact ID must be a positive integer.');
  }
  if (!/^sha256:[0-9a-f]{64}$/.test(artifact.digest ?? '')) {
    throw new Error('Source artifact has no valid SHA-256 digest.');
  }

  return {
    runId: run.id,
    sourceRevision,
    buildRevision: sourceRevision,
    artifactId: artifact.id,
    artifactDigest: artifact.digest,
    builtAtUtc: timestampUtc(
      run.run_started_at ?? run.created_at,
      'Source CI build timestamp',
    ),
  };
}

export function validateReleaseMetadata(metadata) {
  if (
    metadata === null ||
    typeof metadata !== 'object' ||
    Array.isArray(metadata)
  ) {
    throw new Error('Release metadata must be an object.');
  }
  const keys = Object.keys(metadata).sort();
  const expected = [...RELEASE_FIELDS].sort();
  if (
    keys.length !== expected.length ||
    keys.some((key, index) => key !== expected[index])
  ) {
    const additional = keys.filter((key) => !expected.includes(key));
    if (additional.length > 0) {
      throw new Error(
        `Release metadata contains additional fields: ${additional.join(', ')}.`,
      );
    }
    throw new Error('Release metadata does not match the closed schema.');
  }
  if (metadata.schemaVersion !== 1) {
    throw new Error('Release metadata schemaVersion must be 1.');
  }
  requireSha(metadata.sourceRevision, 'sourceRevision');
  requireSha(metadata.buildRevision, 'buildRevision');
  if (metadata.sourceRevision !== metadata.buildRevision) {
    throw new Error('Production buildRevision must match sourceRevision.');
  }
  if (!Number.isSafeInteger(metadata.artifactId) || metadata.artifactId <= 0) {
    throw new Error('artifactId must be a positive integer.');
  }
  for (const name of ['artifactSha256', 'artifactTreeSha256']) {
    if (!/^[0-9a-f]{64}$/.test(metadata[name] ?? '')) {
      throw new Error(`${name} must be a lowercase SHA-256 digest.`);
    }
  }
  const builtAtUtc = timestampUtc(metadata.builtAtUtc, 'builtAtUtc');
  const deployedAtUtc = timestampUtc(metadata.deployedAtUtc, 'deployedAtUtc');
  if (new Date(deployedAtUtc) < new Date(builtAtUtc)) {
    throw new Error('deployedAtUtc must not be before builtAtUtc.');
  }
  return metadata;
}

export function requireProductionUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Production URL must be a valid absolute HTTPS URL.');
  }
  if (url.protocol !== 'https:') {
    throw new Error('Production URL must use HTTPS.');
  }
  if (url.username || url.password) {
    throw new Error('Production URL must not contain credentials.');
  }
  if (url.search) {
    throw new Error('Production URL must not contain query data.');
  }
  if (url.hash) {
    throw new Error('Production URL must not contain a fragment.');
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.toString();
}

export function assertProjectConfiguration(project, expectedProjectName) {
  requireProjectName(expectedProjectName);
  if (project?.name !== expectedProjectName) {
    throw new Error(
      `Cloudflare project does not match ${expectedProjectName}.`,
    );
  }
  if (project.production_branch !== MAIN_BRANCH) {
    throw new Error(
      `Cloudflare project production branch must be ${MAIN_BRANCH}.`,
    );
  }
  return project;
}

export function isSuccessfulProductionDeployment(deployment) {
  return Boolean(
    deployment &&
    deployment.environment === 'production' &&
    deployment.is_skipped === false &&
    deployment.latest_stage?.name === 'deploy' &&
    deployment.latest_stage?.status === 'success' &&
    Array.isArray(deployment.stages) &&
    deployment.stages.some(
      (stage) => stage.name === 'deploy' && stage.status === 'success',
    ),
  );
}

function requireSuccessfulProduction(deployment, label) {
  if (!isSuccessfulProductionDeployment(deployment)) {
    throw new Error(`${label} is not a successful production deployment.`);
  }
  requireDeploymentId(deployment.id, `${label} ID`);
  timestampUtc(deployment.created_on, `${label} creation timestamp`);
  return deployment;
}

export function previousCanonicalDeploymentId(project) {
  const current = project?.canonical_deployment;
  if (current === null || current === undefined) return null;
  return requireSuccessfulProduction(current, 'Canonical deployment').id;
}

export function assertDeploymentMatchesRelease(deployment, metadata) {
  validateReleaseMetadata(metadata);
  requireSuccessfulProduction(deployment, 'Provider deployment');
  const trigger = deployment.deployment_trigger?.metadata;
  if (trigger?.commit_hash !== metadata.sourceRevision) {
    throw new Error('Provider commit does not match release sourceRevision.');
  }
  if (trigger.branch !== MAIN_BRANCH) {
    throw new Error(`Provider deployment branch must be ${MAIN_BRANCH}.`);
  }
  if (trigger.commit_dirty !== false) {
    throw new Error('Provider deployment must not be marked dirty.');
  }
  return deployment;
}

export function selectRollbackTarget({
  project,
  deployments,
  targetDeploymentId,
}) {
  requireDeploymentId(targetDeploymentId, 'Rollback target deployment ID');
  const current = requireSuccessfulProduction(
    project?.canonical_deployment,
    'Current canonical deployment',
  );
  if (current.id === targetDeploymentId) {
    return { alreadyCurrent: true, target: current, current };
  }
  if (!Array.isArray(deployments)) {
    throw new Error('Production deployment history is unavailable.');
  }
  const targets = deployments.filter(
    (deployment) => deployment.id === targetDeploymentId,
  );
  if (targets.length !== 1) {
    throw new Error('Rollback target must occur exactly once in history.');
  }
  requireSuccessfulProduction(targets[0], 'Rollback target');
  if (
    deployments.filter((deployment) => deployment.id === current.id).length !==
    1
  ) {
    throw new Error('Current canonical deployment is missing from history.');
  }

  const currentTime = new Date(current.created_on).getTime();
  const successful = deployments.filter(isSuccessfulProductionDeployment);
  for (const deployment of successful) {
    timestampUtc(
      deployment.created_on,
      'Production deployment creation timestamp',
    );
  }
  const candidates = successful
    .filter(
      (deployment) => new Date(deployment.created_on).getTime() < currentTime,
    )
    .sort(
      (left, right) =>
        new Date(right.created_on).getTime() -
        new Date(left.created_on).getTime(),
    );
  if (candidates.length === 0) {
    throw new Error('No previous successful production deployment exists.');
  }
  if (
    candidates.length > 1 &&
    new Date(candidates[0].created_on).getTime() ===
      new Date(candidates[1].created_on).getTime()
  ) {
    throw new Error(
      'Previous production deployment timestamp is ambiguous; refusing to guess.',
    );
  }
  const previous = candidates[0];
  if (previous.id !== targetDeploymentId) {
    throw new Error(
      `Rollback target must be the immediate previous successful deployment ${previous.id}.`,
    );
  }
  return { alreadyCurrent: false, target: previous, current };
}

async function apiResponse(fetchImpl, url, options, label) {
  const response = await fetchImpl(url, options);
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`${label} returned invalid JSON.`);
  }
  if (!response.ok) {
    throw new Error(`${label} failed with HTTP ${response.status}.`);
  }
  return data;
}

export async function githubRequest(
  token,
  method,
  route,
  body,
  fetchImpl = fetch,
) {
  return apiResponse(
    fetchImpl,
    `https://api.github.com${route}`,
    {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'sintera-site-production-automation',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error',
    },
    `GitHub API ${method} ${route}`,
  );
}

export async function cloudflareRequest(
  token,
  method,
  route,
  body,
  fetchImpl = fetch,
) {
  const data = await apiResponse(
    fetchImpl,
    `https://api.cloudflare.com/client/v4${route}`,
    {
      method,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'sintera-site-production-automation',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error',
    },
    `Cloudflare API ${method} ${route}`,
  );
  if (data?.success !== true || !('result' in data)) {
    throw new Error(`Cloudflare API ${method} ${route} was not successful.`);
  }
  return data;
}
