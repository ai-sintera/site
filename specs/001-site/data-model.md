# Data Model and Content Inventory

**Feature**: `001-site`
**Storage**: Version-controlled files only; no runtime database

## Route

| Field | Rule |
|---|---|
| `Route.path` | Required absolute public path, begins and ends with `/`, unique |
| `Route.title` | Required nonempty visitor-facing name |
| `Route.source` | Required canonical repository source or planned content source |
| `Route.owner` | Required owning role; no individual identity is inferred |
| `Route.status` | `planned` or `published`; all visitor routes are planned in T000 |
| `Route.audience` | Required audience and intended outcome |
| `Route.requirements` | One or more FR identifiers from `spec.md` |

State transition: `planned -> published` only after its content, link, accessibility, privacy,
and asset checks pass. A source or behavior change returns the route to review before release.

## Normative Information Architecture

| Route.path | Route.title | Route.source | Route.owner | Route.audience |
|---|---|---|---|---|
| `/` | Sintera | `src/content/pages/landing.md` (draft T001; publish T010) | product maintainer | First-time visitors seeking the product proposition |
| `/product/` | Product | `src/content/pages/product.md` (T010) | product maintainer | Visitors evaluating runtime capabilities |
| `/architecture/` | Architecture | `sintera/docs/architecture.md` via reviewed site content | architecture maintainer | Engineers assessing system boundaries |
| `/evaluation/` | Evaluation | `sintera` benchmark/evaluation sources via reviewed site content | evaluation maintainer | Engineers assessing evidence and optimization |
| `/security/` | Security | `sintera` security architecture via reviewed site content | security maintainer | Operators assessing execution and data boundaries |
| `/docs/` | Documentation index | `src/content/docs/index.md` (draft T001; publish T020) | site maintainer | Contributors selecting a guide |
| `/docs/architecture/` | Architecture guide | `sintera/docs/architecture.md` | architecture maintainer | Contributors needing canonical architecture |
| `/docs/roadmap/` | Roadmap | `sintera/docs/roadmap.md` | product maintainer | Contributors distinguishing proposed and shipped work |
| `/docs/sdd/` | Spec-Driven Development | `sintera/docs/sdd.md` | architecture maintainer | Contributors following feature gates |
| `/docs/quickstart/` | Local MVP quickstart | `sintera` verified quickstart source (T020) | runtime maintainer | Developers running the local MVP |
| `/docs/skillopt/` | SkillOpt integration | `sintera` SkillOpt adapter contract and guide | integration maintainer | Integrators using the versioned process boundary |
| `/docs/contributing/` | Contributing | Site and Sintera contribution policy (T020) | maintainer | Prospective contributors |
| `/docs/security/` | Security guide | Sintera security policy (T020) | security maintainer | Reporters and operators |
| `/docs/repository-map/` | Repository map | Sintera organization repository inventory | site maintainer | Contributors locating canonical repositories |

`Route.status = planned` for every row. T001 adds a technical shell at `/` and draft landing/docs
collection entries without transitioning the reviewed public routes to `published`. `Route.requirements`:
`/` and `/product/` map to FR-005/FR-006; architecture, evaluation, and security pages map to
FR-005/FR-006/FR-011; all documentation routes map to FR-006/FR-011. Every route also maps to
FR-007 and FR-008.

## Content Item

| Field | Rule |
|---|---|
| `ContentItem.id` | Stable route-relative identifier |
| `ContentItem.source` | Required canonical source path and repository |
| `ContentItem.sourceRevision` | Required immutable revision when publishing external source |
| `ContentItem.owner` | Required role from the information architecture |
| `ContentItem.status` | `draft`, `proposed`, `verified`, or `published` |
| `ContentItem.reviewers` | At least one reviewer for the owning domain before publication |

Validation: planned product behavior uses `proposed`; only verified behavior may be described
as shipped. Source revisions must be recorded for copied or synchronized upstream content.

## Brand Asset

