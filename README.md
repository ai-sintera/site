# Sintera site

Public marketing site and product documentation for Sintera.

The repository contains the T000 Spec-Driven Development baseline, T001 static Astro foundation,
T002 pull request CI, T003 artifact-bound previews, and T004 protected production automation. Reviewed
public pages and documentation remain planned in [`specs/001-site/tasks.md`](specs/001-site/tasks.md).
Pull request quality gates and static artifacts are documented in [`docs/ci.md`](docs/ci.md); temporary
preview retention, cleanup, and isolation are documented in [`docs/previews.md`](docs/previews.md).
Cloudflare production setup, public provenance, and previous-deployment rollback are documented in
[`docs/release.md`](docs/release.md). Live production operations require protected-environment
credentials and separate explicit authorization; their evidence is not inferred from local checks.

## Install and develop

Prerequisites: Node 22.23.4 or newer and npm 9.6.5 or newer. Validation uses Node 24.24.0 from
`.nvmrc` and npm 11.21.3.

```bash
npm ci
npm run dev
```

## Verify the foundation

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run check:site
npx playwright install chromium
npm run test:shell
```

The browser suite also needs the standard Chromium system libraries for the host platform. See
[`specs/001-site/quickstart.md`](specs/001-site/quickstart.md) for dependency setup, asset
regeneration, clean-checkout validation, expected results, and the SDD validator commands.
Executed results and deferred checks are recorded in
[`specs/001-site/evidence.md`](specs/001-site/evidence.md).

## Project governance

- [Constitution](.specify/memory/constitution.md)
- [Site specification](specs/001-site/spec.md)
- [Implementation plan](specs/001-site/plan.md)
- [Architecture manifest](specs/001-site/architecture.yaml)
- [Brand guide and asset ownership](public/brand/brand-guide.md)
- [Spec Kit bootstrap](docs/bootstrap.md)
