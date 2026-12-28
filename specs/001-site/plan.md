# Implementation Plan: Sintera Public Site MVP

**Branch**: `feat/t004-production-deployment` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

T000 established the reviewable baseline: pinned Spec Kit 1.5.1 with Claude integration, concrete
site governance, project-local template overrides, an explicit external `sintera-sdd` boundary,
complete feature artifacts, and a schema-driven validator for required artifacts and brand assets.
T001 adds the locked static Astro/TypeScript foundation, shared responsive layout, draft content
collections, canonical favicon/wordmark/Open Graph assets, self-hosted fonts, and executable
build/static-output/browser checks. T002 adds fail-closed pull request quality jobs, revision-labelled
static artifacts, actionable summaries, and branch-rule enforcement. T003 adds isolated per-PR GitHub
Pages directories fed only by successful T002 artifacts, with visible failure checks and automatic
cleanup. T004 adds a complete green-main CI trigger, independent protected Cloudflare Pages production,
public release provenance, and idempotent previous-deployment rollback. Reviewed public content,
documentation, and final release quality remain later tasks without changing the agreed scope.

## Technical Context

- **Workflow**: Spec Kit 1.5.1; Claude skills integration; `sh` project scripts.
- **Validation**: Python 3.11+; `uv run --no-project` with exact `PyYAML==6.0.5` and
  `jsonschema==4.26.0`; standard-library `unittest`.
- **Site (T001 onward)**: Astro 7.5.3 with static output, TypeScript 6.0.3, npm 11.21.3 lockfile,
  and Node 24.24.0 as the documented runtime. Astro requires Node 22.23.4 or newer; TypeScript 7
  is excluded by the current `@astrojs/check` peer range.
- **Shell quality (T001)**: Prettier 3.10.3, ESLint 10.17.0, `@astrojs/check` 0.9.12,
  Node HTML Parser 9.0.23 static-output checks, and Playwright 1.66.1 desktop/320-pixel shell checks.
- **Pull request automation (T002)**: GitHub-hosted Ubuntu 24.04; commit-pinned checkout 7.0.1,
  setup-node 7.2.0, upload-artifact 7.0.2, and setup-uv 10.4.2. Node 24.24.0, npm 11.21.3, uv 0.13.15
  with an explicit archive SHA-256, and Python 3.11.14 are selected explicitly.
- **Preview automation (T003)**: commit-pinned download-artifact 8.0.1; a read-only resolver/preparer,
  an isolated `gh-pages` publisher, a check/comment reporter, and retry-safe close/scheduled cleanup.
  No external provider credentials, analytics, production environment, or production workflow are added.
- **Production automation (T004)**: `main` push CI plus a default-branch `workflow_run`/manual-dispatch
  deployment workflow; read-only resolve/preparation and protected publish/rollback jobs. Cloudflare
  wrangler-action 4.1.3 at commit `953926a2e2182532811c01a25e53647d93bf07c0` and locked Wrangler
  4.177.0 upload only the tested static handoff. Production secrets are environment-scoped and absent
  from CI, preview, resolution, and preparation.
- **Storage**: Git-versioned Markdown, YAML, JSON, SVG, and PNG; public preview files and non-sensitive
  revision metadata on the orphan `gh-pages` branch; independent immutable Cloudflare production
  deployments and public `release.json`; no runtime database.
- **Target**: Preview-only GitHub Pages project site selected by ADR-003 and independent Cloudflare Pages
  production selected by ADR-004. The initial production URL is its provider origin; custom domains and
  canonical metadata remain T030 work.
- **Scope**: T000 delivers no visitor-facing pages and makes no build, accessibility-test,
  preview, deployment, or rollback claims.

## Constitution Check

| Principle | Pre-design | Post-design | Evidence |
|---|---|---|---|
| Accurate, owned content | PASS | PASS for T001 | Draft collections retain source/role/revision metadata; T010/T020 routes remain planned |
| Accessible by default | PASS for design | PASS for T001 shell | Landmarks, a11y lint, keyboard/reduced-motion/browser checks, screenshots, and contrast measurements |
| Privacy before measurement | PASS | PASS for T001 | No analytics, embeds, remote assets, or Astro telemetry in npm entry points |
| Reproducible, gated releases | PASS for design | PASS for T004 design; live gates pending | Current-main/same-run CI binding, protected environment, immutable provider history, public provenance, and idempotent rollback |
| Canonical, traceable assets | PASS | PASS for T001 | 19 required SVG/PNG assets, documented ownership/alt text, and canonical `png/social-card.png` provenance |

