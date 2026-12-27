# Pull request CI

`.github/workflows/ci.yml` runs for opened, synchronized, reopened, and ready-for-review pull
requests and for pushes to `main`. A new head cancels the superseded run for that pull request or the
older run for the same branch. CI uses no deployment or provider credentials and does not deploy a
preview or production site. The main-push result is the only automatic input accepted by T004; its
`github.sha` must still equal the current protected `main` head when deployment resolves and publishes.

## Required result

| Job | GitHub check | Verification |
| --- | --- | --- |
| `site` | `Site quality and build` | Installs Node 24.24.0, npm 11.21.3, and locked npm dependencies; runs formatting, lint, TypeScript/content contracts, Node positive/negative fixtures, production build, internal link/fragment/asset validation, and Playwright desktop/320-pixel shell checks. |
| `sdd` | `SDD validation` | Installs uv 0.13.15 and Python 3.11.14; runs `./scripts/validate-sdd.sh` and all Python validator/workflow tests with exact PyYAML and jsonschema versions. |
| `required` | `Required PR checks` | Evaluates both dependencies even after failure, cancellation, or skipping. Only two exact `success` results pass. |

The repository's `main` ruleset must require **`Required PR checks`** with strict up-to-date checking.
The individual jobs and artifact are useful diagnostics, but the aggregate is the merge gate. Inspect
the live configuration with:

```bash
gh api repos/ai-sintera/site/rulesets/30558235
```

The `required_status_checks` rule must contain the current aggregate context. Existing
non-fast-forward, deletion, and bypass settings are not implicitly changed by routine CI updates.

## Summaries and static artifact

Each job writes its source revision and gate outcomes to the GitHub Step Summary. For a pull request the
source is the PR head; for a main push it is `github.sha`. The tested build revision remains the exact
checked-out `github.sha` in both cases. The aggregate summary names
any non-success dependency and links the workflow run. Existing Node and Python negative fixtures
intentionally corrupt temporary routes, fragments, assets, manifests, and extension state; CI succeeds
only when those violations are rejected as expected. T002 acceptance additionally uses an isolated,
clearly marked broken-fixture test PR to prove a real failed aggregate and merge block; that fixture is
closed unmerged and is never part of the implementation head.

After every site gate succeeds, `actions/upload-artifact` uploads the complete `dist/` directory as:

```text
site-dist-<github.sha>
```

Here `github.sha` is the actual pull request build revision checked out by Actions. The summary records
both this build revision and the pull request head SHA. The upload step fails if `dist/` is absent, and
the summary fails if GitHub does not return an artifact URL. Artifacts are retained for seven days and
are never downloaded from an earlier run by this workflow. A successful artifact is not a preview,
production deployment, or independent accessibility approval.

## Determinism and credentials

- Actions are pinned to reviewed full source commits; versions, revisions, and licenses are recorded in
  [`specs/001-site/research.md`](../specs/001-site/research.md).
- setup-node reads exact Node 24.24.0 from `.nvmrc` and caches npm downloads using `package-lock.json`.
  npm 11.21.3 is installed explicitly and both runtime versions are asserted before `npm ci`.
- setup-uv installs exact uv 0.13.15 and Python 3.11.14. Required archive verification uses the official
  Linux x86_64 SHA-256 explicitly because setup-uv 10.4.2 predates this uv release. The uv cache is
  keyed by `scripts/validate-sdd.sh`, which records the exact validator package versions.
- Checkout does not persist credentials. Top-level token permission is only `contents: read`; artifact
  upload uses the runner's scoped runtime capability. No `secrets` value, analytics credential,
  preview token, production credential, or privileged `pull_request_target` trigger is used.
- Jobs have explicit 30-, 15-, and 5-minute timeouts. Caches never replace locked installation or a
  passing validation command.

## Reproduce locally

From the repository root with the documented Node, npm, Python, and uv prerequisites:

```bash
npm ci
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run check:site
npx playwright install chromium
npm run test:shell

./scripts/validate-sdd.sh
uv run --no-project \
  --with 'PyYAML==6.0.5' \
  --with 'jsonschema==4.26.0' \
  python3 -m unittest discover -s tests -v
```

The browser suite also needs standard Chromium system libraries. On an authorized Ubuntu host,
`npx playwright install --with-deps chromium` installs both; otherwise follow
[`specs/001-site/quickstart.md`](../specs/001-site/quickstart.md). When actionlint is available, run:

```bash
actionlint .github/workflows/ci.yml
```

Local success does not replace the actual pull request checks, artifact inspection, or live ruleset
verification.

## Rollback

Revert the workflow, workflow regression tests, and this documentation together. In the same reviewed
operation, remove or replace `Required PR checks` in the `main` ruleset. Removing only the workflow
leaves an intentionally unsatisfiable merge gate; removing only enforcement weakens FR-012. Keep the
T001 Astro source and T000 SDD validator unless their own reviewed rollbacks are requested. T003/T004
preview and deployment configuration is outside this rollback.
