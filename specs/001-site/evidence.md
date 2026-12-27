# Evidence: Sintera Public Site MVP

**Feature**: `001-site`
**Candidate branch**: `feat/t001-scaffold-astro-site`
**Updated**: 2026-12-27

This file records executed checks and observed results only. The exact candidate SHA is supplied by
Git and the pull request; embedding a self-referential SHA in the same commit is intentionally
avoided. T002-T030 checks remain unrun until their components exist.

## T000 bootstrap and Spec Kit baseline

- `uv tool install --force 'specify-cli==1.5.1'`: **passed** — CLI installed successfully.
- `specify --version`: **passed** — observed `specify 1.5.1`.
- `specify init ... --integration claude --script sh`: **passed** — generated shared project
  infrastructure and nine Claude skills in the site repository.
- `specify check`: **passed** — observed `Specify CLI is ready to use!` and Claude available;
  unrelated absent agent CLIs are informational, not failures.
- Requirement coverage: FR-001, FR-002; SC-003.

## T000 validation history

- The T000 validator accepted 24 required artifacts and 14 then-current brand assets.
- Its 9-test `unittest` suite passed, including missing spec/PNG, invalid manifest/module, false
  external-extension registration, invalid PNG dimensions, malformed SVG, and inventory drift.
- All four project-local template overrides resolved exactly to their sources.
- Git archive validation passed on implementation commit
  `2287637dd6163a5c3e2d355bd06de52cb554269f` and pre-publication evidence commit
  `3b9dc6c9276c11f23deb77488a55114052f895f8`.