No violation or complexity exception is required. Deployment and reviewed public-route gates are
not marked as executed until their implementation tasks; T001 records only its actual shell gates.

## Project Structure

```text
.specify/
  memory/constitution.md
  templates/overrides/{spec,plan,tasks,checklist}-template.md
  extensions.yml
  validation.yml
.claude/skills/                    # Generated Claude Spec Kit skills
docs/bootstrap.md
docs/ci.md                         # T002 local/remote verification and rollback
docs/previews.md                   # T003 preview trust boundary and operations
docs/release.md                    # T004 production configuration, verification, and rollback
.github/workflows/ci.yml           # T002 PR gates plus T004 identical main-push gates
.github/workflows/preview.yml      # T003 artifact-bound previews
.github/workflows/deploy.yml       # T004 protected production and rollback
scripts/validate-sdd.sh
scripts/validate_sdd.py
tests/test_validate_sdd.py
tests/test_ci_workflow.py           # T002/T004 CI workflow and aggregate-result regressions
tests/test_preview_workflow.py      # T003 preview workflow regressions
tests/test_deploy_workflow.py       # T004 production workflow regressions
tests/production-deployment.test.mjs # T004 resolver, artifact, provider, and rollback fixtures
src/                               # Existing static Astro source (T001)
public/brand/                      # Existing canonical assets
deploy/                            # T003 previews plus T004 production helpers
dist/                              # Generated by T001 build; ignored
specs/001-site/
  spec.md
  research.md
  data-model.md
  architecture.yaml
  plan.md
  tasks.md
  quickstart.md
  evidence.md
  contracts/
  checklists/
  decisions/
    ADR-001.md
    ADR-002.md                        # T002 additive FR-012 schema/traceability decision
    ADR-003.md                        # T003 preview-only provider and isolation decision
    ADR-004.md                        # T004 independent production provider and rollback decision
```

The machine-readable source of these boundaries is `architecture.yaml`, validated by
`contracts/architecture.schema.json`. The text tree is explanatory, not a second manifest.

## Content and Information Architecture

`data-model.md` is the canonical content inventory; `architecture.yaml` repeats its route
machine fields for validation. The five core public routes are `/`, `/product/`,
`/architecture/`, `/evaluation/`, and `/security/`. Documentation lives below `/docs/` with
an index and eight initial guides. Product, architecture, evaluation, security, runtime,
integration, site, and brand ownership remain roles rather than inferred individuals.

T010 authors reviewed page content; T020 publishes documentation. External source copies must
record an immutable source revision and proposed capabilities must remain labelled. T001 creates
the content collections using `contracts/site-content.schema.json` as the frontmatter contract.

## Accessibility and Privacy Design

The base layout in T001 supplies landmarks, skip navigation, focus behavior, responsive shell,
and font loading. T010/T020 apply semantic headings, useful alternative text, and reduced-motion
behavior to each reviewed route. T001 executes shell browser checks; T002 moves applicable checks
into pull-request CI; T030 completes final manual keyboard, contrast, and mobile review. No full-site
accessibility result is inferred from the shell alone.

The baseline introduces no analytics, forms, embeds, or remote scripts. Any later third-party
request must be inventoried and reviewed. T030 keeps analytics disabled until a privacy policy
is published. T003 uses no production credential or production publish permission; T004 limits
those privileges to the protected production environment.

## Asset and Deployment Design

`.specify/validation.yml` and `architecture.yaml` enumerate the same required baseline. The
validator checks required file presence, SVG XML parsing, PNG signatures, and 1024-square PNG
dimensions. T001 adds favicon, outlined dark/light wordmarks, and social-card SVG/PNG files to
that inventory. SVG remains editable source; social PNG is reproducibly derived from its SVG.
Space Grotesk, Inter, and IBM Plex Mono are locked, self-hosted Fontsource dependencies rather
than runtime third-party requests.

Deployment consumes `dist/` and follows `contracts/static-deployment.yaml`. T002 runs required
checks; T003 adds per-PR previews without production privileges; T004 runs the identical full CI workflow
for `main`, protects Cloudflare production through an approved environment, records source/artifact/tree
hashes and timestamps, and drills restoration of the previous successful provider deployment.

