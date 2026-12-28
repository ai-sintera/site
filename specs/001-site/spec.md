# Feature Specification: Sintera Public Site MVP

**Feature Branch**: `feat/t004-production-deployment`
**Created**: 2026-12-27
**Status**: T000-T003 implemented; T004 implemented locally with hosted/live acceptance pending; reviewed public pages and documentation deferred
**Input**: Issue #7, T004, and the site MVP scope in `specs/001-site/tasks.md`

## Problem

Sintera needs one public surface for its product story, architecture, evaluation, security,
and contributor documentation. Maintainers also need a reproducible Spec-Driven Development
baseline so content, assets, accessibility, privacy, previews, and releases are reviewable
before site implementation begins.

## Goals

- Make the site scope and information architecture reviewable from versioned artifacts.
- Reproduce the pinned Spec Kit and Claude integration from a clean checkout.
- Validate required SDD artifacts, architecture boundaries, and canonical brand assets.
- Publish an accurate, accessible static site and its core documentation in later tasks.
- Give every pull request an isolated preview and every production release an auditable
  green-build gate and rollback path in later tasks.

## Non-goals

- T000 does not scaffold Astro, create public pages, add CI, or deploy a site.
- The MVP does not include accounts, a runtime API, a documentation search service, a blog,
  advertising, or user-generated content.
- T000 does not install or claim a released `sintera-sdd` preset or extension; it defines the
  external dependency and installation contract.
- T001 provides only a branded technical shell at `/`; it does not publish the reviewed landing,
  product, architecture, evaluation, security, or documentation content owned by T010/T020.
  Production canonical origins remain deferred to T030, while local OG image defaults ship in T001.
- The MVP does not enable analytics before a privacy policy is published.
- Production hosting selection and credentials are deferred to T004. ADR-003 selects a GitHub Pages
  `gh-pages` branch exclusively for per-PR previews; its token and preview branch MUST NOT become the
  production deployment mechanism. T002 produces and validates a workflow artifact but does not deploy
  it or grant preview/production credentials.
- T004 does not authorize a merge or live production deployment. Those operations require separate
  explicit authorization; local refusal tests and a pull request must not be represented as a completed
  green-main release or live rollback drill. T030 retains custom-domain and final public-origin work.

## User Scenarios & Testing

### User Story 1 - Review and reproduce the SDD baseline (Priority: P1)

A maintainer clones the site repository, follows the bootstrap guide, reviews the complete
feature artifacts, and runs one validation command. The maintainer can identify the required
content, ownership, asset, accessibility, privacy, and deployment rules before implementation.

**Why this priority**: All subsequent site work depends on a reproducible and reviewable scope.

**Independent Test**: Run the documented validator and its negative-path unit tests in a clean
checkout; inspect the manifest, constitution, overrides, extension boundary, and site plan.

**Acceptance Scenarios**:

1. **Given** a clean checkout and documented prerequisites, **When** the maintainer runs the
   validation command, **Then** all required artifacts, schemas, and brand assets are accepted.
2. **Given** a required artifact or brand asset is removed, **When** validation runs, **Then**
   it exits nonzero and names the missing path.
3. **Given** a malformed or schema-invalid architecture manifest, **When** validation runs,
   **Then** it exits nonzero and identifies the manifest violation.
4. **Given** the shared extension has no pinned source and version, **When** its configuration
   is reviewed, **Then** it is explicitly external and absent from the installed registry.

### User Story 2 - Understand and navigate Sintera (Priority: P2)

A visitor opens the landing page, understands the product story, and follows navigation to
product, architecture, evaluation, and security pages on desktop or mobile, including by
keyboard and assistive technology.

**Why this priority**: The public product story is the site's primary visitor outcome.

**Independent Test**: Build and inspect only the static page shell and five public pages; test
all navigation, internal links, keyboard operation, contrast, and 320-pixel reflow.

**Acceptance Scenarios**:

1. **Given** a first-time visitor, **When** the landing page loads, **Then** the primary Sintera
   proposition and routes to the four core detail pages are visible without authentication.
2. **Given** a keyboard user or a 320-CSS-pixel viewport, **When** every public route is used,
   **Then** navigation and content remain operable, focused, readable, and free of page-level
   horizontal scrolling.

### User Story 3 - Use canonical project documentation (Priority: P3)

A contributor follows architecture, roadmap, SDD, quickstart, SkillOpt integration,
contribution, security, and repository-map documentation from the public site.

**Why this priority**: Documentation turns visitor understanding into informed evaluation and
contribution while keeping canonical project sources visible.

