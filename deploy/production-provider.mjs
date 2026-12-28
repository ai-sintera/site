import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  cloudflareConfiguration,
  getCloudflareDeployment,
  getCloudflareProject,
} from './cloudflare-production.mjs';
import {
  appendJobOutputs,
  appendStepSummary,
  assertDeploymentMatchesRelease,
  isSuccessfulProductionDeployment,
  previousCanonicalDeploymentId,
  requireDeploymentId,
  requireEnvironment,
  validateReleaseMetadata,
} from './production-lib.mjs';

async function getProject(config) {
  return getCloudflareProject(config);
}

async function getDeployment(config, deploymentId) {
  return getCloudflareDeployment(config, deploymentId);
}

async function capture(config, environment) {
  const project = await getProject(config);
  const previous = previousCanonicalDeploymentId(project);
  appendJobOutputs(environment, { previous_deployment_id: previous ?? '' });
  appendStepSummary(
    environment,
    `## Previous production deployment\n\n- Previous canonical deployment ID: ${previous ?? 'none (initial release)'}\n- Cloudflare project: ${config.projectName}\n- Production branch: main`,
  );
  console.log(`Previous canonical deployment: ${previous ?? 'none'}.`);
}

async function verify(config, environment) {
  const deploymentId = requireDeploymentId(
    requireEnvironment(environment, 'PROVIDER_DEPLOYMENT_ID'),
    'Wrangler pages-deployment-id',
  );
  const metadata = validateReleaseMetadata(
    JSON.parse(
      readFileSync(
        requireEnvironment(environment, 'EXPECTED_RELEASE_PATH'),
        'utf8',
      ),
    ),
  );
  let lastError;
  for (let attempt = 1; attempt <= 60; attempt += 1) {
    try {
      const deployment = await getDeployment(config, deploymentId);
      if (!isSuccessfulProductionDeployment(deployment)) {
        if (
          ['failure', 'canceled', 'skipped'].includes(
            deployment.latest_stage?.status,
          )
        ) {
          throw new Error('Provider deployment reached a non-success stage.');
        }
        throw new Error('Provider deployment is not complete.');
      }
      assertDeploymentMatchesRelease(deployment, metadata);
      const project = await getProject(config);
      if (project.canonical_deployment?.id !== deploymentId) {
        throw new Error('Provider deployment is not canonical yet.');
      }
      assertDeploymentMatchesRelease(project.canonical_deployment, metadata);
      appendJobOutputs(environment, { provider_deployment_id: deploymentId });
      appendStepSummary(
        environment,
        `## Provider production verification\n\n- Deployment ID: ${deploymentId}\n- Environment: production\n- Source commit: ${metadata.sourceRevision}\n- Canonical deployment: matched`,
      );
      console.log(`Verified canonical provider deployment ${deploymentId}.`);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < 60)
        await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
  throw new Error(
    `Provider deployment verification failed: ${lastError?.message ?? 'unknown error'}`,
  );
}

async function main() {
  const environment = process.env;
  const operation = requireEnvironment(environment, 'PROVIDER_OPERATION');
  const config = cloudflareConfiguration(environment);
  if (operation === 'capture') return capture(config, environment);
  if (operation === 'verify') return verify(config, environment);
  throw new Error(`Unsupported provider operation: ${operation}.`);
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