### T003 preview provider and trust boundary

ADR-003 selects a project GitHub Pages site backed only by the orphan `gh-pages` branch. Each PR uses
`/site/previews/pr-<N>/`; no custom domain is configured and this branch is not a production target.
The official Pages `preview` input is rejected because its upstream action explicitly labels it alpha
and unavailable publicly. Hosted providers requiring account tokens are rejected for this repository's
current credential-free preview boundary.

`preview.yml` reacts to successful completion of `Pull Request CI`. The privileged follow-on workflow
uses trusted source from its own ref and never checks out or executes the PR head. It accepts only a
`pull_request` run with overall success and exactly one open PR/head, then requires exactly one unexpired
`site-dist-<40-character build SHA>` artifact from that run. Missing, stale, duplicate, or mismatched
identity fails closed. Because GitHub only activates and registers the new workflow from the default
branch, pre-merge acceptance uses a disposable registered-path dispatch harness containing the exact
`preview.yml`, with the real CI run ID and PR number. Direct dispatch of the unregistered filename and
automatic `workflow_run` activation are not represented as successful pre-merge observations.

The resolve job has only Actions read and check write access. Preparation has only content/Actions read
access: it downloads the selected artifact with digest mismatch set to error, reruns static validation,
rejects symlinks and unsafe paths, rewrites root-relative HTML/CSS references under the PR prefix, and
adds public `preview.json` provenance with the contract fields `sourceRevision`, `artifactSha256`, and
`builtAtUtc` plus artifact digest, tree hash, and preparation/expiry timestamps. It never rebuilds Astro
or receives write credentials. The
publisher downloads only that prepared artifact, revalidates the current PR head, checks out `gh-pages`,
and changes only its numeric PR directory. Persisted Git credentials exist only in this isolated publish
checkout; no PR source or dependency lifecycle script runs there.

A final always-evaluated reporting job completes the `Preview deployment` check on the PR head and
updates one marker-based PR comment. Success publishes only the clean HTTPS path, PR head/build SHA,
and retention behavior; failure links the run. GitHub's Check API makes a privileged `workflow_run`
failure visible on the originating PR rather than only on the default branch.

Closing a PR removes its directory. A daily scheduled/dispatchable cleanup also removes directories for
closed PRs and previews whose `expiresAtUtc` has passed (30 days after the latest preparation). Cleanup
is idempotent and fails visibly on API, Git, or Pages errors. Prepared workflow artifacts expire after
one day; that does not replace hosted-preview cleanup. Rollback disables the preview workflow/Pages
source and removes only preview directories without changing `main`, production, or the T002 CI gate.

### T004 production provider and release boundary

ADR-004 selects Cloudflare Pages Direct Upload with a `main` production branch and no automatic Git
builds. `ci.yml` gains an identical `push` trigger for `main`; every successful main run therefore has the
same site, SDD, aggregate, browser, and artifact evidence as a pull request. `deploy.yml` reacts to the
completed workflow or accepts an explicit source run ID. Its resolver requires a successful `push` run,
current `main` head, three individually successful required jobs, and one same-run digest-labelled
artifact. It never treats `GITHUB_SHA` from the follow-on's default-branch ref as the source revision.

Read-only preparation downloads the selected artifact with digest verification, rejects symlinks/unsafe
paths, validates the static site, computes a deterministic tree hash, and uploads a one-day handoff.
Only the publish/rollback jobs reference the `production` environment, which has reviewer and `main`-only
branch protection. The publish job repeats static validation, rechecks `main` after approval, adds
`release.json` with source/build SHA, artifact ID/SHA-256/tree SHA-256, CI build time, and deployment time,
and uploads through locked Wrangler. It does not rebuild or adapt the static site.

The provider mutation concurrency group is `site-production` with cancellation disabled. Before upload,
the current canonical production ID is recorded as the rollback target. After upload, provider stage,
commit metadata, canonical deployment, public metadata, and desktop/320-pixel browser checks must all
agree. The job writes the exact rollback target and public URL to its Step Summary without provider
secrets.

