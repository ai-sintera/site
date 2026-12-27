# Evidence: Sintera Public Site MVP

**Feature**: `001-site`
**Candidate branch**: `chore/t000-spec-driven-workflow`
**Updated**: 2026-12-27

This file records executed checks only. The exact commit SHA is supplied by Git and the pull
request; embedding a self-referential SHA in the same commit is intentionally avoided.
T001-T030 checks remain not run until their components exist.

## Bootstrap and Spec Kit

- `uv tool install --force 'specify-cli==1.5.1'`: **passed** — CLI installed successfully.
- `specify --version`: **passed** — observed `specify 1.5.1`.
- `specify init ... --integration claude --script sh`: **passed** — generated shared project
  infrastructure and nine Claude skills in the site repository.
- `specify check`: **passed** — observed `Specify CLI is ready to use!` and Claude available;
  unrelated absent agent CLIs are informational, not failures.
- Requirement coverage: FR-001, FR-002; SC-003.

## SDD and asset validation

- `./scripts/validate-sdd.sh`: **passed** — observed `SDD validation passed: 24 required
  artifacts, 14 brand assets, and architecture schema v1.`
- `uv run --no-project --with 'PyYAML==6.0.5' --with 'jsonschema==4.26.0' python3 -m unittest
  discover -s tests -v`: **passed** — 9 tests ran, all OK. Covered valid checkout, missing spec,
  missing PNG, schema-invalid manifest, missing `dist/` declaration, false external-extension
  registration, invalid PNG dimensions, malformed SVG, and brand inventory drift.
- Requirement coverage: FR-002, FR-003, FR-004, FR-005, FR-008; SC-001, SC-002, SC-003.

## Template and cross-artifact analysis

- `.specify/scripts/bash/resolve-template.sh <name> --json` for `spec-template`, `plan-template`,
  `tasks-template`, and `checklist-template`: **passed** — each resolved document exactly matched
  its project-local override.
- Cross-artifact identifier analysis: **passed** — 11 unique FR definitions and 7 unique SC
  definitions are all referenced by `tasks.md`; no unresolved clarification marker remains in
  plan, research, data model, architecture, or tasks.
- `git diff --cached --check`: **passed** — no whitespace errors in the staged change.
- Requirement coverage: FR-002, FR-003, FR-005; SC-003.

## Clean-checkout validation

- `git archive HEAD | tar -x -C <temporary-directory>`, followed by `./scripts/validate-sdd.sh`
  and the unit-test command inside the export: **passed** on implementation commit
  `2287637dd6163a5c3e2d355bd06de52cb554269f` and pre-publication evidence commit
  `3b9dc6c9276c11f23deb77488a55114052f895f8` — each validator accepted 24 artifacts and 14
  assets; all 9 tests passed in both exports. The same archive check is repeated after this
  PR-metadata documentation update and the final result is reported in the delivery summary.
- Requirement coverage: FR-001, FR-003, FR-004; SC-001, SC-002, SC-003.

## Publication and external CI

- Initial unauthenticated push: **failed** as recorded in commit `3b9dc6c`; GitHub credentials
  were subsequently configured by the user for `nkz-soft`.
- `gh auth setup-git && git push -u origin chore/t000-spec-driven-workflow`: **passed** —
  the branch was published to `ai-sintera/site`.
- Existing PR lookup before creation: **passed** — GitHub returned an empty list, so no duplicate
  was created.
- `gh pr create`: **passed** — [PR #11](https://github.com/ai-sintera/site/pull/11) is open,
  non-draft, with merge state `CLEAN`. It has not been merged.
- `gh pr checks 11`: **no checks reported**. `statusCheckRollup` is empty and the repository
  Actions workflow count is zero. CI is therefore **not configured**, not pending and not passed.
  T002 owns project CI. No external check is represented as successful.

## Build and static site checks

- `npm run build`: **not-run** — Astro is introduced by T001.
- Formatting, lint, TypeScript, and site link checks: **not-run** — introduced by T001/T002.

## Later quality and release gates

- Public page accessibility and mobile checks: **not-run** — T010/T020/T030.
- Pull-request preview and production isolation: **not-run** — T003.
- Green-main deployment and rollback drill: **not-run** — T004.
- Privacy-gated analytics: **not-run** — no analytics is introduced; policy gate belongs to T030.

## Known limitations

- T000 is process and validation infrastructure, not a functioning website.
- The shared `sintera-sdd` package remains external and uninstalled.
- Deployment providers and their credentials are unselected and unused.
- The current brand baseline does not include all future favicon, social-card, and wordmark targets.
- No repository GitHub Actions workflow exists before T002; any external checks reported by the
  pull-request host are recorded separately and are not represented as project CI.

## Reviewer decision

- **Verdict**: pending independent PR review
- **Reviewer**: pending
- **Timestamp**: pending
