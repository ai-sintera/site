# Production release and rollback

T004 selects **Cloudflare Pages Direct Upload** for production in
[ADR-004](../specs/001-site/decisions/ADR-004.md). This is independent of the T003 preview-only GitHub
Pages `gh-pages` branch. The production project uses `main` as its production branch and serves the
validated static artifact without rebuilding it. The initial origin is the project's clean HTTPS
`pages.dev` URL; custom-domain and canonical metadata work remains in T030.

**T004 does not provide merge or live-deployment authorization.** Creating a Cloudflare project, adding
credentials, performing real releases, and running the live rollback drill require maintainer setup and
separate explicit authorization. Until those operations are authorized and observed, their status is
**not-run**, even when all local and pull request checks pass.

## Protected environment

Only the `publish` and `rollback` jobs in `.github/workflows/deploy.yml` reference the GitHub environment
named `production`. Configure it with:

- **Required reviewers**: at least one designated release reviewer must approve before a job can access
  environment secrets. The reviewer performs an independent release check; an approval is not a substitute
  for green CI or current-main verification.
- **Deployment branches and tags**: selected branches only, with a single custom policy for `main` and no
  tag policy. Both automatic `workflow_run` and manual dispatch must use the trusted default-branch
  workflow. Do not allow a feature branch to deploy production.
- Environment secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- Non-secret environment variables `CLOUDFLARE_PROJECT_NAME` and `PRODUCTION_URL`.

`PRODUCTION_URL` must be an absolute HTTPS origin or path with no username, password, query, or fragment.
Initially use `https://<cloudflare-project-name>.pages.dev/`. Do not invent a custom domain before T030.
The token must be a custom Cloudflare token with only **Account → Cloudflare Pages → Edit** for the one
containing account. Do not use a global API key, an account-owner token, or the T003 GitHub token. Account
ID and token values must never appear in source, Step Summaries, `release.json`, logs, or issue/PR text.

Inspect configuration without exposing values:

```bash
gh api repos/ai-sintera/site/environments/production
gh api repos/ai-sintera/site/environments/production/deployment-branch-policies
gh secret list --repo ai-sintera/site --env production
gh variable list --repo ai-sintera/site --env production
```

The environment readback must show the reviewer and `main` policy. Secret/variable listings prove names,
not values or a working provider. CI, preview, resolve, and prepare jobs receive no production secret.

## One-time Cloudflare project setup

A maintainer with separately authorized provider access creates a Direct Upload project whose production
branch is `main`. Use the locked Wrangler from this repository, not an unpinned global installation:

```bash
npm ci
export CLOUDFLARE_ACCOUNT_ID='<maintainer-supplied-account-id>'
export CLOUDFLARE_API_TOKEN='<maintainer-supplied-pages-edit-token>'
export CLOUDFLARE_PROJECT_NAME='<approved-project-name>'
npx --no-install wrangler pages project create "$CLOUDFLARE_PROJECT_NAME" --production-branch main
```

Do not connect automatic Git builds or automatic preview deployments to this production project. Store the
values only in the protected GitHub environment described above. The local shell must not be reused for an
agent deployment merely because credentials are present. Provider setup alone is not a deployment.

## Full green-main gate

T002's complete `Pull Request CI` workflow now also runs for pushes to `main`. The source run must be a
completed successful `push` run in `ai-sintera/site`, on `main`, for the **current** main commit. The
production resolver independently requires all three jobs to succeed:

- `Site quality and build`;
- `SDD validation`;
- `Required PR checks`.

It then requires exactly one unexpired `site-dist-<current-main-SHA>` artifact from the same run with a
valid GitHub SHA-256 digest. Failed, cancelled, wrong-event, wrong-branch, stale, missing-job, ambiguous,
expired, or wrong-revision inputs fail before the production environment is entered. A green older run is
never selected as a fallback.

`workflow_run` supplies the automatic trigger after the reviewed `deploy.yml` exists on the default branch.
A registered workflow can also be dispatched explicitly with a successful main CI run ID:

```bash
gh workflow run deploy.yml --repo ai-sintera/site --ref main \
  -f operation=deploy \
  -f run_id=<successful-current-main-ci-run-id>
```

Before the new filename reaches `main`, direct dispatch returns 404 and automatic `workflow_run` activation
is not available. A disposable registered-path harness may test refusal on a real runner, but it is not
proof of automatic activation, a green-main deployment, or a rollback. Do not report those separate gates
as successful from a harness.

## Artifact preparation and public provenance

The read-only prepare job downloads the selected artifact with digest mismatch set to error, rejects
symlinks, special files, unsafe paths, and a pre-existing `release.json`, reruns static validation, and
copies files byte-for-byte. It computes a deterministic SHA-256 over sorted relative paths and file bytes,
then uploads a one-day handoff. It does not rebuild Astro or adapt URLs.

After environment approval, the publish job downloads that handoff, validates it again, and rechecks the
current protected `main` head through both Git and the GitHub API. It writes `release.json` immediately
before provider upload. The closed schema is
[`production-release.schema.json`](../specs/001-site/contracts/production-release.schema.json):

