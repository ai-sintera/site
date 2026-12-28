import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  cloudflareConfiguration,
  getCloudflareProject,
  listCloudflareProductionDeployments,
  rollbackCloudflareDeployment,
} from './cloudflare-production.mjs';
import {
  appendJobOutputs,
  appendStepSummary,
  assertDeploymentMatchesRelease,
  requireEnvironment,
  selectRollbackTarget,
  validateReleaseMetadata,
} from './production-lib.mjs';
import { readPublicReleaseMetadata } from './verify-public-release.mjs';

export async function executeRollback({
  project,
  deployments,
  targetDeploymentId,
  readTargetMetadata,
  applyRollback,
  confirmRollback,
  onPlanned = async () => {},
}) {
  const plan = selectRollbackTarget({
    project,
    deployments,
    targetDeploymentId,
  });
  const metadata = validateReleaseMetadata(
    await readTargetMetadata(plan.target),
  );
  assertDeploymentMatchesRelease(plan.target, metadata);
  const result = {
    ...plan,
    targetDeploymentId: plan.target.id,
    currentDeploymentId: plan.current.id,
    metadata,
  };
  await onPlanned(result);
  if (!plan.alreadyCurrent) await applyRollback(plan.target, plan.current);
  await confirmRollback(plan.target, metadata);
  return result;
}

async function main() {
  const environment = process.env;
  const config = cloudflareConfiguration(environment);
  const targetDeploymentId = requireEnvironment(
    environment,
    'TARGET_DEPLOYMENT_ID',
  );
  const project = await getCloudflareProject(config);
  const deployments =
    project.canonical_deployment?.id === targetDeploymentId
      ? []
      : await listCloudflareProductionDeployments(config);

  const result = await executeRollback({
    project,
    deployments,
    targetDeploymentId,
    readTargetMetadata: async (target) => readPublicReleaseMetadata(target.url),
    applyRollback: async (target, expectedCurrent) => {
      const latestProject = await getCloudflareProject(config);
      if (latestProject.canonical_deployment?.id !== expectedCurrent.id) {
        throw new Error(
          'Canonical production changed while rollback was being planned; refusing to mutate it.',
        );
      }
      await rollbackCloudflareDeployment(config, target.id);
    },
    confirmRollback: async (target, metadata) => {
      let lastError;
      for (let attempt = 1; attempt <= 60; attempt += 1) {
        try {
          const currentProject = await getCloudflareProject(config);
          if (currentProject.canonical_deployment?.id !== target.id) {
            throw new Error('Rollback target is not canonical yet.');
          }
          assertDeploymentMatchesRelease(
            currentProject.canonical_deployment,
            metadata,
          );
          return;
        } catch (error) {
          lastError = error;
          if (attempt < 60) {
            await new Promise((resolve) => setTimeout(resolve, 5000));
          }
        }
      }
      throw new Error(
        `Canonical rollback verification failed: ${lastError?.message ?? 'unknown error'}`,
      );
    },
    onPlanned: async (plan) => {
      const metadata = plan.metadata;
      appendJobOutputs(environment, {
        target_deployment_id: plan.targetDeploymentId,
        current_deployment_id: plan.currentDeploymentId,
        already_current: String(plan.alreadyCurrent),
        expected_source_revision: metadata.sourceRevision,
        expected_artifact_id: metadata.artifactId,
        expected_artifact_sha256: metadata.artifactSha256,
        expected_artifact_tree_sha256: metadata.artifactTreeSha256,
        expected_built_at_utc: metadata.builtAtUtc,
        expected_deployed_at_utc: metadata.deployedAtUtc,
      });
      appendStepSummary(
        environment,
        `## Production rollback plan\n\n- Current canonical deployment: ${plan.currentDeploymentId}\n- Requested previous deployment: ${plan.targetDeploymentId}\n- Already canonical (verification-only): ${plan.alreadyCurrent}\n- Source revision: ${metadata.sourceRevision}\n- Artifact SHA-256: ${metadata.artifactSha256}\n- Deployment timestamp: ${metadata.deployedAtUtc}`,
      );
    },
  });
  appendStepSummary(
    environment,
    `## Provider rollback result\n\n- Target: ${result.targetDeploymentId}\n- Result: ${result.alreadyCurrent ? 'already canonical; no provider mutation' : 'rollback applied and canonical'}\n- Source revision: ${result.metadata.sourceRevision}`,
  );
  console.log(
    `Rollback target ${result.targetDeploymentId} is canonical (${result.alreadyCurrent ? 'no-op' : 'applied'}).`,
  );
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
