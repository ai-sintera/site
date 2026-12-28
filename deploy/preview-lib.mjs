import { appendFileSync } from 'node:fs';

export const PREVIEW_REPOSITORY = 'ai-sintera/site';
export const PREVIEW_BRANCH = 'gh-pages';
export const PREVIEW_ORIGIN = 'https://ai-sintera.github.io';
export const PREVIEW_SITE_PATH = '/site';
export const PREVIEW_RETENTION_DAYS = 30;
export const PREVIEW_CHECK_NAME = 'Preview deployment';
export const PREVIEW_COMMENT_MARKER = '<!-- sintera-preview -->';

export function requirePrNumber(value) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number <= 0) {
    throw new Error(`Pull request number must be a positive integer: ${value}`);
  }
  return number;
}

export function requireSha(value, name) {
  if (!/^[0-9a-f]{40}$/.test(value ?? '')) {
    throw new Error(`${name} must be a full 40-character lowercase Git SHA.`);
  }
  return value;
}

export function previewBasePathFor(prNumber) {
  const number = requirePrNumber(prNumber);
  return `${PREVIEW_SITE_PATH}/previews/pr-${number}/`;
}

export function previewUrlFor(prNumber) {
  return new URL(previewBasePathFor(prNumber), PREVIEW_ORIGIN).toString();
}

export function selectSourceArtifact(artifacts, runId) {
  const matches = artifacts.filter((artifact) => {
    return (
      !artifact.expired &&
      artifact.workflow_run?.id === runId &&
      /^site-dist-[0-9a-f]{40}$/.test(artifact.name ?? '')
    );
  });
  if (matches.length !== 1) {
    throw new Error(
      `Expected exactly one unexpired same-run site-dist-<build SHA> artifact; found ${matches.length}.`,
    );
  }
  const [artifact] = matches;
  if (!/^sha256:[0-9a-f]{64}$/.test(artifact.digest ?? '')) {
    throw new Error(`Artifact ${artifact.id} has no valid SHA-256 digest.`);
  }
  return {
    id: artifact.id,
    buildRevision: artifact.name.slice('site-dist-'.length),
    digest: artifact.digest,
  };
}

export function reportConclusion({ resolve, prepare, publish }) {
  if (resolve === 'success' && prepare === 'success' && publish === 'success') {
    return 'success';
  }
  return [resolve, prepare, publish].includes('cancelled')
    ? 'cancelled'
    : 'failure';
}

export function previewComment({
  prNumber,
  sourceRevision,
  buildRevision,
  artifactSha256,
  expiresAtUtc,
}) {
  const url = previewUrlFor(prNumber);
  requireSha(sourceRevision, 'sourceRevision');
  requireSha(buildRevision, 'buildRevision');
  if (!/^[0-9a-f]{64}$/.test(artifactSha256 ?? '')) {
    throw new Error('artifactSha256 must be a full lowercase SHA-256 digest.');
  }
  return `${PREVIEW_COMMENT_MARKER}
## Preview deployment

[Open the temporary preview](${url})

- Pull request head: \`${sourceRevision}\`
- Tested CI build: \`${buildRevision}\`
- Artifact SHA-256: \`${artifactSha256}\`
- Retention: removed when this pull request closes or at its 30-day expiry (${expiresAtUtc}), whichever comes first.

No production deployment is associated with this preview.`;
}

export function failureComment(runUrl, message) {
  return `${PREVIEW_COMMENT_MARKER}
## Preview deployment

The preview deployment did not complete successfully. See the [Preview deployment run](${runUrl}) for the failing gate.

${message}`;
}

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

export async function githubRequest(token, method, route, body) {
  const response = await fetch(`https://api.github.com${route}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'sintera-site-preview-automation',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'error',
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`GitHub API ${method} ${route} returned invalid JSON.`);
    }
  }
  if (!response.ok) {
    const error = new Error(
      `GitHub API ${method} ${route} failed with HTTP ${response.status}.`,
    );
    error.status = response.status;
    throw error;
  }
  return data;
}
