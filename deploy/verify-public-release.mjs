import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  appendStepSummary,
  requireEnvironment,
  requireProductionUrl,
  validateReleaseMetadata,
} from './production-lib.mjs';

const DEFAULT_ATTEMPTS = 60;
const DEFAULT_DELAY_MS = 5000;
const REQUEST_TIMEOUT_MS = 20000;

async function responseText(response, label) {
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${label} returned HTTP ${response.status}.`);
  }
  return text;
}

function releaseUrl(baseUrl) {
  return new URL('release.json', requireProductionUrl(baseUrl)).toString();
}

export async function readPublicReleaseMetadata(baseUrl, fetchImpl = fetch) {
  const response = await fetchImpl(releaseUrl(baseUrl), {
    headers: { 'Cache-Control': 'no-cache', Accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const text = await responseText(response, 'Public release metadata');
  let metadata;
  try {
    metadata = JSON.parse(text);
  } catch {
    throw new Error('Public release metadata is not valid JSON.');
  }
  return validateReleaseMetadata(metadata);
}

function assertExpectedMetadata(actual, expected) {
  validateReleaseMetadata(expected);
  const validated = validateReleaseMetadata(actual);
  for (const field of Object.keys(expected)) {
    if (validated[field] !== expected[field]) {
      throw new Error(
        `Public release metadata ${field} does not match the expected deployment.`,
      );
    }
  }
  return validated;
}

export async function verifyPublicRelease({
  productionUrl,
  expectedMetadata,
  fetchImpl = fetch,
  maxAttempts = DEFAULT_ATTEMPTS,
  delayMs = DEFAULT_DELAY_MS,
  sleep = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
}) {
  const baseUrl = requireProductionUrl(productionUrl);
  validateReleaseMetadata(expectedMetadata);
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts <= 0) {
    throw new Error('Public verification maxAttempts must be positive.');
  }
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const actual = await readPublicReleaseMetadata(baseUrl, fetchImpl);
      const metadata = assertExpectedMetadata(actual, expectedMetadata);
      const response = await fetchImpl(baseUrl, {
        headers: { 'Cache-Control': 'no-cache', Accept: 'text/html' },
        redirect: 'error',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const html = await responseText(response, 'Public production page');
      if (!/<main[\s>]/i.test(html) || !/<h1[\s>]/i.test(html)) {
        throw new Error('Public production page lacks its main heading.');
      }
      return metadata;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) await sleep(delayMs);
    }
  }
  throw new Error(
    `Public production verification failed after ${maxAttempts} attempt(s): ${lastError?.message ?? 'unknown error'}`,
  );
}

function expectedFromEnvironment(environment) {
  return {
    schemaVersion: 1,
    sourceRevision: requireEnvironment(environment, 'EXPECTED_SOURCE_REVISION'),
    buildRevision: requireEnvironment(environment, 'EXPECTED_SOURCE_REVISION'),
    artifactId: Number(requireEnvironment(environment, 'EXPECTED_ARTIFACT_ID')),
    artifactSha256: requireEnvironment(environment, 'EXPECTED_ARTIFACT_SHA256'),
    artifactTreeSha256: requireEnvironment(
      environment,
      'EXPECTED_ARTIFACT_TREE_SHA256',
    ),
    builtAtUtc: requireEnvironment(environment, 'EXPECTED_BUILT_AT_UTC'),
    deployedAtUtc: requireEnvironment(environment, 'EXPECTED_DEPLOYED_AT_UTC'),
  };
}

async function main() {
  const environment = process.env;
  const productionUrl = requireEnvironment(environment, 'PRODUCTION_URL');
  const metadata = await verifyPublicRelease({
    productionUrl,
    expectedMetadata: expectedFromEnvironment(environment),
  });
  appendStepSummary(
    environment,
    `## Public production verification\n\n- URL: ${requireProductionUrl(productionUrl)}\n- Source revision: ${metadata.sourceRevision}\n- Artifact SHA-256: ${metadata.artifactSha256}\n- Artifact tree SHA-256: ${metadata.artifactTreeSha256}\n- Deployment timestamp: ${metadata.deployedAtUtc}`,
  );
  console.log(`Verified public production release ${metadata.sourceRevision}.`);
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
