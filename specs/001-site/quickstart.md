# Quickstart: Validate and Build the Site Foundation

## Prerequisites

- Git
- Node 22.23.4 or newer; Node 24.24.0 is pinned in `.nvmrc` and used for validation
- npm 9.6.5 or newer; npm 11.21.3 is recorded in `package.json` and used for validation
- Python 3.11 or newer and [`uv`](https://docs.astral.sh/uv/) on `PATH` for SDD/asset tooling
- Chromium and its system libraries for the optional Playwright shell checks

## Install locked dependencies

From the repository root:

```bash
npm ci
```

The exact Astro, TypeScript, Fontsource, test, and transitive dependency state is recorded in
`package-lock.json`. Do not use an unlocked install for validation.

## Run site checks

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run check:site
```

Expected results: Prettier and ESLint pass; `astro check` reports no errors, warnings, or hints;
31 Node unit tests pass; Astro builds one static page; the output validator accepts all internal
links, fragments, HTML/CSS assets, required shell landmarks, favicon, and Open Graph defaults.

Review dependency security without applying automatic breaking fixes:

```bash
npm audit
```

The T001 candidate resolves its reviewed dependency set with zero reported vulnerabilities.

## Run desktop and mobile shell checks

Install the pinned Playwright Chromium build and any system libraries required by your platform:

```bash
npx playwright install chromium
# On a supported machine where system package installation is authorized:
npx playwright install-deps chromium
```

Then build and run the shell suite:

```bash
npm run build
npm run test:shell
```

Expected: eight checks pass across 1280×900 desktop and 320×800 mobile projects. They cover
landmarks, loaded brand images, keyboard skip navigation, visible focus, native anchor navigation,
no-JavaScript operation, reduced motion, absent third-party requests, failed responses, and
horizontal overflow. Playwright starts `astro preview` with `--ignore-lock` so Astro 7 stays in
the foreground in agent environments. Screenshots and traces are generated under ignored
`test-results/`; a green suite supplements rather than replaces visual/content review.

To repeat the same suite against a deployed T003 preview without starting a local server:

```bash
PREVIEW_URL=https://ai-sintera.github.io/site/previews/pr-<N>/ npm run test:preview
```

See [`docs/previews.md`](../../docs/previews.md) for artifact binding, provider isolation, reporting,
retention, cleanup, and the pre-merge workflow-registration limitation.

## Regenerate canonical T001 assets

The checked-in SVGs are the editable sources. The social PNG is derived from its SVG:

```bash
npm ci
npm run assets:build
```

The generator uses exact `fonttools==4.69.1` and `brotli==1.2.1` through `uv`, the locked local
Space Grotesk font, and Sharp 0.35.6. Review all generated diffs and rerun the build, SDD, static,
and browser checks. See `public/brand/brand-guide.md` for ownership, intended use, and alternative
text rules.

## Validate the SDD baseline

Reproduce the pinned Spec Kit tool when it is not already installed:

```bash
uv tool install --force 'specify-cli==1.5.1'
specify --version
```

Expected: `specify 1.5.1`. Do not rerun `specify init` for routine validation; initialization
has already been committed. If deliberately refreshing generated files, follow `docs/bootstrap.md`
and review every diff.

Run the validator and its positive/negative tests:

```bash
./scripts/validate-sdd.sh
uv run --no-project \
  --with 'PyYAML==6.0.5' \
  --with 'jsonschema==4.26.0' \
  python3 -m unittest discover -s tests -v
```

Expected: `SDD validation passed` for 24 required artifacts and 19 brand assets, followed by all
35 Python tests passing. The validator checks the manifest, required paths, extension state, SVG
syntax, and PNG signatures/dimensions. Workflow tests cover immutable Action pins, locked commands,
artifact provenance, summaries, and all 16 aggregate-result combinations. Tests use temporary
repository copies and never modify the checkout.

## Reproduce pull request CI

The exact job gates, artifact naming, summaries, branch-rule inspection, and rollback procedure are in
[`docs/ci.md`](../../docs/ci.md). The required GitHub context is `Required PR checks`; local success is
not a substitute for the remote result. The same workflow also runs for a reviewed push to `main`, which
is the only source accepted by T004 production deployment.

## Verify production deployment logic without credentials

Run the complete Node and Python suites and lint all workflow files:

```bash
npm test
uv run --no-project \
  --with 'PyYAML==6.0.5' \
  --with 'jsonschema==4.26.0' \
  python3 -m unittest discover -s tests -v
actionlint .github/workflows/ci.yml .github/workflows/preview.yml .github/workflows/deploy.yml
```

The T004 fixtures use temporary static artifacts and mocked provider responses. They require no
Cloudflare account or production secret and never perform a deployment. Expected failures include
wrong-event/non-main/stale CI, missing required jobs or artifacts, unsafe files, incorrect provenance,
invalid rollback targets, and non-success provider states. A valid rollback fixture restores the
immediate previous successful production deployment; repeating an already-canonical target is a no-op.

Provider setup, protected-environment readback, authorized live release, public HTTPS checks, and the
real rollback drill are documented in [`docs/release.md`](../../docs/release.md). They are not implied
by these local checks. Without the configured production environment and separate live authorization,
record them as **not-run**.

## Verify a clean exported checkout

After committing the candidate:

```bash
export_dir="$(mktemp -d)"
git archive HEAD | tar -x -C "$export_dir"
cd "$export_dir"
npm ci
npm run build
npm run check:site
./scripts/validate-sdd.sh
```

The Python unit-test command above can also run inside the export. Generated `dist/`, `.astro/`,
`node_modules/`, and Playwright results are ignored and never committed.

## Review scope

1. Read `spec.md` for FR-001–FR-012 and SC-001–SC-008.
2. Read `data-model.md` for canonical routes, ownership, draft/published state, and release provenance.
3. Read `architecture.yaml` and `contracts/` for machine boundaries.
4. Read `tasks.md`: T001 covers the foundation, T002/T003 cover CI/previews, and T004 covers production;
   T010/T020 public routes remain planned.
5. Read `evidence.md` for executed and unrun checks.
6. No production origin was selected in T001. ADR-004 now selects Cloudflare Pages for T004, while
   canonical and `og:url` tags remain deferred until T030 configures the production origin. The default
   social image uses a root-relative path.
