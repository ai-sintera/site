# Sintera Site MVP Tasks

**Feature:** `001-site`
**Source of process:** Sintera Spec-Driven workflow and this repository's Spec Kit 1.5.1 setup
**Status:** T000-T003 complete; T004 implementation under review; remaining tasks and live T004.10 proposed
**Requirements:** [`spec.md`](spec.md) | **Design:** [`plan.md`](plan.md)

Task IDs T000-T030 are stable roadmap identifiers, not sequential Spec Kit task numbers.
Each task lists requirement traceability, inputs, paths, dependencies, owner role, and acceptance
verification. Only checked items have been executed.

## Phase 1: SDD Setup — User Story 1 (P1)

### T000 — Initialize the site repository with the Sintera Spec-Driven workflow

- [x] Install the pinned `specify-cli==1.5.1` development tool with `uv`.
- [x] Record the selected Spec Kit version and Claude integration in `docs/bootstrap.md` and
  generated `.specify/init-options.json` / `.specify/integration.json`.
- [x] Run `specify init . --integration claude --script sh` equivalent and add generated
  `.specify/` project artifacts and `.claude/skills/`.
- [x] Apply the `/speckit-constitution` workflow and create `.specify/memory/constitution.md`
  for site content, accessibility, privacy, release, and asset rules.
- [x] Add `.specify/templates/overrides/` for site content, accessibility, asset, and deployment
  requirements.
- [x] Define the shared `sintera-sdd` preset/extension boundary in `.specify/extensions.yml`
  and `contracts/sintera-sdd-extension.yaml`; keep it external until source/version review.
- [x] Create the complete feature directory under `specs/001-site/`.
- [x] Add `spec.md`, `research.md`, `data-model.md`, `architecture.yaml`, `plan.md`, `tasks.md`,
  `evidence.md`, `contracts/`, `checklists/`, and `decisions/`; add `quickstart.md`.
- [x] Define the site information architecture and content ownership in `data-model.md` and
  `architecture.yaml`.
- [x] Declare `src/`, `public/brand/`, `deploy/`, and `dist/` in `architecture.yaml`.
- [x] Add `./scripts/validate-sdd.sh`; fail on missing required SDD artifacts or brand assets,
  schema-invalid architecture, malformed assets, inventory drift, or false extension installation.

- **FR/SC:** FR-001, FR-002, FR-003, FR-004, FR-005 / SC-001, SC-002, SC-003
- **Inputs:** Original roadmap tasks, Sintera SDD, tracked brand guide and assets
- **Paths:** `.specify/`, `.claude/skills/`, `docs/bootstrap.md`, `scripts/`, `tests/`,
  `specs/001-site/`, `.gitignore`, `README.md`
- **Depends on:** None
- **Owner:** Site maintainer; verifier records evidence
- **Verification:** `./scripts/validate-sdd.sh`; 9-test `unittest` suite; resolution of all four
  template overrides; clean Git archive validation; T000 artifact review
- **Acceptance:** A clean checkout contains the required SDD artifacts, constitution, overrides,
  and external extension boundary. The architecture manifest validates and site scope is
  reviewable before implementation. **Result:** Passed locally; see `evidence.md` for commands
  and candidate SHA. External PR CI is tracked separately below.

## Phase 2: Site Foundation — User Story 2 (P2)

### T001 — Scaffold the Astro site

- [x] Add Astro and TypeScript configuration with exact dependency lockfile.
- [x] Add base layout, semantic navigation, skip link, responsive shell, and content collections
  implementing `contracts/site-content.schema.json`.
- [x] Use canonical Sintera assets from `public/brand/`; update the required inventory for additions.
- [x] Add favicon, Open Graph defaults, and reviewed font loading without unapproved tracking.
- [x] Add build, internal-link, and asset smoke checks for the static output.

- **FR/SC:** FR-005, FR-006, FR-007, FR-008 / SC-004, SC-007
- **Inputs:** T000 manifest, content contract, brand guide
- **Paths:** `package.json`, lockfile, `astro.config.*`, `tsconfig.json`, `src/`, `public/`,
  `scripts/`, `tests/`
