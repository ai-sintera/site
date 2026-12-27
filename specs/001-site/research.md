# Research: Sintera Public Site MVP

**Date**: 2026-12-27
**Scope**: T000 decisions and constraints for later site tasks

## R-001: Workflow bootstrap

- **Decision**: Pin `specify-cli==1.5.1`, Claude integration, skills mode, and `sh` scripts.
- **Source**: Installed CLI reports `specify 1.5.1`; generated `.specify/init-options.json` and
  `.specify/integration.json` record the integration. Upstream package:
  <https://pypi.org/project/specify-cli/1.5.1/> and <https://github.com/github/spec-kit>.
- **Rationale**: The installed CLI bundles matching templates and initializes without network
  access, reducing template/CLI drift. The architecture repository uses the same baseline.
- **Alternatives considered**: An unpinned `uv tool install specify-cli` is reproducible only at
  one instant; copying generated files from another repository hides integration metadata.
- **Consequence**: `docs/bootstrap.md` pins the exact installation and records upgrade rules.
  Generated `.specify/` and `.claude/skills/` sources are committed; local state is ignored.
- **License/provenance**: Spec Kit is an upstream GitHub project distributed as `specify-cli`.
  No upstream source file is copied manually; generated artifacts retain their version metadata.
  License review remains part of any future dependency-license inventory.

## R-002: Shared customization boundary

- **Decision**: Keep project-specific overrides in `.specify/templates/overrides/`; treat the
  reusable `sintera-sdd` preset and extension as one external, separately versioned dependency.
- **Source**: `sintera/docs/sdd.md` sections 1.1 and 2; Spec Kit 1.5.1 `specify extension`
  interface and its `.specify/extensions.yml` registry semantics.
- **Rationale**: The shared package is not presently available at a reviewed source/version.
  Registering it as installed would create unreproducible hooks and false bootstrap evidence.
- **Alternatives considered**: Vendoring an empty executable extension was rejected because a
  placeholder could be mistaken for a functional package. Putting site rules only in the shared
  preset was rejected because it would hide repository-specific governance.
- **Consequence**: `.specify/extensions.yml` has an empty installed list and no hooks.
  `contracts/sintera-sdd-extension.yaml` defines source, exact-version, integrity, trust,
  compatibility, installation, disable, and rollback requirements. The validator rejects an
  installed claim while the contract remains `external`.

## R-003: Validation implementation

- **Decision**: Use Python 3.11+ with exact, on-demand `PyYAML==6.0.5` and
  `jsonschema==4.26.0`, invoked through `uv run --no-project`.
- **Source**: `uv` is already required for the pinned Spec Kit CLI; JSON Schema draft 2020-12
  is supported by the selected validator. Both versions were resolved and executed locally.
- **Rationale**: A standard YAML parser and JSON Schema validator avoid a fragile custom parser.
  Exact versions avoid an unpinned build dependency before the Node project exists in T001.
- **Alternatives considered**: A handwritten YAML subset parser and a Node package scaffold were
  rejected as respectively error-prone and outside T000. A system-package dependency was
  rejected because clean machines do not share one package manager.
- **Consequence**: `scripts/validate-sdd.sh` supplies the exact versions; unit tests use the
  same entry point. Validation is local and read-only apart from `uv`'s external cache.

## R-004: Static site architecture

- **Decision**: Use Astro with static output and TypeScript in T001; keep the exact Astro and
  Node dependency versions to the lockfile selected in that task.
- **Source**: The pre-existing site task T001 explicitly selects Astro and TypeScript and
  requires `npm run build` to produce a static site. The constitution records this constraint.
- **Rationale**: Static output fits public content, minimizes runtime attack surface, and permits
  provider-neutral preview and production contracts.
- **Alternatives considered**: A dynamic application server adds state and deployment security
  not required by the specification. Selecting a hosting provider in T000 would invent a
  requirement absent from the task.
- **Consequence**: The manifest declares `src/` and `dist/`; deployment consumes only the static
  artifact. T001 must pin dependencies and T003/T004 must record provider-specific decisions.

## R-005: Brand validation baseline

- **Decision**: Validate the current tracked SVG repository marks and the seven PNG avatars
  listed in `public/brand/png/README.md`, all required PNGs being 1024 by 1024.
- **Source**: `public/brand/brand-guide.md`, `public/brand/png/README.md`, and file inspection
  of the tracked assets merged before T000.
