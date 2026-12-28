# Pull request previews

T003 publishes a temporary static preview at:

```text
https://ai-sintera.github.io/site/previews/pr-<N>/
```

The provider decision and trust boundary are recorded in
[ADR-003](../specs/001-site/decisions/ADR-003.md). This is a **preview-only GitHub Pages site** backed
by the orphan `gh-pages` branch. It has no custom domain and is not a production deployment. T004 must
select and protect production independently; it must not reuse this branch or token.

## Trigger and tested artifact

`.github/workflows/preview.yml` follows a completed `Pull Request CI` workflow through `workflow_run`.
The resolve job additionally requires `github.event.workflow_run.event == 'pull_request'` before doing any
work, so a successful T004 `main` push CI run is skipped rather than reported as a failed preview. This
uses the event type instead of a branch-name exclusion, preserving PRs whose source branch is named `main`.
Only an overall-successful run originating from `pull_request` is eligible. The resolver requires one
open source PR whose current head matches the CI run and exactly one unexpired artifact named:

```text
site-dist-<40-character-tested-build-SHA>
```

The artifact must belong to that same run and have a valid GitHub SHA-256 digest. A failed run, stale
head, closed PR, ambiguous PR list, missing/expired/duplicate artifact, wrong revision, or digest error
fails closed. No older run is searched for a replacement artifact.

GitHub activates and registers `workflow_run`/`workflow_dispatch` for this new workflow only after the
workflow exists on the default branch. Once registered, an explicit dispatch against a real green CI run
exercises the identical implementation:

```bash
gh workflow run 'Preview deployment' --repo ai-sintera/site --ref main \
  -f operation=deploy \
  -f run_id=<successful-ci-run-id> \
  -f pull_request_number=<matching-pr-number>
```

For pre-merge validation, direct dispatch of the new filename returns 404 because it is not yet
registered. T003 acceptance therefore used a disposable registered-path harness containing the exact
`preview.yml` content; the harness is not part of the candidate and is recorded in `evidence.md`. The
dispatch inputs are validated against the CI run; they do not select an arbitrary branch, artifact, or
URL. A manual pre-merge harness is not evidence that the automatic trigger has already activated.

## Jobs and credentials

| Job | Permissions | Behavior |
| --- | --- | --- |
| `resolve` | contents/Actions/PR read; checks write | Validates run/PR/artifact identity and opens the `Preview deployment` check on the PR head. |
| `prepare` | contents/Actions read | Downloads with `digest-mismatch: error`, reruns static validation, rejects symlinks/unsafe paths, adapts URLs, and creates provenance plus a one-day handoff artifact. |
| `publish` | contents write; Actions/PR read | Rechecks the open PR head, updates only `gh-pages:previews/pr-<N>/`, and polls the exact HTTPS revision. |
| `report` | contents read; checks/PR comments write | Completes the PR check, Step Summary, and one marker-based comment; runs after dependency failure/cancellation. |
| `cleanup` | contents write; PR read | Removes only closed, explicitly selected, or expired PR directories. |

There is no `pull_request_target`, provider secret, OIDC permission, Pages API permission, analytics
credential, or production credential. PR source is never checked out by the privileged follow-on.
Persisted Git credentials exist only in the isolated `gh-pages` publish/cleanup checkouts, which execute
no PR code or dependency lifecycle scripts. All external Actions use reviewed full commit pins.

The publisher and cleanup jobs share the `site-preview-pages-write` concurrency group so different PRs
cannot overwrite each other's branch updates. The publisher pushes only `HEAD:refs/heads/gh-pages`.
The protected `main` ruleset remains separate and unchanged. The workflow has no production environment,
production publish command, or production URL.

## URL adaptation and public metadata

The T002 artifact is not rebuilt. Preparation rewrites root-relative HTML attributes, social-image
metadata, `srcset`, inline/style-tag CSS, stylesheet `url(...)`, and string `@import` references below
the PR base path. External URLs, protocol-relative URLs, fragments, data URLs, and non-root-relative
references remain unchanged. Other files are copied byte-for-byte.

