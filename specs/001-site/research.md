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
| Astro / Node | Not installed in T000 | T001 cannot be accepted until locked install and build pass |
| Preview provider | Unselected | T003 remains unverified; no production permission is inferred |
| Production provider | Unselected | T004 remains unverified and must record an ADR |
| `sintera-sdd` | External, no reviewed source/version | Must remain uninstalled; bootstrap never executes its hooks |

Success is measured by SC-001 through SC-003 for T000. Later success metrics and their required
evidence remain explicitly mapped in `spec.md` and `tasks.md`.
