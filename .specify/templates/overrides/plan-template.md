# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [spec.md](./spec.md)

## Summary

Summarize the requirement and selected technical approach with links to research.

## Technical Context

Record language and dependency versions, storage, tests, target platform, project type,
performance/accessibility goals, constraints, and scope. Resolve every NEEDS CLARIFICATION
in research.md before implementation.

## Constitution Check

Evaluate accurate and owned content, accessibility, privacy, reproducible releases, and
canonical assets both before research and after design. Record PASS or a justified violation.

## Project Structure

Document the feature artifacts and concrete repository paths. Declare source, brand,
deployment, and generated-output boundaries in `architecture.yaml`; do not rely on prose alone.

## Content and Information Architecture

List routes, canonical content sources, owning roles, navigation relationships, and review
requirements. Distinguish shipped behavior from proposed behavior.

## Accessibility and Privacy Design

Describe semantic and keyboard behavior, responsive and contrast checks, third-party requests,
data collection, and analytics gating. Include manual verification.

## Asset and Deployment Design

Describe SVG-to-PNG provenance, required asset checks, preview credential isolation,
production release inputs, source revision metadata, and rollback.

## Contracts and Data

Link to `data-model.md` and `contracts/`. Define compatibility, validation, error behavior,
and the ADR requirement for later contract changes.

## Implementation Order

List changes in dependency order and identify work deliberately deferred to later tasks.

## Test and Evidence Strategy

Map each FR and SC to automated or manual checks and the evidence artifact. Record only
executed checks in evidence.md.

## Rollout, Rollback, and Risks

Describe rollout, recovery, external dependencies, known limitations, and open risks.

## Complexity Tracking

Leave empty when the constitution gates pass; otherwise justify each violation and rejected
simpler alternative.