This is deliberately HTML/CSS adaptation, not a general JavaScript rewriting engine. Future client code
with new root-relative URL behavior requires new fixtures and live browser verification before release.

Each directory contains `preview.json` with only public provenance:

- `sourceRevision`, `buildRevision`, and artifact ID;
- `artifactSha256` from the GitHub artifact digest and a deterministic `artifactTreeSha256`;
- `builtAtUtc`, `preparedAtUtc`, and `expiresAtUtc`;
- PR number and clean preview URL.

It contains no access token, private repository content, personal information, or sensitive query data.
The preview and metadata are public; do not put confidential content in a PR artifact.

## PR reporting and failure behavior

Success updates a single comment containing the HTTPS link, PR head/build revisions, artifact digest,
and retention. The same information appears in the Step Summary and the completed `Preview deployment`
check. The check summary contains both the preview and workflow links; GitHub may keep its own Actions
run as the check's details URL.

Resolution, download, validation, publication, HTTP verification, and reporting errors fail their jobs.
The always-evaluated reporter completes the PR check as failure/cancelled and updates the marker comment
with the run link. A partially pushed directory whose exact metadata never verifies is **not** a
successful preview. Re-run the same dispatch after fixing the cause; publication replaces only that
PR directory and is safe to retry.

## Expiry and cleanup

- Closing a PR triggers immediate removal of `previews/pr-<N>/`.
- A preview expires **30 days** after its latest preparation; a new commit starts a new interval.
- A daily scheduled sweep removes expired previews and previews whose PR is closed. Scheduled Actions
  can be delayed by GitHub, so the sweep is best-effort rather than a real-time guarantee.
- Prepared handoff artifacts are retained for **one day**. T002 source artifacts retain their own
  seven-day policy; artifact expiry is not hosted-preview cleanup.
- Manual cleanup supports an explicit PR number and is idempotent:

  ```bash
  gh workflow run 'Preview deployment' --repo ai-sintera/site --ref main \
    -f operation=cleanup \
    -f pull_request_number=<pr-number>
  ```

Cleanup exits nonzero on API/Git failures and never removes an unrecognized directory name. An open PR
with missing/invalid metadata is retained unless it is explicitly selected for manual cleanup. If the
close event is missed, use manual cleanup or let the scheduled closed-PR sweep remove it.

## Local verification

```bash
npm test
uv run --no-project \
  --with 'PyYAML==6.0.5' \
  --with 'jsonschema==4.26.0' \
  python3 -m unittest discover -s tests -v
actionlint .github/workflows/preview.yml
```

The Node fixtures cover artifact selection, all dependency-result combinations, clean comments,
HTML/CSS adaptation, deterministic metadata, symlinks, reused outputs, and close/expiry cleanup. The
Python suite checks triggers, immutable Actions, job permissions, artifact binding, branch confinement,
reporting, and documentation. Live acceptance additionally requires the real HTTPS URL, metadata,
Chromium navigation/assets, PR check/comment/summary, and isolation inspection. After the workflow
verifies the deployment, run the complete desktop/320-pixel shell suite against it without starting a
local server:

```bash
PREVIEW_URL=https://ai-sintera.github.io/site/previews/pr-<N>/ npm run test:preview
```

The same checks cover local assets, unexpected third-party/failed requests, fragments, keyboard focus,
reduced motion, no-JavaScript navigation, and horizontal overflow. `npm run test:shell` remains the
local Astro-preview entry point used by T002 CI.

## Rollback

For one PR, run manual cleanup. To stop all previews, disable the `Preview deployment` workflow and the
GitHub Pages source, then remove preview directories through a reviewed `gh-pages` change. Reverting
`preview.yml` and the deployment scripts/docs restores source behavior; it does not remove content
already published until cleanup runs. None of these operations reverts T002, changes the `Required PR
checks` gate, deploys production, or performs a production rollback.
