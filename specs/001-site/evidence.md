# Evidence: Sintera Public Site MVP

**Feature**: `001-site`
**Candidate branch**: `feat/t003-preview-deployment`
**Updated**: 2026-12-27

This file records executed checks and observed results only. The exact candidate SHA is supplied by
Git and the pull request; embedding a self-referential SHA in the same commit is intentionally
avoided. T002 and T003 local/external results are recorded below. T004-T030 checks remain unrun until
their components exist.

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

## T002 pull request CI local verification

- **Test-first command**: `uv run --no-project --with 'PyYAML==6.0.5' --with
  'jsonschema==4.26.0' python3 -m unittest discover -s tests -v` before creating the workflow.
  **Expected failure**: `PullRequestWorkflowTests.setUpClass` raised `FileNotFoundError` for
  `.github/workflows/ci.yml`; the new checks did not pass vacuously.
- **Workflow regression suite**: the same command after implementation **passed 18/18 tests**.
  Coverage includes immutable Action revisions, least privilege, locked Node/npm/uv/Python setup,
  every required command, complete artifact settings, per-job summaries, all 16 aggregate result
  combinations, additive FR-012 acceptance, and unknown FR-013 rejection.
- **actionlint**: `rhysd/actionlint:1.7.12` with the repository mounted read-only **passed** after
  correcting Markdown-backtick shell formatting. No workflow syntax, expression, or ShellCheck issue
  remains.
- **Locked site gates**: `npm ci` **passed**, installing 401 packages and auditing 402 entries;
  `npm run format:check`, `npm run lint`, and `npm run typecheck` **passed** with 7 files and zero
  diagnostics; `npm test` **passed 10/10** positive and intentionally broken static-output fixtures;
  `npm run build` **passed** with one static page; `npm run check:site` **passed** with 1 HTML page,
  5 internal links, 20 assets, and 1 stylesheet; `npm audit` reported **0 vulnerabilities**.
- **Browser shell**: `npm run test:shell` **passed 8/8** desktop and 320-pixel checks using the
  documented temporary host library/font configuration. The hosted workflow separately installs its
  own locked Chromium and standard Ubuntu dependencies; no local machine path is present in CI.
- **SDD**: `./scripts/validate-sdd.sh` **passed** for 24 required artifacts, 19 brand assets, and
  architecture schema v1. ADR-002 records the backward-compatible FR-012 schema widening; the negative
  suite still rejects FR-013.
- **Supply chain/security inspection**: GitHub tag resolution matched every full Action commit in
  `research.md`; license API inspection at those exact commits reported MIT for checkout, setup-node,
  upload-artifact, and setup-uv. The official uv 0.13.15 Linux x86_64 release digest matched the
  explicitly pinned SHA-256. Static tests reject provider secrets, `pull_request_target`, persisted
  checkout credentials, and mutable Action tags.
- **Clean export**: exporting the complete staged index into a new empty directory and running every
  gate **passed** with Node 24.24.0, npm 11.21.3, and uv-selected Python 3.11.14. The export had no
  working-tree `node_modules/`, `dist/`, or `.astro/`; it installed 401 packages, passed 10 Node, 18
  Python, and 8 browser tests, produced the same static summary, validated 24 artifacts and 19 assets,
  reported zero vulnerabilities, retained a clean Spec Kit integration, and passed actionlint through
  a read-only mount.
## T002 remote pull request, artifact, and enforcement

