# Feature Specification: [FEATURE NAME]

**Feature Branch**: `[###-feature-name]`
**Created**: [DATE]
**Status**: Draft
**Input**: User description: "$ARGUMENTS"

## Problem

Describe the user or maintainer problem and the evidence that it exists.

## Goals

List observable outcomes. Do not select implementation technology here.

## Non-goals

List explicitly excluded behavior, integrations, content, and deployment work.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - [Brief Title] (Priority: P1)

Describe an independently testable journey, its priority rationale, independent test,
and numbered Given/When/Then acceptance scenarios.

### Edge Cases

Describe missing content or assets, narrow and wide viewports, keyboard-only use,
failed validation, unavailable external services, and rollback where applicable.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Name the actor, trigger, expected outcome, and failure behavior.

### Content and Ownership Requirements

For every route or document, identify the canonical source, owning role, intended
audience, review requirement, and behavior when upstream content is proposed rather
than shipped. Identify outbound and internal link expectations.

### Accessibility Requirements

Define semantic, keyboard, focus, alternative-text, contrast, reduced-motion, and
responsive acceptance criteria. Include manual checks that automation cannot replace.

### Privacy and Security Requirements

State permitted data collection, third-party requests, credential boundaries, preview
isolation, and the privacy-policy prerequisite for analytics.

### Asset Requirements

Identify canonical SVG sources, derived exports, required dimensions, alternative-text
guidance, and required files under `public/brand/`.

### Deployment and Recovery Requirements

Identify build inputs, preview and production separation, release evidence, source
revision metadata, and the rollback outcome.

### Key Entities *(include if feature involves data)*

Define content, asset, route, release, or evidence entities without implementation detail.

## Evaluation Requirements

Name automated and manual checks, fixtures, target viewports, and evidence required for
each FR. State which checks are deferred to a later implementation task.

## Success Criteria *(mandatory)*

- **SC-001**: Provide a measurable, technology-agnostic outcome and its verification method.

## Assumptions

Record explicit assumptions and unresolved decisions. Do not hide a behavior- or
security-affecting clarification in this section.