- **Rationale**: These are the available approved assets and the MVP explicitly requires PNG
  GitHub avatars. The brand guide also names favicon, social-card, and wordmark targets that
  do not yet exist and belong to T001 rather than being fabricated during bootstrap.
- **Alternatives considered**: Requiring every aspirational asset in the guide would make the
  pre-existing baseline invalid; validating only file existence would accept corrupt images.
- **Consequence**: `.specify/validation.yml` enumerates the baseline. SVG XML parsing, PNG
  signatures, and dimensions are checked. T001 expands the list when new assets are added.

## R-006: Information architecture and content provenance

- **Decision**: Adopt five core public pages plus a documentation surface; map every route to
  an owning role and canonical source in `data-model.md` and `architecture.yaml`.
- **Source**: Original T010 and T020 acceptance items; `sintera/docs/architecture.md`,
  `sintera/docs/roadmap.md`, and `sintera/docs/sdd.md` are proposed upstream source documents.
- **Rationale**: The requested pages define the minimum coherent product story. Explicit source
  and ownership prevent unreviewed or overclaimed product content.
- **Alternatives considered**: A single long page was rejected because it obscures the required
  security and evaluation stories. Copying upstream docs without provenance was rejected.
- **Consequence**: T010 implements the public pages; T020 publishes documentation with source
  labels. No visitor-facing accuracy or accessibility outcome is claimed in T000.

## External Dependencies and Failure Modes

| Dependency | Current state | Failure behavior |
|---|---|---|
| Spec Kit 1.5.1 | Installed with `uv`; exact version recorded | Bootstrap stops on unavailable package or version mismatch |
| PyYAML 6.0.5 | Exact version executed through `uv` | Validator exits nonzero if parsing or dependency setup fails |
| jsonschema 4.26.0 | Exact version executed through `uv` | Invalid manifest fails with schema path |
| Astro / Node | Exact T001 versions pinned in `package-lock.json` | A failed locked install, build, or shell gate blocks acceptance |
| Preview provider | Unselected | T003 remains unverified; no production permission is inferred |
| Production provider | Cloudflare Pages selected by ADR-004; account/project and protected credentials not configured | T004 local gates can run; live deployment and rollback remain blocked until separately authorized |
| `sintera-sdd` | External, no reviewed source/version | Must remain uninstalled; bootstrap never executes its hooks |

Success is measured by SC-001 through SC-003 for T000. Later success metrics and their required
evidence remain explicitly mapped in `spec.md` and `tasks.md`.

## R-007: T001 locked runtime and validation stack

- **Decision**: Pin Astro 7.5.3, TypeScript 6.0.3, `@astrojs/check` 0.9.12, npm 11.21.3, and
  Node 24.24.0. Keep the declared Node floor at Astro's required 22.23.4 while documenting the
  exact runtime used for validation in `.nvmrc`.
- **Source**: npm registry engine and peer-dependency metadata resolved on 2026-12-27; the
  installed lockfile is the authoritative transitive dependency record.
- **Rationale**: Astro 7 provides the current static-content toolchain. The latest TypeScript 7
  line is outside `@astrojs/check` 0.9.12's declared TypeScript 5/6 peer range, so TypeScript
  6.0.3 is the newest compatible resolved release.
- **Consequence**: `npm ci` is the only supported clean install path. Runtime upgrades require
  lockfile review and repeated build, static-output, and browser checks.
- **Dependency security review**: The initial Cheerio selection pulled vulnerable HTML parser
  transitive dependencies and was replaced by Node HTML Parser 9.0.23. Astro's SVGO 4.1.0 receives
  reviewed `css-select==7.0.0` and `css-what==8.1.0` overrides through `package.json`; an explicit
  SVG optimization smoke test passed and `npm audit` reported zero vulnerabilities.

## R-008: Local typography and canonical T001 assets

- **Decision**: Self-host Space Grotesk, Inter, and IBM Plex Mono through exact Fontsource 6.0.1
  packages. Add SVG-source favicon, light/dark outlined wordmarks, and a 1024-square social card
  with its derived PNG under the canonical `public/brand/png/` export directory.
- **Source**: `public/brand/brand-guide.md` typography, color, favicon, and social-card rules.
- **Rationale**: Package-managed local fonts avoid third-party requests and make
  `font-display: swap` reviewable. Outlined wordmarks preserve the specified Space Grotesk shapes
  without relying on viewer-installed fonts. The square social PNG follows the repository's
  existing required-PNG dimension validator; final production social metadata remains a T030 gate.