Rollback dispatch requires that recorded target ID. The protected job reads the project and all production
deployments. An already-canonical requested target is a verification-only no-op. For any other target it
requires the target to be the immediate earlier successful deployment relative to the current canonical
release, validates its immutable public metadata, invokes the rollback API, and repeats canonical,
public provenance, and browser checks. The no-op path skips predecessor selection and mutation but retains
metadata/browser verification, making retries idempotent. Missing predecessors, ambiguous timestamps,
ineligible targets, and provider/API failures stop visibly without rebuilding or selecting a fallback
release.

The workflow uses trusted default-branch automation only and never executes artifact contents. No provider
credential is available during resolution/preparation. Before the new workflow reaches `main`, automatic
activation and direct dispatch are not claimed; a disposable registered-path harness may exercise refusal
without a production environment or secrets. Live release and rollback require separate explicit
authorization and actual Cloudflare configuration.

## Contracts and Data

- `architecture.schema.json` uses JSON Schema draft 2020-12 and fails unknown schema versions.
- `site-content.schema.json` defines route content metadata and publication provenance.
- `sintera-sdd-extension.yaml` defines installation, integrity, trust, compatibility, and rollback
  for the shared package; its current `external` state must match an empty installed registry.
- `static-deployment.yaml` defines the static artifact and release safety boundary.
- `production-release.schema.json` defines the closed public `release.json` provenance contract: exact
  source/build revisions, artifact and tree digests, build/deployment timestamps, and no additional fields.
- `architecture.schema.json` additively accepts FR-012 for T002; ADR-002 records why this is
  backward-compatible, requires no migration, and does not weaken unknown-requirement rejection.
- ADR-004 records the additive T004 production contract and provider metadata fields. Existing preview
  artifacts and routes require no migration; the new release metadata is generated at publication time.

No migration is needed for T000 because there is no deployed data or existing public contract.
T001 likewise introduces no runtime data migration and does not change the JSON Schema contracts;
the social PNG uses the existing canonical `public/brand/png/` pattern. Later contract changes
require an ADR and repeated affected tests.

## Implementation Order

1. **T000 (completed)**: pin and initialize Spec Kit; establish constitution and overrides;
   author complete artifacts, contracts, ADR, and content inventory; add and test validation;
   document clean bootstrap; record executed evidence.
2. **T001 (completed)**: scaffold Astro and TypeScript, base layout, content collections,
   brand/favicon/OG/font support, and produce `dist/`.
3. **T002 (completed)**: add locked pull-request CI for formatting, lint, types, unit/static-output
   and browser-shell tests, build, links, assets, SDD, summaries, and artifact upload. The site and SDD
   jobs feed one fail-closed `Required PR checks` context required on `main`.
4. **T003 (completed)**: add artifact-bound isolated PR previews, URL/check reporting, retention,
   cleanup, and live security/availability evidence without implementing production delivery.
5. **T004 (this change)**: add protected green-main production deployment, public provenance, and an
   idempotent tested rollback path. Local and PR checks may complete before separately authorized live
   deployment evidence; neither is represented as the other.
6. **T010/T020**: publish core pages and documentation with ownership and source provenance.
7. **T030**: complete domain, SEO, accessibility, mobile, and privacy-gated analytics work.

Although original numeric IDs do not express chronological order exactly, dependencies in
`tasks.md` remain authoritative: T004 precedes T030, and T010/T020 require T001.

## Test and Evidence Strategy

- **T000 positive validation**: run `./scripts/validate-sdd.sh` at repository root and from an
  exported Git archive; expect zero exit and an inventory summary.
- **T000 negative validation**: unit tests remove a required spec and PNG, invalidate manifest
  structure, corrupt asset formats, and falsely register the external extension; expect errors.
- **Template integration**: resolve all four overridden templates and compare resolved content to
  their project-local sources; verify `.specify/init-options.json` and `integration.json`.
- **Review**: diff all generated and hand-authored files, inspect for placeholders/secrets, and
  map T000 checkboxes and FR/SC IDs to evidence.
- **T001 locked install**: run `npm ci`; require a clean peer resolution and zero unreviewed audit
  findings before build acceptance.
- **T001 static checks**: run Prettier, ESLint with Astro accessibility rules, `astro check`, 10
  Node validator tests, `astro build`, and static-output route/fragment/asset validation.
- **T001 shell checks**: run eight Playwright checks across desktop and 320-pixel projects; inspect
  screenshots and calculate shell text/focus contrast. Do not inherit full-route SC-004 from them.
