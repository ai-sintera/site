import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PREVIEW_CHECK_NAME,
  PREVIEW_REPOSITORY,
  appendJobOutputs,
  appendStepSummary,
  githubRequest,
  previewUrlFor,
  requireEnvironment,
  requirePrNumber,
  requireSha,
  selectSourceArtifact,
} from './preview-lib.mjs';

async function sourceRun(event, environment, token) {
  if (environment.GITHUB_EVENT_NAME === 'workflow_run') {
    return event.workflow_run;
  }
  if (environment.GITHUB_EVENT_NAME === 'workflow_dispatch') {
    const runId = requireEnvironment(environment, 'INPUT_RUN_ID');
    if (!/^[1-9][0-9]*$/.test(runId))
      throw new Error('INPUT_RUN_ID must be a positive integer.');
    return githubRequest(
      token,
      'GET',
      `/repos/${PREVIEW_REPOSITORY}/actions/runs/${runId}`,
    );
  }
  throw new Error(
    `Preview resolution does not support ${environment.GITHUB_EVENT_NAME}.`,
  );
}

async function allArtifacts(runId, token) {
  const artifacts = [];
  let page = 1;
  let total;
  do {
    const response = await githubRequest(
      token,
      'GET',
      `/repos/${PREVIEW_REPOSITORY}/actions/runs/${runId}/artifacts?per_page=100&page=${page}`,
    );
    total = response.total_count;
    if (!Array.isArray(response.artifacts))
      throw new Error('Artifact API returned no list.');
    artifacts.push(...response.artifacts);
    if (response.artifacts.length === 0 && artifacts.length < total) {
      throw new Error(
        'Artifact API pagination ended before the declared total.',
      );
    }
    page += 1;
  } while (artifacts.length < total);
  return artifacts;
}

async function main() {
  const environment = process.env;
  const token = requireEnvironment(environment, 'GITHUB_TOKEN');
  if (
    requireEnvironment(environment, 'GITHUB_REPOSITORY') !== PREVIEW_REPOSITORY
  ) {
    throw new Error(`Preview automation is pinned to ${PREVIEW_REPOSITORY}.`);
  }
  const event = JSON.parse(
    readFileSync(requireEnvironment(environment, 'GITHUB_EVENT_PATH'), 'utf8'),
  );
  const run = await sourceRun(event, environment, token);
  if (!Number.isSafeInteger(run?.id) || run.id <= 0)
    throw new Error('Invalid source run ID.');
  if (run.name !== 'Pull Request CI')
    throw new Error('Source workflow is not Pull Request CI.');
  if (run.event !== 'pull_request')
    throw new Error('Source CI run did not originate from a PR.');
  if (run.status !== 'completed')
    throw new Error('Source CI run is not completed.');
  if (!Array.isArray(run.pull_requests) || run.pull_requests.length !== 1) {
    throw new Error(
      `Expected exactly one source pull request; found ${run.pull_requests?.length ?? 0}.`,
    );
  }

  const number = requirePrNumber(run.pull_requests[0].number);
  if (
    environment.GITHUB_EVENT_NAME === 'workflow_dispatch' &&
    number !==
      requirePrNumber(
        requireEnvironment(environment, 'INPUT_PULL_REQUEST_NUMBER'),
      )
  ) {
    throw new Error(
      'Dispatched PR number does not match the CI run pull request.',
    );
  }
  const pullRequest = await githubRequest(
    token,
    'GET',
    `/repos/${PREVIEW_REPOSITORY}/pulls/${number}`,
  );
  if (pullRequest.base?.repo?.full_name !== PREVIEW_REPOSITORY) {
    throw new Error(
      'Pull request base repository does not match the preview repository.',
    );
  }
  if (pullRequest.state !== 'open')
    throw new Error(`Pull request #${number} is not open.`);
  const sourceRevision = requireSha(pullRequest.head?.sha, 'Pull request head');
  requireSha(run.head_sha, 'Source run head');
  if (sourceRevision !== run.head_sha) {
    throw new Error(
      'CI run is stale: its head does not match the current pull request head.',
    );
  }

  const previewUrl = previewUrlFor(number);
  const currentRunUrl = `${requireEnvironment(environment, 'GITHUB_SERVER_URL')}/${PREVIEW_REPOSITORY}/actions/runs/${requireEnvironment(environment, 'GITHUB_RUN_ID')}`;
  const outputs = {
    deploy: 'true',
    pr_number: number,
    pr_head_sha: sourceRevision,
    run_id: run.id,
    preview_url: previewUrl,
    built_at_utc: run.run_started_at ?? run.created_at,
    run_url: currentRunUrl,
  };
  appendJobOutputs(environment, outputs);

  let checkRunId = null;
  try {
    const check = await githubRequest(
      token,
      'POST',
      `/repos/${PREVIEW_REPOSITORY}/check-runs`,
      {
        name: PREVIEW_CHECK_NAME,
        head_sha: sourceRevision,
        status: 'in_progress',
        started_at: new Date().toISOString(),
        details_url: currentRunUrl,
        external_id: requireEnvironment(environment, 'GITHUB_RUN_ID'),
        output: {
          title: 'Preparing preview',
          summary: `Validating the successful CI artifact before publishing ${previewUrl}`,
        },
      },
    );
    checkRunId = check.id;
    appendJobOutputs(environment, { check_run_id: checkRunId });

    if (run.conclusion !== 'success') {
      throw new Error(
        `Source CI conclusion is ${run.conclusion}, not success.`,
      );
    }
    const artifact = selectSourceArtifact(
      await allArtifacts(run.id, token),
      run.id,
    );
    appendJobOutputs(environment, {
      artifact_id: artifact.id,
      artifact_digest: artifact.digest,
      build_sha: artifact.buildRevision,
    });
    appendStepSummary(
      environment,
      `## Preview resolution\n\n- Source CI run: ${run.id}\n- Pull request: #${number}\n- Pull request head: ${sourceRevision}\n- Tested CI build: ${artifact.buildRevision}\n- Artifact: ${artifact.id}\n- Preview: ${previewUrl}`,
    );
    console.log(
      `Resolved PR #${number}, run ${run.id}, artifact ${artifact.id}.`,
    );
  } catch (error) {
    if (checkRunId !== null) {
      await githubRequest(
        token,
        'PATCH',
        `/repos/${PREVIEW_REPOSITORY}/check-runs/${checkRunId}`,
        {
          status: 'completed',
          completed_at: new Date().toISOString(),
          conclusion: 'failure',
          details_url: currentRunUrl,
          output: {
            title: 'Preview resolution failed',
            summary: `${error.message}\n\n[Open the preview workflow run](${currentRunUrl})`,
          },
        },
      );
    }
    throw error;
  }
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
