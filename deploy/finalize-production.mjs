import { existsSync, lstatSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { validateStaticSite } from '../scripts/check-static-site.mjs';
import { computeArtifactTreeSha256 } from './prepare-production.mjs';
import {
  appendJobOutputs,
  appendStepSummary,
  requireEnvironment,
  requireSha,
  timestampUtc,
  validateReleaseMetadata,
} from './production-lib.mjs';

export function finalizeProduction({
  preparedDirectory,
  sourceRevision,
  artifactId,
  artifactDigest,
  artifactTreeSha256,
  builtAtUtc,
  now = new Date(),
}) {
  if (
    !existsSync(preparedDirectory) ||
    !lstatSync(preparedDirectory).isDirectory()
  ) {
    throw new Error('Prepared artifact must be an existing real directory.');
  }
  const releasePath = path.join(preparedDirectory, 'release.json');
  if (existsSync(releasePath)) {
    throw new Error('Prepared artifact release.json already exists.');
  }
  if (!/^[0-9a-f]{64}$/.test(artifactTreeSha256 ?? '')) {
    throw new Error('artifactTreeSha256 must be a lowercase SHA-256 digest.');
  }
  const actualTree = computeArtifactTreeSha256(preparedDirectory);
  if (actualTree.artifactTreeSha256 !== artifactTreeSha256) {
    throw new Error('Prepared artifact tree hash does not match its handoff.');
  }
  const validation = validateStaticSite(preparedDirectory);
  if (validation.errors.length > 0) {
    throw new Error(
      `Prepared artifact failed static validation:\n${validation.errors.join('\n')}`,
    );
  }
  requireSha(sourceRevision, 'sourceRevision');
  if (!Number.isSafeInteger(Number(artifactId)) || Number(artifactId) <= 0) {
    throw new Error('artifactId must be a positive integer.');
  }
  if (!/^sha256:[0-9a-f]{64}$/.test(artifactDigest ?? '')) {
    throw new Error('artifactDigest must contain a valid SHA-256 digest.');
  }
  const deployedInput = now instanceof Date ? now.toISOString() : now;
  const metadata = validateReleaseMetadata({
    schemaVersion: 1,
    sourceRevision,
    buildRevision: sourceRevision,
    artifactId: Number(artifactId),
    artifactSha256: artifactDigest.slice('sha256:'.length),
    artifactTreeSha256,
    builtAtUtc: timestampUtc(builtAtUtc, 'builtAtUtc'),
    deployedAtUtc: timestampUtc(deployedInput, 'deployedAtUtc'),
  });
  writeFileSync(releasePath, `${JSON.stringify(metadata, null, 2)}\n`, 'utf8');
  return metadata;
}

function main() {
  const environment = process.env;
  const metadata = finalizeProduction({
    preparedDirectory: requireEnvironment(environment, 'PREPARED_DIRECTORY'),
    sourceRevision: requireEnvironment(environment, 'SOURCE_REVISION'),
    artifactId: requireEnvironment(environment, 'ARTIFACT_ID'),
    artifactDigest: requireEnvironment(environment, 'ARTIFACT_DIGEST'),
    artifactTreeSha256: requireEnvironment(environment, 'ARTIFACT_TREE_SHA256'),
    builtAtUtc: requireEnvironment(environment, 'BUILT_AT_UTC'),
  });
  appendJobOutputs(environment, {
    source_revision: metadata.sourceRevision,
    artifact_sha256: metadata.artifactSha256,
    artifact_tree_sha256: metadata.artifactTreeSha256,
    built_at_utc: metadata.builtAtUtc,
    deployed_at_utc: metadata.deployedAtUtc,
  });
  appendStepSummary(
    environment,
    `## Production release metadata\n\n- Source revision: ${metadata.sourceRevision}\n- Artifact ID: ${metadata.artifactId}\n- Artifact SHA-256: ${metadata.artifactSha256}\n- Artifact tree SHA-256: ${metadata.artifactTreeSha256}\n- Built at: ${metadata.builtAtUtc}\n- Deployment timestamp: ${metadata.deployedAtUtc}`,
  );
  console.log(`Finalized release.json for ${metadata.sourceRevision}.`);
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
