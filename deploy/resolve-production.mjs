import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CI_WORKFLOW_NAME,
  PRODUCTION_REPOSITORY,
  appendJobOutputs,
  appendStepSummary,
  githubRequest,
  requireEnvironment,
  resolveSourceRun,
} from './production-lib.mjs';

async function allPages(token, route, key) {
  const values = [];
  let page = 1;
  let total;
  do {
    const response = await githubRequest(
      token,
      'GET',
      `${route}${route.includes('?') ? '&' : '?'}per_page=100&page=${page}`,
    );
    total = response.total_count;
    if (!Number.isSafeInteger(total) || total < 0) {
      throw new Error(`GitHub ${key} API returned an invalid total.`);
    }
    if (!Array.isArray(response[key])) {
      throw new Error(`GitHub API returned no ${key} list.`);
    }
    values.push(...response[key]);
    if (response[key].length === 0 && values.length < total) {
      throw new Error(
        `GitHub ${key} pagination ended before the declared total.`,
      );
    }
    page += 1;
  } while (values.length < total);
  if (values.length !== total) {
    throw new Error(`GitHub ${key} pagination returned inconsistent results.`);
  }
  return values;
}

async function main() {
  const environment = process.env;
  if (
    requireEnvironment(environment, 'GITHUB_REPOSITORY') !==
    PRODUCTION_REPOSITORY
  ) {
    throw new Error(
      `Production automation is pinned to ${PRODUCTION_REPOSITORY}.`,
    );
  }
  const token = requireEnvironment(environment, 'GITHUB_TOKEN');
  const event = JSON.parse(
    readFileSync(requireEnvironment(environment, 'GITHUB_EVENT_PATH'), 'utf8'),
  );

  let runId;
  if (environment.GITHUB_EVENT_NAME === 'workflow_run') {
    runId = event.workflow_run?.id;
  } else if (environment.GITHUB_EVENT_NAME === 'workflow_dispatch') {
    if (requireEnvironment(environment, 'INPUT_OPERATION') !== 'deploy') {
      throw new Error('Production resolution supports only deploy dispatch.');
    }
    const input = requireEnvironment(environment, 'INPUT_RUN_ID');
    if (!/^[1-9][0-9]*$/.test(input)) {
      throw new Error('INPUT_RUN_ID must be a positive integer.');
    }
    runId = Number(input);
  } else {
    throw new Error(
      `Production resolution does not support ${environment.GITHUB_EVENT_NAME}.`,
    );
  }
  if (!Number.isSafeInteger(runId) || runId <= 0) {
    throw new Error('Source CI run ID is invalid.');
  }

  const [run, branch] = await Promise.all([
    githubRequest(
      token,
      'GET',
      `/repos/${PRODUCTION_REPOSITORY}/actions/runs/${runId}`,
    ),
    githubRequest(
      token,
      'GET',
      `/repos/${PRODUCTION_REPOSITORY}/branches/main`,
    ),
  ]);
  if (run.id !== runId) throw new Error('GitHub returned a different CI run.');
  const [jobs, artifacts] = await Promise.all([
    allPages(
      token,
      `/repos/${PRODUCTION_REPOSITORY}/actions/runs/${runId}/jobs`,
      'jobs',
    ),
    allPages(
      token,
      `/repos/${PRODUCTION_REPOSITORY}/actions/runs/${runId}/artifacts`,
      'artifacts',
    ),
  ]);
  const resolved = resolveSourceRun({
    run,
    jobs,
    artifacts,
    currentMainRevision: branch.commit?.sha,
  });
  appendJobOutputs(environment, {
    deploy: 'true',
    run_id: resolved.runId,
    source_sha: resolved.sourceRevision,
    build_sha: resolved.buildRevision,
    artifact_id: resolved.artifactId,
    artifact_digest: resolved.artifactDigest,
    built_at_utc: resolved.builtAtUtc,
    source_run_url: run.html_url,
  });
  appendStepSummary(
    environment,
    `## Production resolution\n\n- Source workflow: ${CI_WORKFLOW_NAME}\n- Source CI run: ${run.html_url}\n- Current main/source revision: ${resolved.sourceRevision}\n- Artifact ID: ${resolved.artifactId}\n- Artifact digest: ${resolved.artifactDigest}\n- Production environment access: none`,
  );
  console.log(
    `Resolved current main ${resolved.sourceRevision}, run ${runId}, artifact ${resolved.artifactId}.`,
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