- **Alternatives considered**: Remote font stylesheets were rejected by the privacy baseline.
  Viewer-dependent SVG text was rejected for portable wordmarks. A hosting origin was not invented
  for absolute canonical/OG URLs before domain selection.
- **Consequence**: Font CSS and WOFF2 files are bundled locally. The brand guide records ownership,
  intended use, empty/meaningful alternative text, generation provenance, and required inventory.

## R-009: T001 static-output and shell verification

- **Decision**: Validate generated HTML, internal routes/fragments, referenced assets, and local CSS
  URLs with a Node HTML Parser-based Node script. Exercise keyboard focus, skip navigation,
  external-request absence, reduced motion, and desktop/320-pixel reflow with Playwright against
  `astro preview`.
- **Rationale**: Static-output checks catch orphaned or missing files independently of browser
  error tolerance; browser checks verify the actual responsive and keyboard shell.
- **Consequence**: These checks support only the T001 shell. They do not claim T010/T020 route
  accessibility or T030 final contrast, SEO, domain, and production approval.

## R-010: T002 deterministic pull request automation

- **Decision**: Run separate site and SDD jobs on GitHub-hosted Ubuntu 24.04 with top-level
  `contents: read`, disabled persisted checkout credentials, and no deployment secrets. Require both
  jobs through an always-evaluated `Required PR checks` aggregate that accepts only exact `success`
  results. Upload `dist/` only after every site gate succeeds, naming it with the tested `github.sha`.
- **Rationale**: Independent jobs keep Node and Python setup failures attributable, while the aggregate
  prevents a failed, cancelled, or skipped dependency from becoming mergeable. Same-run artifact upload
  avoids stale output and gives T003 a provider-neutral input without granting deployment privileges.
- **Pinned sources**:
  - `actions/checkout` 7.0.1, commit `3d3c42e5aac5ba805825da76410c181273ba90b1`, MIT;
  - `actions/setup-node` 7.2.0, commit `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`, MIT;
  - `actions/upload-artifact` 7.0.2, commit `cf430e030ddbb5b0abf93d22962f4752f3646cd9`, MIT;
  - `astral-sh/setup-uv` 10.4.2, commit `36300bab3f61b84e19f32b6bd26b7897f3c7e951`, MIT.
- **Runtime integrity**: setup-node reads exact Node 24.24.0 from `.nvmrc`; npm 11.21.3 is installed
  explicitly and its reported version is asserted. `npm ci` uses `package-lock.json`. setup-uv installs
  uv 0.13.15 and Python 3.11.14 with required checksum verification; the official Linux x86_64 uv
  archive SHA-256 is `0bfe1e1319fcf977189b2cae1e39de6525f9412714a580b5c6d209d03e7dceab` because this
  Action release predates uv 0.13.15 and has no bundled checksum for it. PyYAML and jsonschema retain
  their exact existing versions. ADR-002 records the backward-compatible FR-012 schema widening and
  its no-migration rationale.
- **Consequence**: Every external Action is immutable, dependency installation fails closed, seven-day
  artifacts and summaries identify both PR head and build revision, and no preview or production claim
  is made by T002 itself. Action upgrades require reviewed commit/license updates and repeated workflow tests.

## R-011: T003 preview-only GitHub Pages and artifact handoff

- **Decision**: Back isolated PR directories with an orphan `gh-pages` GitHub Pages source and consume
  the exact T002 run artifact through a privileged `workflow_run` follow-on. Use no provider secret,
  production environment, custom domain, or production Pages deployment. ADR-003 is normative.
- **Source and provider constraint**: The official `actions/deploy-pages` `action.yml` and README describe
  its `preview` input as alpha and “not available to the public”; it is therefore not selected. GitHub
  Pages project hosting provides HTTPS paths without introducing an external hosting credential.
- **Pinned source addition**: `actions/download-artifact` 8.0.1, commit
  `3e5f45b2cfb9172054b4087a40e8e0b5a5461e7c`, MIT license verified at that exact ref. Its
  `digest-mismatch: error` default is made explicit. Existing checkout, setup-node, and upload-artifact
  pins remain those reviewed in R-010; no new npm or Python runtime dependency is introduced.
- **Security rationale**: T002's unprivileged `pull_request` workflow handles arbitrary source. The
  follow-on uses trusted workflow source, same-run artifact identity, read-only preparation, narrowly
  isolated write jobs, and a separate reporter. This supports fork previews without `pull_request_target`
  or executing fork code with a write token. The active `main` ruleset is inspected as the code-write
  barrier; `gh-pages` is contractually excluded from future production hosting.
