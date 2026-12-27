# Requirements Checklist

## T000 scope

- [x] Exact Spec Kit version, agent integration, and bootstrap are recorded.
- [x] Generated Spec Kit project artifacts are present under `.specify/`.
- [x] Constitution covers content, accessibility, privacy, release, and asset governance.
- [x] Project-local overrides cover content, accessibility, asset, and deployment requirements.
- [x] Shared preset/extension is external and has an explicit installation contract.
- [x] Complete feature artifacts and directories exist.
- [x] Information architecture and content ownership are normative and route-complete.
- [x] Manifest declares `src/`, `public/brand/`, `deploy/`, and `dist/`.
- [x] Validator covers required artifacts, schema, declared paths, and brand assets.
- [x] Each T000 requirement and success criterion maps to a check in `evidence.md`.

## Future feature requirements

- [x] T001: locked Astro build, formatting, lint, types, links, assets, and shell evidence.
- [x] T002: required pull-request CI and candidate-artifact evidence.
- [x] T003: preview availability and production credential/permission isolation evidence.
- [ ] T004: green-main deployment gate, source metadata, and rollback drill.
- [ ] T010/T020: all routes implemented with source and ownership provenance.
- [ ] T030: accessibility, mobile, SEO, domain, and privacy-gated analytics evidence.

## T004 specification quality

- [x] The production goal, protected-main scope, and separate live-deployment authorization are explicit.
- [x] User Story 4 has acceptance scenarios for wrong-branch/stale refusal and public provenance.
- [x] FR-010 requires the same current commit, all required checks, environment approval, and fail-closed inputs.
- [x] Public source, artifact-digest, and timestamp metadata exclude credentials and private information.
- [x] Rollback selects the previous successful immutable deployment and requires public verification.
- [x] Missing approvals, configuration, previous releases, and ambiguous provider outcomes have defined behavior.
- [x] SC-006 measures 100% refusal coverage and a live metadata-matching rollback drill.
- [x] The specification remains provider-neutral; technical selection belongs in the plan and ADR.
- [x] No unresolved `[NEEDS CLARIFICATION]` marker remains; unavailable live credentials are recorded as a verification limitation, not silently treated as success.
- [x] Existing route, content, accessibility, privacy, asset, preview, and CI requirements remain intact.
