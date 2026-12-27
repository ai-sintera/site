# Tasks: [FEATURE NAME]

**Input**: Design documents from `/specs/[###-feature-name]/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, architecture.yaml
**Tests**: Include contract and failing validation tests before implementation when required by the spec.

## Format

`- [ ] [TaskID] [P?] [Story?] Description with exact file paths`

Every task includes FR/SC references, input artifacts, dependencies, changed paths, tests,
acceptance, and owner role. [P] means parallelizable; [USn] is required in story phases.

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Create the planned structure and record the pinned bootstrap in repository documentation
  - FR/SC: FR-xxx / SC-xxx | Depends on: none | Owner: maintainer
  - Inputs: plan.md, research.md | Paths: docs/, .specify/
  - Tests: clean-checkout bootstrap | Acceptance: a maintainer can reproduce the setup

## Phase 2: Foundational (Blocking Prerequisites)

- [ ] T002 Add the constitution, template overrides, architecture manifest, and contracts
  - FR/SC: FR-xxx / SC-xxx | Depends on: T001 | Owner: architect
  - Inputs: spec.md | Paths: .specify/, specs/
  - Tests: schema and required-artifact validation | Acceptance: invalid artifacts fail closed

## Phase 3: User Story 1 - [Title] (Priority: P1)

**Independent Test**: State the smallest end-to-end validation.

- [ ] T003 [US1] Add a failing contract or validation test in tests/
  - FR/SC: FR-xxx / SC-xxx | Depends on: T002 | Owner: verifier
  - Inputs: contracts/, data-model.md | Paths: tests/
  - Tests: valid, missing, malformed, and unauthorized cases | Acceptance: the test fails before implementation
- [ ] T004 [US1] Implement the story in the declared source paths
  - FR/SC: FR-xxx / SC-xxx | Depends on: T003 | Owner: implementer
  - Inputs: architecture.yaml, data-model.md | Paths: src/, public/brand/
  - Tests: automated route, content, accessibility, and asset checks plus manual keyboard review
  - Acceptance: the independent test passes without crossing architecture boundaries

## Final Phase: Polish and Cross-Cutting Concerns

- [ ] T005 Verify deployment isolation, record release metadata, and document rollback
  - FR/SC: FR-xxx / SC-xxx | Depends on: all selected stories | Owner: release maintainer
  - Inputs: deploy/, evidence.md | Paths: deploy/, specs/, README.md
  - Tests: preview cannot access production credentials; rollback drill
  - Acceptance: only a green immutable revision can release and the prior release can be restored
- [ ] T006 Record executed checks and known limitations in specs/[###-feature-name]/evidence.md
  - FR/SC: all / all | Depends on: T005 | Owner: verifier
  - Inputs: command output and manual review | Paths: specs/
  - Tests: evidence links cover every selected FR and SC | Acceptance: no unrun check is marked as passing

## Dependencies and Execution Order

List task dependencies and story checkpoints. Foundation gates block story work.

## Implementation Strategy

Deliver the smallest independently testable story first, then increment by priority.

## Notes

Missing artifacts or brand assets, broken internal links, inaccessible interactions,
unapproved analytics, and undeclared deployment paths are release-blocking failures.