| Field | Rule |
|---|---|
| `BrandAsset.path` | Required path below `public/brand/`, no traversal or symlink escape |
| `BrandAsset.format` | `svg` or `png` |
| `BrandAsset.source` | For PNG, canonical SVG name or documented approved export provenance |
| `BrandAsset.width`, `BrandAsset.height` | Required 1024 for avatar PNGs |
| `BrandAsset.use` | Required intended surface, such as repository avatar or page brand |
| `BrandAsset.alt` | Required usage guidance; decorative uses specify empty alternative text |

Validation: required paths come from `.specify/validation.yml`. SVG must be well-formed XML;
PNG must have a PNG signature and match its declared dimensions. A missing or malformed asset
is an error. Raster exports never replace the editable SVG source of truth.

## Architecture Module

| Field | Rule |
|---|---|
| `ArchitectureModule.path` | Repository-relative canonical directory ending in `/` |
| `ArchitectureModule.status` | `existing`, `planned`, or `generated` |
| `ArchitectureModule.purpose` | Required nonempty boundary description |
| `ArchitectureModule.owner` | Required role |
| `ArchitectureModule.mayImport` | Declared dependencies; empty unless designed otherwise |
| `ArchitectureModule.requirements` | Stable FR identifiers covered by the boundary |

Validation: `src/`, `public/brand/`, `deploy/`, and `dist/` are mandatory declarations.
Generated output has no source imports and is never version controlled.

## Release

| Field | Rule |
|---|---|
| `Release.revision` | Full immutable Git commit SHA |
| `Release.artifactHash` | Hash of the exact static artifact |
| `Release.target` | `preview` or `production` |
| `Release.checks` | Required successful checks pinned to `revision` |
| `Release.previous` | Previous successful production release; nullable only for initial release |
| `Release.metadata` | Public source SHA, artifact digest, and deployment timestamp; no credentials |

State transition: `building -> verified -> deployed -> superseded`; any failed check moves to
`rejected`. `verified -> deployed` is permitted for production only on `main`. Rollback selects the
immediate previous successful immutable provider deployment relative to the current canonical release;
it does not rewrite Git history, rebuild source, or delete newer provider history. Repeating rollback
for an already-canonical target is a verified no-op.

## Public Release Metadata

`release.json` is generated immediately before a production upload and restored unchanged with its
immutable provider deployment during rollback. Its closed schema is
[`contracts/production-release.schema.json`](contracts/production-release.schema.json).

| Field | Rule |
|---|---|
| `schemaVersion` | Exact integer `1` |
| `sourceRevision` | Current protected `main` commit, full 40-character lowercase SHA |
| `buildRevision` | Same successful CI run head; must equal `sourceRevision` for production |
| `artifactId` | Positive GitHub artifact ID from that exact run |
| `artifactSha256` | Lowercase 64-character digest reported by the source artifact API |
| `artifactTreeSha256` | Lowercase 64-character deterministic hash of validated static paths and bytes |
| `builtAtUtc` | Valid ISO timestamp for the successful source CI run |
| `deployedAtUtc` | Valid ISO timestamp generated after approval and immediately before publication |

No additional fields are allowed. Validation rejects missing/malformed provenance, a pre-existing or
forged `release.json`, tree drift, unsafe files, sensitive values, non-HTTPS production URLs, and public
metadata that differs from the expected deployment. Rollback compares the target provider commit and its
public immutable metadata before mutation, then compares the production URL with the same metadata.

## Evidence Record

| Field | Rule |
|---|---|
| `EvidenceRecord.revision` | Source revision under test |
| `EvidenceRecord.command` | Exact executed command or named manual procedure |
| `EvidenceRecord.result` | `passed`, `failed`, `not-run`, or `unavailable` |
| `EvidenceRecord.output` | Concise observed result and optional CI link |
| `EvidenceRecord.requirements` | FR/SC identifiers supported by the evidence |

Only `passed` supports acceptance. Pending external CI, unbuilt pages, and future deployment
checks remain `not-run` or `unavailable` and cannot be summarized as successful.