**Independent Test**: Follow every documentation route and quickstart command against the
published source revision; verify that proposed behavior is labelled and links resolve.

**Acceptance Scenarios**:

1. **Given** a published documentation route, **When** a contributor follows its source link,
   **Then** the owning role and upstream source are identifiable.
2. **Given** the local MVP quickstart, **When** its documented prerequisites are met, **Then**
   its commands and expected outcomes are reproducible at the recorded source revision.

### User Story 4 - Preview and release safely (Priority: P4)

A reviewer receives a preview for each pull request. A release maintainer deploys only a green
`main` revision and can restore the previous successful production deployment.

**Why this priority**: Safe delivery protects visitors and reviewers but depends on the site
and documentation being implemented first.

**Independent Test**: Run a test pull-request preview and a test production release with no
production credential in preview; inspect source metadata and execute the rollback procedure.

**Acceptance Scenarios**:

1. **Given** a pull request, **When** CI succeeds, **Then** a temporary preview URL is posted
   and the preview job has neither production credentials nor production publish permission.
2. **Given** a failed check or non-`main` revision, **When** production deployment is requested,
   **Then** deployment is refused.
3. **Given** a successful production deployment, **When** rollback is invoked, **Then** the
   previous successful immutable artifact is restored and its source SHA is identifiable.
4. **Given** a successful production deployment, **When** its public metadata is inspected, **Then**
   the source commit, immutable artifact digest, and deployment timestamp identify the released build
   without exposing credentials or private data.
5. **Given** a green build for an older or non-default-branch commit, **When** deployment is
   requested, **Then** publication is refused before production credentials are used.

### User Story 5 - Verify a proposed site change (Priority: P0)

A reviewer sees one required quality result for a pull request, can identify the failed gate from its
summary, and can download the static output produced from the exact tested revision when all checks
succeed.

**Why this priority**: Locked, fail-closed pull request verification is the dependency for isolated
previews and protected deployment.

**Independent Test**: Run the workflow regression suite and a real pull request; inspect every job,
the revision-labelled artifact, the failure summary, and the repository merge rule.

**Acceptance Scenarios**:

1. **Given** a pull request, **When** any required site or SDD job fails, is cancelled, or is skipped,
   **Then** the aggregate required check is unsuccessful and the merge rule does not accept the result.
2. **Given** successful checks, **When** the production build finishes, **Then** the workflow uploads
   the complete static output with the tested source revision and a retrievable artifact URL.
3. **Given** an intentionally broken static-output or SDD fixture in an isolated test pull request,
   **When** CI evaluates it, **Then** the affected job and aggregate required check fail, the merge
   rule blocks the result, and the fixture is never merged.

### Edge Cases

- A missing required file, unreadable YAML/JSON, unknown schema version, duplicate FR ID, or
  absent architecture path fails validation rather than being silently skipped.
- A required PNG with invalid signature or non-1024-square dimensions and a malformed required
  SVG fail asset validation.
- Missing `src/` or `deploy/` before their implementation tasks is valid because their manifest
  status is `planned`; removing a required SDD or existing brand path is never valid.
- Proposed upstream product behavior must be labelled and cannot be rewritten as a shipped claim.
- Unavailable preview or hosting providers leave the deployment unchecked and block its release
  acceptance; they do not turn a pending check into a pass.
- A missing, expired, duplicated, or wrong-revision CI artifact MUST fail preview preparation rather
  than select an older artifact. A superseded PR head MUST NOT overwrite the current preview.
- Preview cleanup MUST be safe to retry. Failure to deploy, verify HTTPS, publish the URL, or remove an
  expired preview MUST remain visible; a partially published preview is not recorded as successful.
- Fork pull requests use the privileged `workflow_run` boundary only after the unprivileged CI workflow
  succeeds; deployment MUST NOT check out or execute the fork's source or workflow.
- Reduced-motion preferences, no-JavaScript navigation, empty documentation collections, and
  broken internal links must not make core content unreachable.
- A failed, cancelled, missing, or skipped required CI job MUST leave `Required PR checks`
  unsuccessful. An artifact MUST NOT be uploaded from a partially successful build or reused from a
  different tested revision.
- A green build whose commit is not the current protected `main` head, a missing/duplicate artifact,
  a missing approval, or unavailable production configuration MUST refuse publication rather than
  deploy an older, ambiguous, or unreviewed release.
- Production publication and rollback MUST be idempotent or fail visibly after a provider timeout;
  an unverified provider response is not a successful deployment. Rollback MUST select the previous
  successful immutable deployment, never merely an arbitrary older CI artifact or a rebuilt revision.