- [T000 PR #11](https://github.com/ai-sintera/site/pull/11) is open and unmerged at T001 branch
  creation. It reports no checks because project CI is introduced only by T002.

## T001 locked install and dependency review

- Node/npm runtime: **passed** — observed Node `v24.24.0` and npm `11.21.3`, matching `.nvmrc` and
  `packageManager`.
- `npm ci`: **passed** — installed 401 packages from `package-lock.json` and audited 402 total
  entries without a resolution error.
- `npm audit`: **passed** — observed `found 0 vulnerabilities` after the final clean install and
  again as a standalone command.
- SVGO override smoke using `optimize()` on `public/brand/core.svg`: **passed** — the reviewed
  `css-select==7.0.0` / `css-what==8.1.0` override retained valid SVG output.
- Requirement coverage: FR-004, FR-007; reproducible-build design for FR-009/FR-010 without any
  deployment claim.

## T001 formatting, lint, and types

- `npm run format:check`: **passed** — all matched files use Prettier code style.
- `npm run lint`: **passed** — ESLint reported no issues, including Astro accessibility rules from
  `eslint-plugin-jsx-a11y-x`.
- `npm run typecheck`: **passed** — `astro check` covered 7 files and reported 0 errors, 0 warnings,
  and 0 hints. The Astro subprocess runs with `ASTRO_TELEMETRY_DISABLED=1`.
- `npm test`: **passed** — all 10 Node tests passed. Positive coverage accepts a complete static
  page; negative coverage rejects a missing route, HTML asset, CSS font, fragment, third-party
  script, required shell/metadata omissions, duplicate IDs, encoded traversal, and absent `dist/`.
- Requirement coverage: FR-004, FR-005, FR-006, FR-007, FR-008.

## T001 content contract

- Draft `pages` and `docs` collections: **passed** — both loaded and validated during `astro check`
  and `astro build` with the fields, enums, uniqueness, limits, and nullable immutable revision in
  `contracts/site-content.schema.json`.
- Negative publication fixture: **passed as an expected rejection** — a temporary
  `src/content/docs/invalid-publication.md` with `status: published` and `sourceRevision: null`
  caused `npm run build` to exit 1 with `sourceRevision: published content requires an immutable
  source revision`. The fixture was removed immediately and is not part of the candidate.
- Route state: **passed by review** — `/` and `/docs/` remain `planned`; draft collection entries
  are not presented as reviewed T010/T020 publications.
- Requirement coverage: FR-003, FR-005, FR-011. SC-007 remains deferred until T020.

## T001 assets and privacy

- `npm run assets:build`: **passed** — generated `favicon.svg`, two outlined Space Grotesk
  wordmarks, `social-card.svg`, and canonical `png/social-card.png` at 1024×1024.
- SHA-256 comparison before/after regeneration: **passed** — all five generated assets were
  byte-for-byte reproducible.
- Visual asset review: **passed after correction** — the final social PNG contains the complete
  Core mark, SINTERA wordmark, and tagline. An initial group-transform defect that clipped all but
  the first letters was fixed before page integration.
- `./scripts/validate-sdd.sh`: **passed** — observed `SDD validation passed: 24 required artifacts,
  19 brand assets, and architecture schema v1.` The social PNG lives under the schema-approved
  `public/brand/png/` export directory.
- Python validation command from the quickstart: **passed** — all 9 tests passed after expanding
  the required inventory from 14 to 19 assets.
- Browser request review: **passed** — Playwright observed no external HTTP(S) request and no
  response at status 400 or above. Fonts are local WOFF2 assets; no analytics, embed, remote font,
  or remote script is present.
- Requirement coverage: FR-004, FR-007, FR-008; SC-001 and SC-002 continue to pass.

## T001 production build and static output

- `npm run build`: **passed** — Astro 7.5.3 produced static `dist/` with one generated page and no
  server runtime.
- `npm run check:site`: **passed** — observed `Static site validation passed: 1 HTML page(s), 5
  internal link(s), 20 asset(s), 1 stylesheet(s).` Checks include routes, fragments, required
  landmarks/metadata, favicon, images, local fonts, CSS URLs, and third-party asset rejection.
- `npm audit`: **passed** — the final lockfile reports zero vulnerabilities.
- `git diff --cached --check`: **passed** — no whitespace errors in the staged T001 change; generated
  output, temporary fixtures, Playwright results, and machine-local browser libraries are excluded.
- Requirement coverage: FR-004, FR-005, FR-006, FR-007, FR-008. No preview or production deployment
  result is inferred from the static artifact.

## T001 desktop/mobile and content review

- `npx playwright install chromium`: **passed** — installed the pinned Chromium 161 / Playwright
  browser build.
- `npx playwright install-deps chromium`: **failed in this minimal host** — `sudo` required an
  unavailable password. This setup failure was not treated as a test pass. Runtime Debian packages
  and Liberation fallback fonts were instead downloaded into separate temporary package directories
  and used without installing them in the OS.
- Exact local browser command:

  ```bash
  library_path=$(printf ':%s' /tmp/sintera-playwright-deps/*/root/usr/lib/x86_64-linux-gnu)
  FONTCONFIG_FILE=/tmp/sintera-playwright-config/fonts.conf \
    LD_LIBRARY_PATH="${library_path#:}" npm run test:shell
  ```

  **Final result: passed** — 8/8 checks across desktop 1280×900 and mobile 320×800. The suite
  verifies landmarks, loaded brand images, Tab focus on the skip link, a visible 3-pixel focus
  outline, Enter navigation/focus, native section links, no-JavaScript operation, reduced motion,
  no external requests/failed responses, and no horizontal overflow.

- Visual screenshot review: **passed** — final desktop and mobile `shell.png` artifacts show the
  full wordmark, readable wrapping, reflowed navigation/cards, and the footer source link. Generated
  screenshots remain ignored under `test-results/`.
- Color-pair calculation: **passed** — paper/ink 17.25:1, muted/ink 7.36:1, muted/surface 6.68:1,
  cyan/ink 10.45:1, ink/cyan 10.45:1, and amber focus/ink 12.31:1. All reviewed normal-text pairs
  exceed 4.5:1; the focus pair exceeds 3:1.
- Requirement coverage: FR-006 and the T001 shell only. SC-004 remains deferred to T010/T020/T030.

## T001 clean-checkout validation

- `git archive HEAD | tar -x -C <temporary-directory>` followed by `npm ci`, formatting, lint,
  `astro check`, Node tests, `npm run build`, `npm run check:site`, `./scripts/validate-sdd.sh`,
  the Python tests, `npm audit`, and the Playwright suite: **passed** on implementation commit
  `c0684c0328b511d9b170664cf06cfa64d409e28e`. The exported checkout installed 401 packages,
  produced the same static summary (1 page, 5 internal links, 20 assets, 1 stylesheet), accepted
  24 artifacts and 19 brand assets, reported zero vulnerabilities, and passed 10 Node, 9 Python,
  and 8 desktop/mobile browser checks.
- The archive is `/tmp/sintera-t001-archive.xUKvlj` on the validation host; it is machine-local
  evidence and not committed. The archive check is repeated after this evidence update and the
  final result is reported in the delivery summary.
- Requirement coverage: FR-001, FR-003, FR-004, FR-005, FR-006, FR-007, FR-008; SC-001, SC-002,
  and the T001 contribution to SC-003. SC-004 and SC-007 remain deferred.

## T001 publication and external CI

- Existing branch/PR lookup before publication: **passed** — GitHub returned `[]`; no duplicate PR
  existed for `feat/t001-scaffold-astro-site`.
- `git push -u origin feat/t001-scaffold-astro-site`: **passed** — the candidate branch was
  published to `ai-sintera/site`.
- `gh pr create --base chore/t000-spec-driven-workflow ...`: **passed** —
  [PR #12](https://github.com/ai-sintera/site/pull/12) is open and non-draft, with merge state
  `CLEAN`. It is stacked on open T000 PR #11 so the displayed diff contains only T001 work.
- `gh pr checks 12`: **no checks reported** (exit 1). `statusCheckRollup` is empty and the GitHub
  Actions API reports `total_count: 0`. CI is therefore **not configured**, not pending and not
  passed. T002 owns project CI. No merge or deployment was performed.

## Deferred quality and release gates

- T002 pull-request CI and immutable artifact upload: **not-run**.
- T010/T020 reviewed public/docs pages and route-level accessibility/mobile matrices: **not-run**.
- T003 preview availability and production credential/permission isolation: **not-run**.
- T004 green-main deployment and rollback drill: **not-run**.
- T030 production origin, final SEO/social metadata, complete accessibility review, privacy policy,
  and privacy-gated analytics decision: **not-run**. T001 itself introduces no analytics.

## Known limitations

- T001 is a branded technical shell, not the reviewed public landing page or documentation set.
- Canonical and `og:url` tags are omitted until T030 supplies a production origin. The current
  Open Graph image uses `/brand/png/social-card.png` as a root-relative default.
- The local host needed a temporary extracted Chromium runtime. T002 CI must provision standard
  Playwright system dependencies rather than assume these machine-local paths.
- Deployment providers and credentials remain unselected and unused. The shared `sintera-sdd`
  package remains external and uninstalled.
- No repository GitHub Actions workflow exists before T002; absence of checks is not a pass.

## Reviewer decision

- **Verdict**: pending independent PR review
- **Reviewer**: pending
- **Timestamp**: pending