- **T001 asset/schema checks**: regenerate five assets and compare hashes; reject published content
  without a 40-character source revision; validate all 19 required brand assets and 9 SDD tests.
- **T002 workflow tests before implementation**: observe a missing-workflow test failure; then parse
  YAML with actionlint and PyYAML, verify full Action commit pins and least privilege, and execute all
  16 site/SDD aggregate-result combinations. Existing Node and Python suites intentionally reject
  broken routes, assets, fragments, artifacts, manifests, and extension state in CI.
- **T002 real pull request**: require successful site, browser, SDD, aggregate, and artifact steps for
  the PR head; inspect the artifact name/URL and run summary, and read back the active `main` ruleset.
  If the implementation run does not itself observe a failure, use a separate, clearly marked
  negative-fixture PR to prove the failed job, failed aggregate, and merge block; close it unmerged.
  No preview or production deployment is executed.
- **T003 local fixtures**: require a test-first missing-workflow failure; parse and actionlint
  `preview.yml`; verify immutable Actions, job-level permissions, no `pull_request_target`/provider
  secrets, same-run artifact selection, safe base rewriting, symlink rejection, deterministic metadata,
  all dependency-result report combinations, and idempotent close/expiry cleanup.
- **T003 live preview**: use the T003 PR's green CI run for an explicitly identified registered-path
  dispatch harness containing the exact preview workflow;
  verify the PR check, comment and Step Summary, poll the exact HTTPS URL and metadata, exercise all
  assets/fragments in Chromium at desktop and 320 pixels, inspect requests for unexpected third parties,
  and compare the deployed provenance with the artifact API. Re-run dispatch after a no-change candidate
  to prove idempotence, then test cleanup through the same workflow and restore one final PR preview.
- **T003 isolation inspection**: record job permissions, absence of repository/provider secrets and a
  production environment, protected `main` ruleset readback, and `git push --dry-run` rejection for
  `main` from the preview publisher if GitHub reports it accurately. Never execute a production deploy.
- **T004 local and workflow fixtures**: observe missing-workflow/helper failures before implementation;
  exercise failed/cancelled/non-main/stale runs, missing required jobs, missing/duplicate/expired/wrong
  artifacts, unsafe files, forged/reused metadata, provider stages/commit mismatches, pagination, previous
  deployment selection, ambiguous timestamps, absent predecessors, rollback target mismatches, and
  idempotent already-canonical rollback. Parse/actionlint both workflows and verify every Action pin,
  least-privilege job, environment boundary, and exact same-run download.
- **T004 environment inspection**: read back required-reviewer and `main`-only production branch policy;
  list secret/variable names without exposing values; confirm preview/CI have no production values. A
  configured environment without a provider token is not evidence of a successful deployment.
- **T004 hosted refusal and pull request**: require all ordinary PR checks on the implementation head. If
  a registered-path harness is used, demonstrate wrong-event/non-main refusal before the environment and
  clearly disclose the harness. Never substitute it for automatic `workflow_run` activation or live
  deployment.
- **T004 authorized live release and rollback**: after maintainer setup and separate authorization,
  require two green current-main deployments with matching public source/artifact/tree/timestamp metadata
  and browser checks. Roll back to the recorded previous canonical ID, verify its original metadata and
  public browser behavior, then repeat the same target to prove no-op idempotence. Record provider and
  workflow run links; unavailable credentials or authorization leave these checks not-run.
- **Later tasks**: execute CI/preview/deploy/rollback gates only when their components exist.
  Record pending checks as not run.

`evidence.md` records exact commands and observed results for the candidate revision. External
CI results are added with links after the pull request is created.

## Rollout, Rollback, and Risks

T000 delivered documentation and local tooling only. T001 adds reproducible static source and local
quality gates but no deployment. T002 adds CI configuration and documentation only; it does not deploy
or modify runtime content. The branch starts from the merged T001 integration commit `c3a21c4`, because
PR #12 targeted `chore/t000-spec-driven-workflow`; the T002 pull request targets `main` so the default
branch receives the required T001 base and this CI change together.

After the first workflow run creates `Required PR checks`, activate that context in the existing `main`
ruleset with strict up-to-date checking while preserving existing deletion, non-fast-forward, and bypass
rules. Rollback requires a reviewed revert of the workflow/documentation together with removal or
replacement of that required context; removing only one side either leaves an unsatisfiable merge gate
or silently weakens FR-012. Static artifacts expire after seven days and are never deployment evidence
by themselves. Generated `dist/` remains ignored and uncommitted. The shared extension remains disabled.