- **URL adaptation**: Project Pages previews occupy subpaths, so preparation rewrites root-relative
  HTML/CSS references to `/site/previews/pr-<N>/` while preserving external, fragment, data, and other
  non-root references. Unit fixtures and real Chromium request checks are required; preparation is not
  represented as a general JavaScript rewriting solution.
- **Retention**: PR close triggers immediate idempotent removal. Scheduled/manual cleanup removes closed
  previews and those older than 30 days since latest preparation. One-day handoff artifact retention is
  independent of hosted preview expiry. Failures remain visible and cleanup can be retried.
- **Activation limitation**: GitHub requires a `workflow_run` file on the default branch before automatic
  triggering and does not register a new dispatch filename from a feature branch. A real pre-merge
  registered-path harness containing the exact workflow is valid hosted-provider evidence but is not
  recorded as an observed automatic trigger or direct dispatch of the new filename. This constraint
  disappears only after the reviewed workflow reaches `main`; no merge is authorized by T003 itself.

## R-012: T004 independent Cloudflare Pages production and idempotent rollback

- **Decision**: Select Cloudflare Pages Direct Upload for root-hosted static production, independently of
  the T003 `gh-pages` preview host. Extend the exact T002 CI workflow to `main` pushes and consume only a
  successful same-run artifact for the current `main` head through a protected follow-on workflow. Record
  the provider and trust boundary in ADR-004.
- **Provider evidence**: Cloudflare documents `wrangler pages deploy <directory> --project-name=<name>`
  for already-built static assets, an Account → Cloudflare Pages → Edit token, `--branch`, `--commit-hash`,
  `--commit-message`, and `--commit-dirty` metadata. Its project API exposes the top-level
  `production_branch` (available without Git-specific `source.config`) and `canonical_deployment` as the
  current production deployment; the deployment list exposes production/stage success and creation times;
  the rollback endpoint restores a previous successful production deployment. Official rollback policy
  excludes previews and deleted deployments and retains the latest 100 plus current production even when
  older than 30 days. Sources are linked in ADR-004.
- **Pinned source addition**: `cloudflare/wrangler-action` v4.1.3, commit
  `953926a2e2182532811c01a25e53647d93bf07c0`, dual MIT/Apache-2.0. Pin Wrangler 4.177.0 exactly in
  `package-lock.json`; its npm integrity is
  `sha512-VsIQ3DouDuQjOP2QoZJXFp4oSKqC0qT35qURLRTXcxlWQFx15ct70J+KyUCDxh1+oP8HeyKteG1qTH6o1fCpGA==`.
  The Action uses the existing locked installation when its exact requested version matches. Existing
  checkout, setup-node, upload-artifact, and download-artifact pins remain unchanged.
- **Credential boundary**: Only publish and rollback jobs reference `production`; its required reviewer
  and `main`-only custom deployment branch policy guard environment secrets. Account ID and API token are
  environment secrets; project name and clean HTTPS production URL are non-secret environment variables.
  The Action receives no GitHub token and therefore needs no `deployments: write` permission.
- **Artifact and timestamp design**: Preparation is read-only and creates a validated byte-for-byte
  handoff plus deterministic tree hash. Deployment metadata is added only after environment approval and
  the final `main` recheck so `deployedAtUtc` represents the actual publication attempt. Provider history,
  not an expiring CI artifact, supplies rollback input.
- **Rollback design**: Deployment summaries record the previous canonical deployment ID. Rollback requires
  that ID, validates it as the immediate earlier successful production deployment, and treats an
  already-canonical target as a verified no-op. This prevents a retry after an uncertain timeout from
  rolling back an additional version. Cloudflare list order is not assumed; creation timestamps are
  sorted locally and ambiguous ties fail closed.
- **Alternatives considered**: Reusing GitHub Pages would violate the T003 preview-only boundary and
  replace the repository's single Pages source. Netlify and Vercel remain viable but have no configured
  account and no stronger fit for the documented explicit rollback target. Rebuilding during deployment
  or rollback is prohibited because it breaks immutable provenance.
- **Verification limitation**: No Cloudflare account/project/token is present and T004 does not authorize
  merge or live production deployment. Hosted negative resolver checks and local provider fixtures are
  not live release evidence. Two authorized green-main releases, public metadata checks, and a repeated
  real rollback remain required for SC-006.