- Public deployment metadata and smoke checks MUST expose only non-sensitive release provenance. If
  no previous successful production deployment exists, rollback MUST stop without deleting the current
  release.

## Requirements

### Functional Requirements

- **FR-001**: A maintainer MUST be able to reproduce Spec Kit 1.5.1 with the Claude integration
  and shell scripts from the bootstrap documentation in a clean checkout; a version mismatch
  must be visible and must not be recorded as the supported baseline.
- **FR-002**: The repository MUST contain a concrete constitution and project-local template
  overrides for content, accessibility, assets, and deployment; Spec Kit template resolution
  must select those overrides and report resolution failures.
- **FR-003**: `specs/001-site/` MUST contain the complete SDD artifact set, stable FR/SC
  identifiers, and a task graph that distinguishes completed T000 work from deferred site work.
- **FR-004**: A documented validation command MUST validate the architecture manifest against
  its versioned schema, required feature artifacts and directories, declared boundaries, and
  required brand assets; every missing or invalid input MUST produce a nonzero exit.
- **FR-005**: The feature artifacts MUST define canonical routes and content ownership for the
  landing, product, architecture, evaluation, security, and documentation surfaces.
- **FR-006**: Every implemented public route MUST provide responsive semantic navigation,
  keyboard access, visible focus, appropriate alternative text, WCAG 2.2 AA contrast, and
  readable reflow at 320 CSS pixels; an inaccessible core journey blocks release.
- **FR-007**: The site MUST NOT enable analytics or nonessential third-party data collection
  before a privacy policy is published; preview and build logs MUST exclude credentials and
  private repository data.
- **FR-008**: Public pages MUST use canonical assets under `public/brand/`; required avatars
  MUST use the PNG exports and editable brand changes MUST retain SVG source provenance.
- **FR-009**: Every pull request MUST receive a unique temporary HTTPS preview after the complete
  required CI workflow succeeds, using the immutable static artifact from that same run. The preview
  URL MUST be published to the pull request and check summary without credentials or sensitive query
  data. Preview automation MUST lack production credentials and production publishing permission;
  failures MUST appear as pull request checks. Closing a PR MUST remove its preview, and abandoned
  previews MUST expire after the documented retention period.
- **FR-010**: Production MUST deploy only a successful immutable build of the current protected `main`
  commit after all required checks for that exact commit succeed and the protected production
  environment approves the release. Production MUST publish the source commit, immutable artifact
  digest, and deployment timestamp as non-sensitive public metadata, refuse failed/stale/wrong-branch
  or ambiguous inputs before using production credentials, and retain sufficient immutable release
  history to restore and publicly verify the previous successful deployment without rebuilding it.
- **FR-011**: The site MUST publish architecture, roadmap, SDD, local quickstart, SkillOpt,
  contribution, security, and repository-map documentation with canonical source ownership.
- **FR-012**: Every pull request MUST pass locked dependency installation, formatting, lint,
  TypeScript, unit/static-output, browser-shell, production-build, required-asset, and SDD validation
  before merge. The workflow MUST publish a useful result summary and upload successful static output
  tied to the exact tested revision; any non-success required job MUST fail the aggregate merge gate.

### Content and Ownership Requirements

The content inventory is normative in `data-model.md`. Product and release maintainers own
product claims; architecture maintainers own architecture and ADR content; evaluation
maintainers own benchmarks and evaluation claims; security maintainers own security and
privacy content; site maintainers own presentation, navigation, metadata, and brand use.
Every route must link or map to its canonical source. No individual is assumed from a role.

### Accessibility Requirements

FR-006 applies to all routes introduced by T010 and T020. Each route requires automated checks
where supported and manual keyboard, focus, heading, alternative-text, contrast, reduced-motion,
and mobile review. T001 verifies the technical shell with Playwright keyboard, reduced-motion,
desktop/320-pixel checks, screenshot review, and color-pair measurements; this is not a production
route accessibility claim. T000 verifies only governance and template gates.

### Privacy and Security Requirements

No analytics is part of T000. T030 must keep analytics disabled until its policy gate passes.
T003 and T004 must use separate permissions and credentials. Deployment configuration and logs
must not contain secret values. External requests introduced by fonts, embeds, or analytics
require an inventory and privacy review. T002 uses no deployment or provider credentials and does
not persist checkout credentials; automation receives only the content read access needed to build
and validate the pull request. T004 production credentials MUST exist only in the protected
production environment, be scoped to the selected production target, and never be available to CI,
preview, artifact-resolution, or validation jobs. Environment approval and a green build are
independent requirements; possessing a credential is not deployment authorization.

