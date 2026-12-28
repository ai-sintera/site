import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PREVIEW_REPOSITORY,
  appendJobOutputs,
  appendStepSummary,
  githubRequest,
  requireEnvironment,
  requirePrNumber,
} from './preview-lib.mjs';

function previewDirectories(pagesDirectory) {
  const root = path.join(pagesDirectory, 'previews');
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .map((entry) => {
      const match = /^pr-([1-9][0-9]*)$/.exec(entry.name);
      if (!match) return null;
      if (entry.isSymbolicLink() || !entry.isDirectory()) {
        throw new Error(
          `Preview path is not a regular directory: ${entry.name}`,
        );
      }
      return {
        number: Number(match[1]),
        directory: path.join(root, entry.name),
      };
    })
    .filter(Boolean)
    .sort((left, right) => left.number - right.number);
}

function expiresAt(directory) {
  const metadataPath = path.join(directory, 'preview.json');
  if (!existsSync(metadataPath)) return null;
  try {
    const metadata = JSON.parse(readFileSync(metadataPath, 'utf8'));
    const timestamp = new Date(metadata.expiresAtUtc);
    return Number.isFinite(timestamp.getTime()) ? timestamp : null;
  } catch {
    return null;
  }
}

export async function planCleanup({
  pagesDirectory,
  mode,
  prNumber,
  now = new Date(),
  getPullRequest,
}) {
  if (!['closed', 'manual', 'schedule'].includes(mode)) {
    throw new Error(`Unsupported cleanup mode: ${mode}`);
  }
  const requested = mode === 'schedule' ? null : requirePrNumber(prNumber);
  const removed = [];
  for (const preview of previewDirectories(pagesDirectory)) {
    let shouldRemove = requested !== null && preview.number === requested;
    if (mode === 'schedule') {
      const expiry = expiresAt(preview.directory);
      shouldRemove = expiry !== null && expiry <= now;
      if (!shouldRemove) {
        if (typeof getPullRequest !== 'function') {
          throw new Error(
            'Scheduled cleanup requires pull request state inspection.',
          );
        }
        const pullRequest = await getPullRequest(preview.number);
        shouldRemove = pullRequest.state === 'closed';
      }
    }
    if (!shouldRemove) continue;
    rmSync(preview.directory, { recursive: true, force: true });
    removed.push(preview.number);
  }
  return removed;
}

async function main() {
  const environment = process.env;
  const mode = requireEnvironment(environment, 'CLEANUP_MODE');
  const token = requireEnvironment(environment, 'GITHUB_TOKEN');
  const removed = await planCleanup({
    pagesDirectory: requireEnvironment(environment, 'PAGES_DIRECTORY'),
    mode,
    prNumber: environment.PR_NUMBER,
    getPullRequest: async (number) => {
      return githubRequest(
        token,
        'GET',
        `/repos/${PREVIEW_REPOSITORY}/pulls/${number}`,
      );
    },
  });
  appendJobOutputs(environment, {
    changed: removed.length > 0 ? 'true' : 'false',
    removed_count: removed.length,
  });
  const detail = removed.length
    ? `Removed preview directories: ${removed.map((number) => `pr-${number}`).join(', ')}.`
    : 'No preview directories matched the close/expiry criteria.';
  appendStepSummary(environment, `## Preview cleanup\n\n${detail}`);
  console.log(detail);
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main();
}