T003 enables only the preview Pages source and workflows. Automatic post-CI deployment becomes active
when the reviewed workflow reaches `main`; before then, a disposable registered-path harness exercises
the exact same jobs without claiming automatic activation or direct registration of the new filename. Preview rollback can remove the PR directory, disable the Pages
source, or revert `preview.yml` without changing the required CI check or any production target. T004
must not reinterpret the preview site as production.

T004 adds the `main` CI trigger and independent production configuration without changing the required
check name or preview branch. Source rollback reverts `deploy.yml`, production helpers/docs/contracts,
the new Action/Wrangler pins, and the `main` trigger together while preserving the reviewed PR gate. An
operational production rollback instead uses the provider's previous successful immutable deployment;
it never rewrites `main` or removes newer provider history. Disabling the production workflow stops new
releases but does not revert content already live. Removing the Cloudflare project or token is an
external destructive operation and is not part of routine rollback.

Before live use, a maintainer creates the Cloudflare project with production branch `main`, stores the
scoped token/account ID and non-secret project/URL values only in `production`, and separately authorizes
the release drill. The first deployment has no rollback predecessor and must be recorded as such; the
second establishes the tested rollback path. Missing setup or authorization blocks live acceptance, not
local implementation tests.

| Risk | Mitigation |
|---|---|
| `uv` downloads validator packages on an uncached machine | Versions are exact; dependency setup failure is explicit and blocks acceptance |
| Generated brand assets drift from their sources | Pinned generator and font dependencies, deterministic hash comparison, required inventory, and visual smoke checks |
| Upstream documents are proposed rather than shipped | Route status remains planned and source/provenance rules prohibit overclaiming |
| Production provider lacks configured credentials or live authorization | ADR-004 selects Cloudflare independently; protected-environment setup and live checks remain explicit blockers rather than assumed passes |
| Preview workflow token is used outside its intended branch | Write credentials exist only in publish/cleanup jobs; PR code is never executed there; `main` ruleset readback and dry-run inspection test the barrier |
| An old or foreign artifact is deployed | Resolve exactly one same-run revision-labelled artifact, use digest-error download, and recheck PR head immediately before publish |
| Root-relative assets escape the PR subdirectory | Rewrite and unit-test HTML/CSS references, validate before transformation, and smoke-test the real HTTPS preview |
| Closed or abandoned previews accumulate | Close-triggered idempotent cleanup plus daily closed/30-day expiry sweep, with manual retry and visible failure |
| `workflow_run` is inactive before merge | Use a real registered-path dispatch harness for pre-merge evidence, identify it in evidence, and do not claim automatic activation or direct dispatch of the unregistered filename |
| Shared extension may introduce executable hooks | It remains external/uninstalled until source, version, integrity, compatibility, and trust review |
| Required context and workflow drift apart | Regression tests fix the aggregate name and dependencies; live ruleset readback is mandatory evidence |
| Artifact is mistaken for a deployed or differently tested revision | Upload only after all site steps succeed, name it with `github.sha`, record PR head/build revision, and bind preview deployment to that exact run/artifact |
| Hosted browser dependencies differ from the local minimal host | Install the locked Playwright Chromium with standard Ubuntu dependencies in CI; retain local and remote evidence separately |
| A stale green run publishes after `main` advances | Require current-head equality during resolve and immediately after environment approval; serialize provider mutations and fail later stale runs |
| CI artifacts expire before rollback | Roll back Cloudflare's retained successful immutable deployment, not the seven-day GitHub artifact; public metadata preserves provenance |
| Rollback retry restores an additional older version | Require the recorded previous target and treat an already-canonical target as a no-op with verification |
| Provider list ordering or equal timestamps selects the wrong predecessor | Fetch every page, sort successful production deployments by creation time, and reject ambiguous predecessor timestamps |
| Provider upload succeeds but verification times out | Fail visibly, retain the recorded target, and rerun the same operation; never claim success until canonical/public metadata agrees |
| Deployment secrets leak into logs or public metadata | Expose them only to specific protected provider steps, use a closed metadata schema, and test sensitive-field/query absence |

## Complexity Tracking

None.