T003 uses GitHub's scoped `GITHUB_TOKEN`, never a repository/provider secret. Artifact resolution and
transformation run with read-only content and Actions permissions. Only the publish/cleanup jobs may
write the dedicated `gh-pages` branch, and only reporting may write checks and PR comments. The active
`main` ruleset remains a separate production-code write barrier. No production environment or external
production credential is created. Preview content is public and must therefore contain only the
already public static artifact plus non-sensitive revision, digest, and timestamp metadata.

### Asset Requirements

The required baseline is enumerated in `.specify/validation.yml` and covers the current canonical
SVG repository marks and the 1024-square PNG avatars documented in `public/brand/png/README.md`.
Favicon, Open Graph, wordmark, and other missing target assets in the brand guide are T001 design
work, not silently treated as present by T000. Their implementation must update the baseline.

### Deployment and Recovery Requirements

T000 declares the `deploy/` and `dist/` boundaries and a provider-neutral deployment contract.
T002-T004 implement CI, previews, and production. ADR-003 records T003's preview-only GitHub Pages
branch design, artifact verification, PR-path isolation, retention, cleanup, failure reporting, and
rollback. The `gh-pages` branch and its repository token MUST NOT be adopted as production hosting or
credentials by T004. T004 must independently record its provider, protected environment, least-privilege
credentials, immutable deployment history, and tested rollback before the production acceptance
criterion can pass. Production credentials and live deployment authorization are not implied by the
implementation pull request; unavailable credentials leave live deployment and rollback checks
explicitly unexecuted rather than successful.

### Key Entities

- **Route**: Public path, purpose, content source, owning role, and publication state.
- **Content Item**: Versioned source material and its public representation.
- **Brand Asset**: Canonical path, format, source relationship, dimensions, and intended use.
- **Architecture Module**: Declared write boundary, status, purpose, owner, and requirements.
- **Release**: Immutable source revision, build evidence, target, metadata, and rollback link.
- **Evidence Record**: Executed check, observed result, revision, and known limitation.

## Evaluation Requirements

T000 requires `./scripts/validate-sdd.sh`, its unit tests, template-resolution checks, and a
clean-checkout archive test. Negative tests must cover a missing artifact, missing brand asset,
invalid manifest, and invalid extension state. Later tasks add build, lint, type, link,
accessibility, viewport, preview-isolation, deployment, and rollback evidence.

## Success Criteria

- **SC-001**: In a clean exported checkout, one documented validation command accepts 100% of
  required T000 artifacts and brand assets with exit status zero.
- **SC-002**: Four independent negative fixtures—missing SDD artifact, missing brand asset,
  schema-invalid manifest, and falsely installed external extension—each produce a nonzero
  validation result naming the violated boundary.
- **SC-003**: A reviewer can trace every T000 checkbox and FR-001 through FR-005 to a repository
  artifact and verification without relying on an undocumented local decision.
- **SC-004**: After T010 and T020, all public and documentation routes pass their defined link,
  keyboard, contrast, and 320-CSS-pixel reflow checks with no release-blocking defect.
- **SC-005**: After T003, 100% of test pull requests receive a preview and none exposes a
  production credential or production publish permission.
- **SC-006**: After T004, 100% of attempted failed, stale, or non-`main` releases are refused before
  credential use; an authorized green-`main` release exposes matching source, artifact-digest, and
  timestamp metadata; and a live rollback drill restores the preceding successful immutable deployment
  with matching source metadata and passing public smoke checks.
- **SC-007**: After T020, 100% of routes in the content inventory have a source and owning role.
- **SC-008**: A real pull request runs 100% of required site and SDD gates; all 16 simulated
  success/failure/cancelled/skipped dependency combinations produce the required aggregate outcome,
  an isolated broken-fixture PR is merge-blocked, and each successful run has one downloadable
  static-site artifact tied to its tested revision.

## Assumptions

- Git, Python 3.11 or newer, and `uv` are bootstrap prerequisites; Node and Astro dependencies
  are introduced and locked by T001.
- The initial product is a static public site with no server-side user data store.
- Existing tracked files under `public/brand/` are the approved baseline for T000.
- GitHub Pages project hosting is available for public preview content at
  `https://ai-sintera.github.io/site/previews/pr-<N>/`; no custom domain or production origin is implied.
- Production hosting remains intentionally unselected until T004; the preview-only branch and token
  cannot be reused for that release boundary.
