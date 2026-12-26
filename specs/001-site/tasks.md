# Sintera Site MVP Tasks

**Feature:** `001-site`

**Source of process:** the Sintera Spec-Driven workflow in the architecture repository

**Status:** proposed

## T000 — Initialize the site repository with the Sintera Spec-Driven workflow

- [ ] Install the pinned Spec Kit CLI as a development tool using `uv tool install specify-cli` or the repository bootstrap equivalent.
- [ ] Record the selected Spec Kit version and agent integration in the repository bootstrap documentation.
- [ ] Run `specify init . --integration <agent>` and commit the generated `.specify/` project artifacts.
- [ ] Run `/speckit-constitution` and create `.specify/memory/constitution.md` for site content, accessibility, privacy, release, and asset rules.
- [ ] Add project-local Spec Kit template overrides under `.specify/templates/overrides/` for site content, accessibility, asset, and deployment requirements.
- [ ] Define the boundary and installation contract for the shared `sintera-sdd` preset and extension.
- [ ] Create the complete feature directory under `specs/001-site/`.
- [ ] Add `spec.md`, `research.md`, `data-model.md`, `architecture.yaml`, `plan.md`, `tasks.md`, `evidence.md`, `contracts/`, `checklists/`, and `decisions/`.
- [ ] Define the site information architecture and content ownership.
- [ ] Declare `src/`, `public/brand/`, deployment configuration, and generated output in `architecture.yaml`.
- [ ] Add a validation command that fails when required SDD artifacts or brand assets are missing.

**Acceptance:** a clean checkout contains the required SDD artifacts, `.specify/memory/constitution.md`, the project-local template overrides, and the shared extension configuration boundary. The architecture manifest validates, and the site scope is reviewable before implementation begins.

## T001 — Scaffold the Astro site

- [ ] Add the Astro and TypeScript project configuration.
- [ ] Add the base layout, navigation, responsive shell, and content collections.
- [ ] Add the Sintera brand assets from `public/brand/`.
- [ ] Add favicon, Open Graph defaults, and font loading.

**Depends on:** T000

**Acceptance:** `npm run build` produces a static site with no broken assets.

## T002 — Add pull request CI

- [ ] Create `.github/workflows/ci.yml`.
- [ ] Install dependencies with a locked package file.
- [ ] Run formatting and lint checks.
- [ ] Run TypeScript checks.
- [ ] Run the production site build.
- [ ] Check internal links and required brand assets.
- [ ] Upload the generated site as a workflow artifact.

**Depends on:** T001

**Acceptance:** a pull request cannot merge when lint, type checks, build, links, or required assets fail.

## T003 — Add preview deployment

- [ ] Create `.github/workflows/preview.yml`.
- [ ] Deploy every pull request to a temporary preview URL.
- [ ] Add the preview URL to the pull request summary.
- [ ] Keep production credentials unavailable to preview builds.

**Depends on:** T002

**Acceptance:** every pull request has a working preview URL and preview builds cannot publish to production.

## T004 — Add production deployment

- [ ] Create `.github/workflows/deploy.yml` for the `main` branch.
- [ ] Configure the production deployment target.
- [ ] Add deployment environment protection.
- [ ] Run the full CI workflow before deployment.
- [ ] Publish deployment metadata and the source commit SHA.
- [ ] Document rollback to the previous successful deployment.

**Depends on:** T003

**Acceptance:** only a green `main` build can deploy, and the previous deployment can be restored.

## T010 — Build the public pages

- [ ] Create the landing page.
- [ ] Create the product page.
- [ ] Create the architecture page.
- [ ] Create the evaluation page.
- [ ] Create the security page.

**Depends on:** T001

**Acceptance:** the core product story is understandable from the landing page and each page works on desktop and mobile.

## T020 — Publish documentation

- [ ] Publish architecture, roadmap, and SDD documentation.
- [ ] Add a local MVP quickstart.
- [ ] Add the SkillOpt integration guide.
- [ ] Add contribution and security guides.
- [ ] Add a repository map.

**Depends on:** T010

## T030 — Add release quality

- [ ] Configure the custom domain.
- [ ] Configure the documentation path or docs subdomain.
- [ ] Add SEO metadata and social cards.
- [ ] Run accessibility checks.
- [ ] Validate mobile layouts.
- [ ] Add privacy-preserving analytics only after the privacy policy is published.

**Depends on:** T004, T020

## MVP exit criteria

- [ ] The landing page explains the product in one screen.
- [ ] Architecture, roadmap, SDD, and quickstart are published.
- [ ] GitHub avatars use the PNG assets from `public/brand/png/`.
- [ ] Every pull request receives a preview deployment.
- [ ] Only a green `main` build can deploy to production.
- [ ] Production rollback is documented and tested.