- **Depends on:** T000
- **Owner:** Site implementer; accessibility review by site maintainer
- **Verification:** Clean locked `npm ci`; formatting, ESLint, and `astro check`; `npm run build`;
  Node unit and static-output link/fragment/asset checks; Playwright keyboard, external-request,
  reduced-motion, desktop, and 320-pixel shell smoke review
- **Acceptance:** `npm run build` produces a static `dist/` with no broken internal links or assets.
  The shell has no third-party font/script/analytics request. No production route accessibility
  claim is made until T010/T020/T030 route checks finish. **Result:** Passed locally through clean
  `npm ci`, build, static-output, SDD, dependency, and desktop/320-pixel browser checks; see
  `evidence.md`. External [PR #12](https://github.com/ai-sintera/site/pull/12) CI is tracked
  separately and remains a T002 implementation gate.

### T002 — Add pull request CI

- [x] Create `.github/workflows/ci.yml` with least-privilege permissions and immutable Action pins.
- [x] Install Node 24.24.0, npm 11.21.3, and dependencies from `package-lock.json` with `npm ci`.
- [x] Run formatting, lint, TypeScript, Node/static-output negative fixtures, production build,
      internal links, required assets, and Playwright desktop/320-pixel shell checks.
- [x] Run `./scripts/validate-sdd.sh` and all Python validator/workflow tests with pinned uv/Python.
- [x] Publish per-job failure summaries and upload `dist/` only after success as
      `site-dist-<tested-build-SHA>` with a seven-day retention and artifact URL.
- [x] Exercise all 16 aggregate dependency-result combinations and require `Required PR checks` in
      the active `main` ruleset with strict up-to-date checking.
- [x] Record the actual PR run, artifact provenance, merge-rule readback, and unexecuted deployment
      gates in `evidence.md`.

- **FR/SC:** FR-004, FR-006, FR-008, FR-012 / SC-001, SC-002, SC-004, SC-008
- **Inputs:** T001 locked build and validation commands; issue #5 acceptance criteria
- **Paths:** `.github/workflows/ci.yml`, `tests/test_ci_workflow.py`, `docs/ci.md`, `README.md`,
  `package.json` (workflow formatting coverage), repository branch protection, and T002 updates under
  `specs/001-site/`
- **Depends on:** T001
- **Owner:** Release maintainer
- **Verification:** Missing-workflow test-first failure; actionlint and static workflow tests; all
  aggregate-result combinations; complete local and clean-export gates; a real PR with all three
  checks (site, SDD, aggregate) successful plus a verified artifact; and an isolated intentionally
  broken-fixture test PR proving the failed job, failed aggregate, and merge block before being closed
  unmerged. Finish with artifact/ruleset API inspection.
- **Acceptance:** A pull request cannot merge when lint, types, build, links, required assets,
  browser-shell checks, or SDD validation fail. The final PR head has green required checks and a
  downloadable artifact tied to its tested build SHA. Branch-protection evidence is linked in
  `evidence.md`. No preview or production deployment is part of T002. **Result:** Passed locally and in
  [PR #13](https://github.com/ai-sintera/site/pull/13); negative draft
  [PR #14](https://github.com/ai-sintera/site/pull/14) proved the merge block and was closed unmerged.

## Phase 3: Safe Delivery — User Story 4 (P4)

### T003 — Add preview deployment

- [x] Create `.github/workflows/preview.yml` and record the preview-only GitHub Pages `gh-pages`
      provider and trust boundary in ADR-003.
- [x] Resolve exactly one successful same-run T002 `site-dist-<build SHA>` artifact; reject failed CI,
      missing/expired/duplicate artifacts, ambiguous PRs, stale heads, and unsafe artifact files.
- [x] Prepare isolated `/site/previews/pr-<N>/` output with tested HTML/CSS URL adaptation and public
      revision/artifact/expiry metadata; deploy it to temporary HTTPS hosting after required checks.
- [x] Add the clean preview URL to a marker-based PR comment, `Preview deployment` PR check, and Step
      Summary; make every preparation, publication, verification, and reporting failure visible.
- [x] Keep provider secrets and production credentials absent; confine content write to `gh-pages`
      publish/cleanup jobs, preserve the `main` ruleset, and deny any production publishing path.
- [x] Document and implement idempotent close cleanup, daily closed/30-day expiry cleanup, manual retry,
      one-day handoff artifact retention, failure behavior, and preview-only rollback.
- [x] Add Node and Python negative fixtures plus actionlint coverage and record local, clean-export,
      real-provider, PR-reporting, browser, isolation, and cleanup observations in `evidence.md`.

- **FR/SC:** FR-007, FR-009 / SC-005
- **Inputs:** T002 artifact, static deployment contract, issue #6 acceptance criteria, ADR-003
- **Paths:** `.github/workflows/preview.yml`, `deploy/`, `tests/test_preview_workflow.py`,
  `tests/preview-deployment.test.mjs`, `docs/previews.md`, ADR-003, and T003 updates under
  `specs/001-site/`
- **Depends on:** T002
- **Owner:** Release maintainer; security review required
- **Verification:** Test-first missing-workflow failure; complete local gates and clean export; manual
  dispatch against the real green T003 PR CI run; working HTTPS URL and exact metadata; PR check,
  comment, and summary; desktop/320-pixel browser requests and navigation; token/job/environment/ruleset
  inspection; idempotent redeploy and close/expiry cleanup. Production access is inspected only through
  non-destructive permission/ruleset checks, never a production deployment.
- **Acceptance:** Every test PR has a working preview and preview builds cannot publish production.
  Failures are visible as PR checks and cleanup is demonstrated. Unavailable CI/preview evidence leaves
  this task incomplete. Pre-merge manual dispatch is not misreported as an automatically triggered
  `workflow_run`; default-branch activation is documented as a post-merge platform requirement.
  **Result:** Implementation PR [#15](https://github.com/ai-sintera/site/pull/15) passed its initial
  three required checks; hosted runs [52169802706](https://github.com/ai-sintera/site/actions/runs/52169802706)
  and [52170137572](https://github.com/ai-sintera/site/actions/runs/52170137572) verified deployment,
  PR reporting, HTTPS metadata, and cleanup. The live desktop/320-pixel suite passed 8/8. The temporary
  registered-path harness and final evidence-commit checks are detailed in `evidence.md`.

### T004 — Add production deployment

- [x] T004.1 [US4] Add test-first missing-workflow/helper failures and negative production fixtures in
      `tests/test_deploy_workflow.py`, `tests/production-deployment.test.mjs`, and
      `tests/test_ci_workflow.py`; cover failed/cancelled/non-main/stale runs, missing required jobs,
      missing/duplicate/expired/wrong artifacts, unsafe files, provenance mismatches, and all rollback
      refusal/idempotence cases before implementation.
- [x] T004.2 [US4] Extend `.github/workflows/ci.yml` and `docs/ci.md` so the complete locked site, SDD,
      aggregate, browser, summary, and same-SHA artifact workflow also runs for pushes to `main`, with
      push-safe revision summaries and no deployment credential.
- [x] T004.3 [US4] Implement current-main/same-run resolution in `deploy/resolve-production.mjs` and
      `deploy/production-lib.mjs`, citing `data-model.md` fields `Release.target` and `Release.checks`;
      require successful source-run, site, SDD, and aggregate results plus exactly one digest-labelled
      artifact before any production environment access.
- [x] T004.4 [US4] Implement byte-for-byte artifact preparation, safe-file/tree validation, and post-approval
      `release.json` finalization in `deploy/prepare-production.mjs` and
      `deploy/finalize-production.mjs`, enforcing `data-model.md` fields `Release.revision`,
      `Release.artifactHash`, `Release.metadata`, `Public Release Metadata.schemaVersion`,
      `Public Release Metadata.sourceRevision`, `Public Release Metadata.buildRevision`,
      `Public Release Metadata.artifactId`, `Public Release Metadata.artifactSha256`,
      `Public Release Metadata.artifactTreeSha256`, `Public Release Metadata.builtAtUtc`, and
      `Public Release Metadata.deployedAtUtc` through
      `specs/001-site/contracts/production-release.schema.json`.
- [x] T004.5 [US4] Create `.github/workflows/deploy.yml` and protected provider helpers in `deploy/` with
      commit-pinned Cloudflare wrangler-action, locked Wrangler in `package.json`/`package-lock.json`,
      environment-only credentials, post-approval main recheck, serialized publication, provider/canonical
      verification, exact public HTTPS metadata checks, and desktop/320-pixel smoke checks.
- [x] T004.6 [US4] Implement `deploy/rollback-production.mjs` and
      `deploy/verify-public-release.mjs`, citing `data-model.md` field `Release.previous`: first accept
      an already-canonical requested target as a verification-only no-op; for every other target require
      the recorded immediate previous successful production deployment, reject missing/ambiguous/ineligible
      targets, validate immutable metadata before mutation, and verify canonical/public state afterward.
- [x] T004.7 [US4] Configure and read back the `production` environment's required reviewer and main-only
      deployment branch policy; document scoped Cloudflare setup and credential names without values in
      `docs/release.md` and `specs/001-site/decisions/ADR-004.md`. Do not create or use a live credential
      without maintainer setup and separate deployment authorization.
- [x] T004.8 [US4] Complete T004 traceability in `README.md`, `specs/001-site/spec.md`, `plan.md`,
      `research.md`, `data-model.md`, `architecture.yaml`, `quickstart.md`, `contracts/`, and checklists,
      preserving the T003 preview-only `gh-pages` prohibition and distinguishing local fixtures from live
      evidence.
- [x] T004.9 [US4] Run formatting, lint, types, all Node/Python tests, build/static checks, browser checks,
      SDD validation, actionlint, dependency audit, and clean-export verification; publish one stacked PR,
      require its final head's full CI, and record `data-model.md` fields `EvidenceRecord.revision`,
      `EvidenceRecord.command`, `EvidenceRecord.result`, `EvidenceRecord.output`, and
      `EvidenceRecord.requirements` with exact observed results and run/artifact links in
      `specs/001-site/evidence.md`.
- [ ] T004.10 [US4] After separate explicit authorization and real provider setup, execute two green
      current-main releases, compare public source/artifact/tree/timestamp metadata, roll back to the
      recorded predecessor, repeat the same rollback to prove idempotence, and run public browser checks;
      record automatic default-branch activation. Until then leave this live gate unchecked and **not-run**.

- **FR/SC:** FR-007, FR-010 / SC-006
- **Inputs:** T003 preview boundary, static deployment contract, provider ADR
- **Paths:** `.github/workflows/deploy.yml`, `deploy/`, `docs/release.md`,
  `specs/001-site/decisions/`, `evidence.md`
- **Depends on:** T003
- **Owner:** Release maintainer; independent release verifier
- **Verification:** Failed/non-main deployment refusal, green-main deployment, metadata comparison,
  and rollback drill with public smoke checks
- **Acceptance:** Only a green `main` build deploys and the previous deployment can be restored.
  No merge or live deployment is performed by this task without its own explicit authorization.
- **Result:** T004.1–T004.9 implementation, clean-export, and initial PR #16 checks passed; the final
  evidence head's CI is tracked separately in `evidence.md`. T004.10 live deployment/rollback and automatic
  default-branch activation remain **not-run**, so live SC-006 acceptance is not claimed.

## Phase 4: Public Content — User Story 2 (P2)

### T010 — Build the public pages

- [ ] Create landing, product, architecture, evaluation, and security pages from reviewed sources.
- [ ] Mark proposed upstream capabilities as proposed; do not present them as shipped.
- [ ] Implement route-level semantic content, keyboard behavior, alt text, reduced motion, and
  responsive layouts.
- [ ] Add route, internal-link, accessibility, and viewport checks.

- **FR/SC:** FR-005, FR-006, FR-007, FR-008 / SC-004, SC-007
- **Inputs:** T001 shell, `data-model.md` route inventory, canonical upstream documents
- **Paths:** `src/pages/`, `src/content/pages/`, `src/components/`, `public/brand/`, `tests/`
- **Depends on:** T001
- **Owner:** Site implementer with product/architecture/evaluation/security content owners
- **Verification:** Build and inspect every route at desktop and 320-pixel widths; automated
  accessibility plus manual keyboard, focus, headings, contrast, and alternative-text review
- **Acceptance:** The core product story is understandable from the landing page and every core
  page works on desktop and mobile with no release-blocking accessibility defect.

## Phase 5: Documentation — User Story 3 (P3)

### T020 — Publish documentation

- [ ] Publish architecture, roadmap, and SDD documentation with source revisions.
- [ ] Add a verified local MVP quickstart and SkillOpt integration guide.
- [ ] Add contribution, security, and repository-map guides.
- [ ] Add `/docs/` navigation and link each route to its canonical source and owning role.
- [ ] Verify quickstart commands and all internal/outbound documentation links.

- **FR/SC:** FR-005, FR-006, FR-007, FR-008, FR-011 / SC-004, SC-007
- **Inputs:** T010 navigation, data model, upstream source documents and verified runtime commands
- **Paths:** `src/pages/docs/`, `src/content/docs/`, `docs/`, `tests/`, `evidence.md`
- **Depends on:** T010
- **Owner:** Site maintainer with each documentation domain owner
- **Verification:** Documentation inventory coverage, source/revision review, quickstart execution,
  link checks, and route-level accessibility/mobile checks
- **Acceptance:** All eight guides and the index are reachable, source-owned, and reproducible;
  proposed behavior remains labelled.

## Phase 6: Release Quality — Cross-Cutting

### T030 — Add release quality

- [ ] Configure the custom domain and documentation path or docs subdomain.
- [ ] Add SEO metadata, canonical URLs, and social cards from approved assets.
- [ ] Run final automated and manual accessibility and mobile-layout checks on all routes.
- [ ] Publish a privacy policy and review any third-party request.
- [ ] Add privacy-preserving analytics only after the privacy policy is published; otherwise keep
  analytics disabled and record that decision.

- **FR/SC:** FR-006, FR-007, FR-008, FR-010 / SC-004, SC-006, SC-007
- **Inputs:** T004 deployment, T020 routes, brand guide, privacy review
- **Paths:** `deploy/`, `src/`, `public/`, `docs/`, `tests/`, `evidence.md`
- **Depends on:** T004, T020
- **Owner:** Site and release maintainers; security/privacy reviewer
- **Verification:** Production domain and metadata inspection, full route accessibility/mobile
  matrix, third-party request inventory, privacy policy check, and analytics-disabled proof if
  the policy gate is not satisfied
- **Acceptance:** All SC-004 and SC-007 checks pass; analytics is either policy-gated and minimal
  or absent. Release and rollback evidence remains linked to the deployed SHA.

## Dependencies and Execution Order

- T000 blocks all work.
- T001 blocks T002 and T010; T002 blocks T003; T003 blocks T004.
- T010 blocks T020; T004 and T020 block T030.
- T010 may proceed in parallel with T002-T004 after T001 when different paths are owned.
- No unchecked task inherits a pass from T000 validation.

## MVP exit criteria

- [ ] The landing page explains the product in one screen (T010 / SC-004).
- [ ] Architecture, roadmap, SDD, and quickstart are published (T020 / SC-007).
- [ ] GitHub avatars use PNG assets from `public/brand/png/` (T001/T030 / FR-008).
- [ ] Every pull request receives a preview deployment (T003 / SC-005).
- [ ] Only a green `main` build can deploy to production (T004 / SC-006).
- [ ] Production rollback is documented and tested (T004 / SC-006).

## T000 completion gate

- [x] SC-001 positive validation and clean-checkout procedure are defined.
- [x] SC-002 negative fixtures cover artifact, asset, manifest, and extension failures.
- [x] SC-003 traceability and artifact review are available in `evidence.md`.
- [x] External PR CI applicability reviewed: [PR #11](https://github.com/ai-sintera/site/pull/11)
  reports no checks and the repository has zero Actions workflows before T002; this is explicitly
  **CI not configured**, not a successful CI result.