| Field                             | Public meaning                                                     |
| --------------------------------- | ------------------------------------------------------------------ |
| `schemaVersion`                   | Contract version `1`.                                              |
| `sourceRevision`, `buildRevision` | The same full current-main commit tested by CI.                    |
| `artifactId`                      | Source GitHub artifact numeric ID.                                 |
| `artifactSha256`                  | SHA-256 digest reported for that source artifact.                  |
| `artifactTreeSha256`              | Deterministic digest of the validated static paths and bytes.      |
| `builtAtUtc`                      | Successful source CI run timestamp.                                |
| `deployedAtUtc`                   | Timestamp generated after approval immediately before publication. |

No additional keys, credentials, private repository content, personal information, or sensitive query data
are allowed. Rollback restores this original metadata with the immutable provider deployment; it does not
assign a new source revision or rewrite the original deployment timestamp.

## Publication and verification

Publication and rollback share the non-cancelling `site-production` concurrency group. Before upload, the
publish job records the current canonical production deployment ID. The initial deployment records no
predecessor; later deployment summaries provide the exact rollback target.

Commit-pinned `cloudflare/wrangler-action` v4.1.3 uses the locked Wrangler 4.177.0 to run Direct Upload with
`--branch=main`, the exact `--commit-hash`, and `--commit-dirty=false`. It receives no GitHub token and the
job has no `deployments: write`, Pages, or OIDC permission.

A release is successful only after every check passes:

1. The returned Cloudflare deployment ID is a successful production deployment on `main` with the exact
   source commit and clean metadata.
2. The project's canonical production deployment equals that returned ID.
3. The public HTTPS `release.json` exactly matches all expected source, artifact, tree, and timestamp fields.
4. The public HTML contains its main heading and the existing desktop/320-pixel browser suite passes against
   `PRODUCTION_URL`.

A timeout or partial provider result is not success. Inspect the run and provider state, then retry the same
operation. Do not rebuild or deploy a different artifact as an implicit recovery.

## Rollback to the previous successful deployment

Use the **Previous deployment ID** recorded by the later successful deployment's Step Summary. The target
must still be a successful, retained Cloudflare production deployment. Dispatch:

```bash
gh workflow run deploy.yml --repo ai-sintera/site --ref main \
  -f operation=rollback \
  -f target_deployment_id=<recorded-previous-deployment-id>
```

The protected rollback job:

1. Reads the current canonical deployment and production history.
2. If the requested target is already canonical, treats the request as a verification-only no-op.
3. Otherwise requires the target to be the immediate earlier successful production deployment. Missing
   predecessors, equal predecessor timestamps, deleted/preview/failed targets, and any other target fail
   without mutation.
4. Reads the target deployment's immutable public `release.json` and validates its source commit against
   the provider before mutation.
5. Rechecks that the canonical deployment still equals the original current release immediately before
   calling the documented Cloudflare rollback endpoint, then waits for the target to become canonical and
   repeats the exact public metadata, HTML, desktop, and 320-pixel checks. A concurrent canonical change
   stops the mutation.

Repeat the same dispatch after an uncertain timeout. If the first request succeeded, the second observes
an already-canonical target and performs no additional rollback. This is intentionally safer than blindly
choosing whatever appears second in an unordered provider response.

Cloudflare documents that deleted deployments cannot be rollback targets. Deployments older than 30 days
may be removed except the latest 100 and current production. Normal sequential rollback uses the immediate
predecessor retained in that window. If the recorded target is unavailable, stop and investigate; do not
select an arbitrary older release or rebuild from an expired GitHub artifact.

## Local verification and live acceptance

```bash
npm test
uv run --no-project \
  --with 'PyYAML==6.0.5' \
  --with 'jsonschema==4.26.0' \
  python3 -m unittest discover -s tests -v
actionlint .github/workflows/ci.yml .github/workflows/preview.yml .github/workflows/deploy.yml
```

The fixtures cover green-current-main resolution, every required-job/artifact refusal, safe preparation,
metadata/tree drift, clean HTTPS URLs, provider stage/commit mismatch, unordered history, ambiguous or
missing predecessors, explicit target validation, and no-op rollback retries. They use no production
credential and perform no live operation.

Live SC-006 acceptance remains **not-run** until separately authorized evidence shows:

- two distinct successful current-main releases with matching public provenance and browser checks;
- rollback to the recorded predecessor with its original metadata and passing public checks;
- an immediate repeated rollback request that is a verified no-op;
- the automatic default-branch `workflow_run` path and its run links.

A failed/non-main hosted refusal and an ordinary green PR are useful implementation evidence, but neither
is a substitute for this live drill.

## Source rollback and disabling releases

Reverting T004 source requires a reviewed change covering `deploy.yml`, production helpers/tests/docs, the
Cloudflare Action and Wrangler pins, the new release contract, and the `main` CI trigger together. Preserve
or deliberately review the existing PR required check and T003 preview workflow rather than removing them
as a side effect.

Disabling `Production deployment` stops new releases but does not restore content already live. Use the
provider rollback procedure for content recovery. Removing a Cloudflare project, deleting provider history,
rotating/revoking credentials, or changing DNS is an external destructive operation outside routine source
rollback and requires its own authorization.