- **Implementation PR**: [#13](https://github.com/ai-sintera/site/pull/13). The initial candidate
  `63df70485c7cf19ced7f2769263aaea2faad2e4e` passed all three checks in
  [run 52164644356](https://github.com/ai-sintera/site/actions/runs/52164644356). Every setup, lock,
  format, lint, type, fixture, build, static, Chromium, browser, artifact, and summary step succeeded.
- **Initial artifact inspection**: artifact `17997238073`, named for actual merge build revision
  `1c75218e95df2d1eabd57bf1d3b87d0e1d2d945e`, was downloaded into a new empty directory. The static
  validator passed, `diff -qr` found no difference from the local build, and `index.html` SHA-256 was
  `743638484af0db688fd17e9a91dbae1493e8329dbb04864045718457ece5321a`. Checkout logs identify PR head
  `63df704` and the same tested merge revision in the artifact name.
- **Strict-main update**: merging `origin/main` into the feature branch produced implementation head
  `c529c71360d15e08fea78bb574d701334ae1c86b` without a content diff.
  [Run 52164984746](https://github.com/ai-sintera/site/actions/runs/52164984746) passed all three
  checks and uploaded artifact `17998875282` as
  `site-dist-9f9fed1996803f4ac6a35023790379a4ee621247`. That artifact also downloaded cleanly, passed
  static validation, matched the local build byte-for-byte, and retained the same index hash.
- **Merge enforcement**: the existing [`main` ruleset](https://github.com/ai-sintera/site/rules/30558235)
  is `active` with required context `Required PR checks`, `strict_required_status_checks_policy: true`,
  and `do_not_enforce_on_create: false`. API readback confirmed preservation of deletion,
  non-fast-forward, and existing bypass rules. PR #13 reported `BLOCKED` while checks were pending and
  `CLEAN` after the complete green result.
- **Intentional negative fixture**: isolated draft [PR #14](https://github.com/ai-sintera/site/pull/14),
  commit `9b41eaaab6329a741e4e91615152df10dc0b742b`, contained one explicitly failing Node test and
  was never intended for merge. In [run 52165237269](https://github.com/ai-sintera/site/actions/runs/52165237269),
  SDD passed, the site job failed at the injected test, build/browser/artifact steps were skipped, the
  site summary step still ran, and `Required PR checks` failed with `Site quality and build: failure`.
  GitHub reported `mergeStateStatus: BLOCKED`, and the run artifact API returned `total_count: 0`.
  PR #14 was closed unmerged; its fixture is absent from the implementation branch.
- **Scope**: No preview, production deployment, provider credential, or production publish permission
  was added or used. Subsequent Markdown-only evidence/task updates remain subject to the same required
  workflow and are reported separately in the delivery summary rather than assumed successful.

## T002 defects found and corrected locally

1. The architecture schema initially rejected FR-012 because its pattern stopped at FR-011. ADR-002
   and an additive pattern update now accept FR-012 without weakening unknown-ID rejection; the full
   validator and new FR-013 negative test pass.
2. actionlint/ShellCheck initially rejected backtick command-substitution-looking Markdown in
   single-quoted summary format strings. The formatting was removed and actionlint was rerun cleanly.
3. A standalone Prettier check found YAML formatting drift because `format:check` initially omitted
   `.github/workflows/`. That path was added to both format entrypoints, the workflow was formatted
   with the locked Prettier, and the complete format and actionlint checks were repeated successfully.
4. The first clean-export actionlint container could not traverse the temporary directory's `0700`
   mode. This was a test-mount permission error, not a workflow failure; a new export with read/traverse
   access for the container repeated every gate and finished successfully.

## T003 preview local and clean-export verification

- **Test-first failures**: the new Python suite failed in `setUpClass` with `FileNotFoundError` for
  `.github/workflows/preview.yml`; the Node suite failed with `ERR_MODULE_NOT_FOUND` for
  `deploy/preview-lib.mjs`. Neither suite passed vacuously.
- **Focused fixtures after implementation**: 9/9 Node preview tests and 9/9 Python preview-workflow
  tests passed. Coverage includes clean per-PR HTTPS paths, same-run artifact selection and digest,
  64 resolve/prepare/publish result combinations, sensitive-query absence, HTML/CSS/srcset adaptation,
  deterministic provenance, symlink/reused-output rejection, job permissions/Action pins, and
  close/scheduled cleanup.
- **Locked static gates**: `npm ci` installed 401 packages and audited 402 entries with zero
  vulnerabilities. `npm run format:check`, `npm run lint`, and `npm run typecheck` passed with seven
  Astro files and zero diagnostics. `npm test` passed 19/19; `npm run build` produced one static page;
  `npm run check:site` passed with 1 HTML page, 5 internal links, 20 assets, and 1 stylesheet;
  standalone `npm audit` reported zero vulnerabilities.
- **SDD/workflow gates**: `./scripts/validate-sdd.sh` accepted 24 required artifacts and 19 brand assets;
  the complete Python suite passed 27/27. `rhysd/actionlint:1.7.12` accepted both `ci.yml` and
  `preview.yml` through a read-only repository mount.
- **Local browser setup history**: the first `npm run test:shell` failed before page execution because
  this minimal host lacked `libnspr4.so`; this was a setup failure, not a passing test. Repeating with
  the previously documented temporary extracted Chromium libraries and font configuration passed 8/8
  desktop/320-pixel checks. Hosted T002 CI independently installs its own system dependencies.
- **Real local artifact preparation**: `deploy/prepare-preview.mjs` accepted the actual Astro `dist/`,
  emitted PR-scoped metadata, and left no unadapted root-relative HTML/CSS reference in the negative
  grep. The output used a new empty machine-local directory and was not committed.
- **Clean export**: implementation commit `4ee1af96700fa92d8e3014ef906dbd54f9ffd21b` was exported into
  `/tmp/sintera-t003-export.ZSzMUb`. Locked install, formatting, lint, types, 19 Node tests, build,
  static validation, audit, SDD, 27 Python tests under Python 3.11.14, 8 browser checks, and actionlint
  all passed. The archive had no machine-local `node_modules`, `dist`, or `.astro` source state.

## T003 pull request CI and tested artifact

- Implementation [PR #15](https://github.com/ai-sintera/site/pull/15) targets the open T002 PR #13
  branch and contains only T003 work in its displayed diff. Initial head
  `4ee1af96700fa92d8e3014ef906dbd54f9ffd21b` passed all three checks in
  [run 52169323797](https://github.com/ai-sintera/site/actions/runs/52169323797): site quality/build,
  SDD validation, and `Required PR checks`; GitHub reported `CLEAN`.
- That run uploaded artifact `17998949360`, `site-dist-9e0c2ede244a4a48cfa0c26b7b402300e6c8bbc3`,
  with API digest `sha256:d2e1428f4fa8fa235ad275561b85529d86996667fea23403fcd016ff811c1450`.
  The artifact's `workflow_run` identifies source run `52169323797` and PR head `4ee1af9`; the preview
  resolver selected this exact object rather than searching older runs.

## T003 hosted preview, reporting, and browser evidence

- **Provider bootstrap**: pushing the new orphan `gh-pages` branch automatically enabled legacy GitHub
  Pages before the explicit create request; the create API then returned 409 `GitHub Pages is already
  enabled`, not a false success. Readback showed source `gh-pages` `/`, `https_enforced: true`,
  `cname: null`, and a built root. The branch contains `.nojekyll`, `robots.txt`, and a preview-only
  root page; no custom domain or production content was configured.
- **Pre-merge registration limit**: direct `gh workflow run preview.yml --ref
  feat/t003-preview-deployment ...` returned HTTP 404 because a new workflow filename is not registered
  from a feature branch. Automatic `workflow_run` likewise requires the file on the default branch.
  Neither result is recorded as a successful automatic preview.
- **Disposable hosted harness**: temporary branch `test/t003-preview-dispatch`, commit
  `942d05e30390bda72bcd471fca4cc476ff3bd3ab`, copied the exact candidate `preview.yml` into the
  already registered `ci.yml` path solely to exercise GitHub-hosted dispatch without merging or
  changing the candidate's T002 CI. It is not part of PR #15.
- [Harness run 52169802706](https://github.com/ai-sintera/site/actions/runs/52169802706): **passed**.
  Resolve, locked preparation, same-run digest-checked download, publication, exact HTTPS metadata
  polling, step summaries, and PR reporting succeeded; cleanup was correctly skipped for deploy.
- Live `https://ai-sintera.github.io/site/previews/pr-15/preview.json` identified PR head `4ee1af9`,
  build `9e0c2ede244a4a48cfa0c26b7b402300e6c8bbc3`, artifact `17998949360`, the matching artifact
  SHA-256 above, tree SHA-256 `fb5f453d7aacaa2d3b03c5960fc8d32e8c0243f70660ff604a3a859427867d45`,
  and public build/preparation/expiry timestamps. No credential, private content, personal data, or
  sensitive query value was present.
- PR head `4ee1af9` received completed successful check `Preview deployment` (`161322041433`). One
  marker-based PR comment (`8130228412`) contained the clean preview URL, head/build revisions,
  artifact digest, and retention. The comment count remained one; no duplicate summary was created.
- `PREVIEW_URL=https://ai-sintera.github.io/site/previews/pr-15/ npm run test:preview`: **passed 8/8**
  across desktop and 320-pixel projects against the real HTTPS deployment. Checks included loaded
  local images/fonts, keyboard skip/focus and native fragments, reduced motion, no-JavaScript operation,
  no horizontal overflow, and no external/failed HTTP response.
- Requirement coverage: FR-007, FR-009 / SC-005 for the tested PR. The harness proves hosted job/token
  behavior but is not represented as an observed automatic default-branch trigger.

## T003 cleanup and production isolation

- [Cleanup run 52170137572](https://github.com/ai-sintera/site/actions/runs/52170137572): **passed**.
  Only the cleanup job ran; resolve/prepare/publish/report were skipped. It removed `previews/pr-15`,
  pushed `gh-pages`, and Pages finished building commit `032fdfcdf98eb3f4e2cfaecb60a3a5bd5f370fcf`.
  The preview URL then returned HTTP 404 and the `previews` content API returned 404; no other preview
  directory existed or was touched. Node fixtures separately prove repeat cleanup is a no-op and
  scheduled cleanup retains active future-expiry previews.
- Repository secrets and variables remained empty. Environments after the test were `github-pages` and
  `preview`, both belonging to this preview host; no `production` environment or external production
  credential existed. Workflow tests enforce read-only resolve/prepare, content write only for
  `gh-pages` publish/cleanup, separate check/comment reporting, no OIDC/Pages permission, no provider
  secret, and no `pull_request_target`.
- The active `main` ruleset remained unchanged with `~DEFAULT_BRANCH`, deletion/non-fast-forward rules,
  strict `Required PR checks`, and its prior repository-role bypass. Preview code pushes only
  `HEAD:refs/heads/gh-pages`; production access was inspected non-destructively through permissions,
  environments, Pages source, and ruleset readback. No main push, production deployment, custom domain,
  or T004 rollback was attempted.
- Final evidence/documentation updates remain subject to the same required PR workflow and a final
  preview restore. Their run IDs are reported in the delivery summary rather than assumed successful
  in this self-referential commit.

## T004 production local and clean-export verification

- **Test-first failures**: `node --test tests/production-deployment.test.mjs` initially failed with
  `ERR_MODULE_NOT_FOUND` for `deploy/production-lib.mjs`; the new Python suite failed in `setUpClass`
  because `.github/workflows/deploy.yml` did not exist. Updated CI tests also failed on the absent `push`
  trigger and push-safe source summaries. These failures preceded implementation and were not passes.
- **Focused implementation fixtures**: 12/12 new Node production tests and 8/8 new Python production
  workflow tests passed. Coverage includes current-main/green-run binding, each required job, exact
  same-run artifacts, unsafe/forged/reused static inputs, closed public metadata, clean HTTPS URLs,
  Direct Upload project configuration, provider commit/stage validation, unordered/malformed history,
  previous-target selection, canonical race checks, and idempotent already-canonical rollback.
- **Review defect correction**: the first provider fixture incorrectly required Git-specific
  `source.config.production_branch`. Cloudflare's Direct Upload project contract uses top-level
  `production_branch`; a focused fixture failed before the correction and then passed. Additional failing
  fixtures drove strict RFC3339 timestamps, malformed-history refusal, and an optimistic canonical check
  immediately before rollback mutation.
- **Locked runtime and dependencies**: `npm ci` installed 439 packages. Node 24.24.0, npm 11.21.3, and
  Wrangler 4.177.0 were asserted; `npx --no-install wrangler pages deploy --help` exposed the exact
  `--project-name`, `--branch`, `--commit-hash`, `--commit-message`, and `--commit-dirty` options, and
  project creation exposed `--production-branch`. `npm audit` reported zero vulnerabilities.
- **Static gates**: `npm run format:check`, `npm run lint`, and `npm run typecheck` passed with seven
  Astro files and zero diagnostics. `npm test` passed 31/31; `npm run build` produced one static page;
  `npm run check:site` accepted 1 HTML page, 5 internal links, 20 assets, and 1 stylesheet.
  `./scripts/validate-sdd.sh` accepted 24 required artifacts and 19 brand assets; the complete Python
  suite passed 35/35. `rhysd/actionlint:1.7.12` accepted `ci.yml`, `preview.yml`, and `deploy.yml`.
- **Browser setup and result**: the host `npm run test:shell` failed before page execution because
  `libnspr4.so` is absent; no browser assertion ran. The same locked suite then passed 8/8 in
  `mcr.microsoft.com/playwright:v1.66.1-noble` (image digest
  `sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199`), using the
  current user's UID and no host package installation.
- **Protected environment readback**: GitHub environment `production` (ID 32333503900) has one required
  reviewer, `can_admins_bypass: false`, and one custom branch policy for `main` (ID 72916526). Production
  secret and variable name listings were empty. This proves the GitHub protection configuration only;
  no Cloudflare project, account ID, token, project variable, or production URL was configured or used.
- **Clean export**: commit `5735c95dfd3de389167d79354c4018ccce4d5442` was exported to
  `/tmp/sintera-t004-export.vKDt8J`. Locked install, exact runtime/Wrangler checks, formatting, lint,
  types, 31 Node tests, build, static validation, zero-vulnerability audit, SDD, 35 Python tests under
  Python 3.11.14, actionlint, and 8 browser checks all passed. The archive contained no machine-local
  `node_modules`, `dist`, or `.astro` source state.

## T004 pull request and live acceptance status

- Stacked implementation [PR #16](https://github.com/ai-sintera/site/pull/16) targets the open T003
  branch, not `main`. Initial head `5735c95dfd3de389167d79354c4018ccce4d5442` passed all three required
  checks in [run 52179809385](https://github.com/ai-sintera/site/actions/runs/52179809385): site quality/build,
  SDD validation, and `Required PR checks`; GitHub reported `CLEAN`.
- That run uploaded artifact `18003867664`, `site-dist-272d21435471a4d82b19eb4d3160c4a56c498a98`,
  with API digest `sha256:771043e0fa5cb33b9ddbef219834bcc79aa315a72dd508e176f1cc5690f67f01`.
  The artifact's `workflow_run` identifies run `52179809385` and PR head `5735c95`; all three job API
  records identify that same head. The distinct artifact-name SHA is the PR merge-build revision, not a
  main production revision.
- Final evidence/status updates run the complete PR workflow again; their run IDs are reported in the
  delivery summary rather than assumed successful in this self-referential commit.
- At the initial PR stage, no merge, Cloudflare project creation, credential setup, live production
  deployment, public production smoke check, or provider rollback was performed. The later observed
  automatic production activation is recorded below; its publish job remains waiting for approval. Live
  operations remain **not-run** pending provider setup and separate explicit authorization. Local fixtures,
  automatic resolution/preparation, and an ordinary PR run do not satisfy live SC-006 or T004.10.

## Post-merge integration and automatic trigger evidence

- Integration [PR #17](https://github.com/ai-sintera/site/pull/17) merged at `2026-12-28T08:46:13Z` as
  `c136985b60ef6a7bf12a70ac3f64cb99dde15cc3`, which is the observed `main` HEAD. Its tree contains the
  T002 `ci.yml`, T003 `preview.yml`, and T004 `deploy.yml`; all three workflows are registered and active.
- Automatic main-push [CI run 52259582337](https://github.com/ai-sintera/site/actions/runs/52259582337)
  passed site quality/build, SDD validation, and `Required PR checks` for `c136985`. Artifact `18036175427`
  is exactly `site-dist-c136985b60ef6a7bf12a70ac3f64cb99dde15cc3`, unexpired with digest
  `sha256:4673f2bf50513b341f681d05e75db4aab4bd2d263aeb4e9447194b640a029ece`.
- The automatic PR-close [Preview run 52259582874](https://github.com/ai-sintera/site/actions/runs/52259582874)
  succeeded after the integration merge, proving the registered close-trigger cleanup path without a manual
  dispatch.
- Automatic production [run 52259763780](https://github.com/ai-sintera/site/actions/runs/52259763780)
  successfully resolved the current green `c136985` main run and exact artifact, then completed locked,
  read-only handoff validation/upload. The protected publish job is **waiting for required reviewer
  approval**. No approval was given, no provider credential exists, and no live deployment or rollback was
  performed.
- The same main-push CI also exposed an integration defect in the older preview trigger: automatic
  [Preview run 52259763819](https://github.com/ai-sintera/site/actions/runs/52259763819) failed with
  `Source CI run did not originate from a PR`. [PR #18](https://github.com/ai-sintera/site/pull/18) adds
  the event-type guard `github.event.workflow_run.event == 'pull_request'`, preserving fork-main PRs while
  skipping main-push CI. A branch-name exclusion was deliberately rejected. The new regression assertion
  failed before the change and passed afterward.
- Fix commit `4b39b141b48e40eb139d2f06b1ce7a6fb55ae533` passed the complete clean-export suite:
  formatting, lint, types, 31 Node tests, build/static validation, zero-vulnerability audit, SDD, 35 Python
  tests under Python 3.11.14, actionlint, and 8 browser checks. PR #18 then passed its three required checks.
- After that green PR CI, GitHub automatically created
  [Preview run 52261258467](https://github.com/ai-sintera/site/actions/runs/52261258467) without manual
  dispatch. Resolve, preparation, publication, HTTPS revision verification, and PR reporting all passed.
  The PR head `4b39b14` received a successful `Preview deployment` check and one marker comment.
- The live automatic preview `https://ai-sintera.github.io/site/previews/pr-18/` reported source
  `4b39b141b48e40eb139d2f06b1ce7a6fb55ae533`, build `93cd3f20fe910782945ea67d5d071026a4109f3d`, artifact
  `18034394173`, and digest `08def8bb90a271bb254c453156599fecdab3fb5940442c20534ee3f1dde6c79b`.
  `PREVIEW_URL=https://ai-sintera.github.io/site/previews/pr-18/ npm run test:preview` passed **8/8**
  desktop/320-pixel checks in the locked Playwright container. This proves the automatic default-branch PR
  preview path; it is not production evidence.

## Deferred quality and release gates

- T010/T020 reviewed public/docs pages and route-level accessibility/mobile matrices: **not-run**.
- T003 automatic default-branch `workflow_run` activation: **passed post-merge** through automatic run
  52261258467 and the live PR #18 preview; close-trigger cleanup also passed in run 52259582874.
- T004 automatic production resolver/preparation: **passed** in run 52259763780. Reviewer-approved live
  deployment, public production verification, and rollback drill: **not-run**.
- T030 production origin, final SEO/social metadata, complete accessibility review, privacy policy,
  and privacy-gated analytics decision: **not-run**. T001 itself introduces no analytics.

## Known limitations

- T001 is a branded technical shell, not the reviewed public landing page or documentation set.
- Canonical and `og:url` tags are omitted until T030 supplies a production origin. The current
  Open Graph image uses `/brand/png/social-card.png` as a root-relative default.
- Local browser checks use the official locked Playwright container with its standard Chromium libraries;
  hosted T002 CI independently installs its own Ubuntu dependencies and passes the same suite.
- GitHub Pages is selected and tested only for previews on `gh-pages`. ADR-004 selects independent
  Cloudflare Pages production and the GitHub `production` reviewer/main protection is configured, but the
  Cloudflare project/credentials, provider URL, custom domain, live deployment, and rollback remain
  unconfigured or not-run. The shared `sintera-sdd` package remains external and uninstalled.
- No repository GitHub Actions workflow exists before T002; absence of checks is not a pass.

## Reviewer decision

- **Verdict**: T002/T003 implementation acceptance checks passed; independent PR review remains pending
- **Reviewer**: pending
- **Timestamp**: pending
