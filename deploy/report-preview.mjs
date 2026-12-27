import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PREVIEW_COMMENT_MARKER,
  PREVIEW_REPOSITORY,
  appendStepSummary,
  failureComment,
  githubRequest,
  previewComment,
  reportConclusion,
  requireEnvironment,
} from './preview-lib.mjs';

async function upsertComment(token, prNumber, body) {
  let existing = null;
  let page = 1;
  while (!existing) {
    const comments = await githubRequest(
      token,
      'GET',
      `/repos/${PREVIEW_REPOSITORY}/issues/${prNumber}/comments?per_page=100&page=${page}`,
    );
    existing = comments.find(
      (comment) =>
        comment.user?.type === 'Bot' &&
        comment.body?.includes(PREVIEW_COMMENT_MARKER),
    );
    if (comments.length < 100) break;
    page += 1;
  }
  if (existing) {
    return githubRequest(
      token,
      'PATCH',
      `/repos/${PREVIEW_REPOSITORY}/issues/comments/${existing.id}`,
      { body },
    );
  }
  return githubRequest(
    token,
    'POST',
    `/repos/${PREVIEW_REPOSITORY}/issues/${prNumber}/comments`,
    {
      body,
    },
  );
}

async function completeCheck(
  token,
  checkRunId,
  conclusion,
  detailsUrl,
  title,
  summary,
) {
  return githubRequest(
    token,
    'PATCH',
    `/repos/${PREVIEW_REPOSITORY}/check-runs/${checkRunId}`,
    {
      status: 'completed',
      completed_at: new Date().toISOString(),
      conclusion,
      details_url: detailsUrl,
      output: { title, summary },
    },
  );
}

async function main() {
  const environment = process.env;
  const checkRunId = environment.CHECK_RUN_ID;
  if (!checkRunId) {
    appendStepSummary(
      environment,
      '## Preview reporting\n\nNo pull request check was created because preview resolution failed before identifying a valid PR. See the workflow logs.',
    );
    return;
  }
  const token = requireEnvironment(environment, 'GITHUB_TOKEN');
  const prNumber = requireEnvironment(environment, 'PR_NUMBER');
  const runUrl = requireEnvironment(environment, 'RUN_URL');
  const results = {
    resolve: requireEnvironment(environment, 'RESOLVE_RESULT'),
    prepare: requireEnvironment(environment, 'PREPARE_RESULT'),
    publish: requireEnvironment(environment, 'PUBLISH_RESULT'),
  };
  const conclusion = reportConclusion(results);
  const resultText = `Resolve: ${results.resolve}; prepare: ${results.prepare}; publish: ${results.publish}.`;

  if (conclusion === 'success') {
    const body = previewComment({
      prNumber,
      sourceRevision: requireEnvironment(environment, 'PR_HEAD_SHA'),
      buildRevision: requireEnvironment(environment, 'BUILD_SHA'),
      artifactSha256: requireEnvironment(environment, 'ARTIFACT_SHA256'),
      expiresAtUtc: requireEnvironment(environment, 'EXPIRES_AT_UTC'),
    });
    try {
      await upsertComment(token, prNumber, body);
      const previewUrl = requireEnvironment(environment, 'PREVIEW_URL');
      await completeCheck(
        token,
        checkRunId,
        'success',
        previewUrl,
        'Preview ready',
        `${body}\n\n[Open the deployment run](${runUrl})`,
      );
      appendStepSummary(environment, body);
      console.log(`Published preview report for PR #${prNumber}.`);
    } catch (error) {
      await completeCheck(
        token,
        checkRunId,
        'failure',
        runUrl,
        'Preview reporting failed',
        `${error.message}\n\n${resultText}`,
      );
      throw error;
    }
    return;
  }

  const title =
    conclusion === 'cancelled'
      ? 'Preview deployment cancelled'
      : 'Preview deployment failed';
  const summary = `${resultText}\n\n[Open the preview workflow run](${runUrl})`;
  await completeCheck(token, checkRunId, conclusion, runUrl, title, summary);
  await upsertComment(token, prNumber, failureComment(runUrl, resultText));
  appendStepSummary(environment, `## ${title}\n\n${summary}`);
  console.log(`${title}: ${resultText}`);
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
