# Sintera Site Constitution

## Core Principles

### I. Accurate, Owned Content

Every public claim MUST have a maintainer-verifiable source in a Sintera repository.
Each page and documentation section MUST have an owning role, a canonical route, and a
review path. Draft or proposed product behavior MUST be labelled as such; documentation
MUST NOT present planned capabilities as shipped. Changes to product claims, architecture,
roadmap, security, or contribution guidance require review by the role that owns the source.

### II. Accessible by Default

All public pages MUST provide semantic landmarks, a logical heading hierarchy, keyboard
access, visible focus, useful alternative text, and responsive reading at 320 CSS pixels
without horizontal page scrolling. Normal text MUST meet WCAG 2.2 AA contrast of at least
4.5:1 and large text at least 3:1. Accessibility checks MUST cover every new route and
interactive control before release; automated checks supplement rather than replace keyboard
and content review.

### III. Privacy Before Measurement

The site MUST NOT collect analytics, advertising identifiers, or form data by default.
Privacy-preserving analytics MAY be enabled only after a published privacy policy identifies
the collected fields, purpose, retention, and opt-out behavior. Credentials, private repository
data, session tokens, and personal information MUST NOT appear in source content, logs,
deployment metadata, preview URLs, or generated assets. Third-party embeds and remote font or
script requests require an explicit privacy review.

### IV. Reproducible, Gated Releases

A release MUST be produced from a locked dependency state and an immutable source revision.
Pull requests MUST pass formatting, linting, type checks, link and required-asset validation,
and a production build before merge. Preview deployments MUST NOT receive production
credentials or permission to publish production. Production deployment MUST require a green
`main` build, record its source commit, and have a documented rollback to the previous
successful deployment.

### V. Canonical, Traceable Assets

SVG files under `public/brand/` are the editable source of truth; PNG exports are derived
artifacts. Brand geometry, colors, clear space, and typography MUST follow
`public/brand/brand-guide.md`. Every required brand asset MUST exist in a clean checkout, use
its canonical path, and remain traceable to its source. Generated site output and machine-local
state MUST NOT be committed. A new asset MUST include ownership, intended use, alternative-text
guidance, and validation coverage.

## Site Constraints

The initial site is a static Astro and TypeScript project with source under `src/`, canonical
brand files under `public/brand/`, deployment configuration under `deploy/`, and generated
output under `dist/`. Spec Kit 1.5.1 with the Claude integration is the pinned workflow
baseline. Project configuration, reviewed template overrides, and extension configuration are
version controlled; credentials, catalogs, caches, and local overrides are not. The shared
`sintera-sdd` preset and extension remain external, explicitly versioned dependencies and must
not be represented as installed until their source and version are recorded.

## Development Workflow and Quality Gates

Every substantial feature MUST have a specification, architecture manifest, plan, task graph,
and evidence under `specs/<feature-id>-<slug>/`. Requirements and success criteria use stable
FR and SC identifiers, and implementation tasks link to them. Contract or architecture changes
after implementation begins require an ADR and re-validation.

Before implementation, reviewers MUST confirm scope, content ownership, accessibility,
privacy, asset, deployment, and rollback requirements. Before merge, the SDD validator and all
checks applicable to the changed components MUST pass and their executed commands MUST be
recorded in `evidence.md`. Evidence describes observed results only; an unrun or failed gate
cannot be recorded as successful. Independent review is required for release, security, and
privacy changes.

## Governance

This constitution supersedes conflicting repository practices. Amendments require a pull
request that states the motivation, updates affected templates and feature artifacts, and
includes a migration or compatibility note when existing work is affected. Versions follow
semantic versioning: MAJOR for incompatible governance changes, MINOR for new or materially
expanded principles, and PATCH for non-semantic clarification. Ratification and amendment
dates use ISO `YYYY-MM-DD` format. Reviewers MUST verify compliance on every feature and
release; complexity that violates a principle requires an explicit, reviewed justification.

**Version**: 1.0.0 | **Ratified**: 2026-12-27 | **Last Amended**: 2026-12-27
