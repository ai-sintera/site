# Security, Privacy, and Release Checklist

## T000 design gates

- [x] No analytics, form collection, credential, or third-party embed is introduced.
- [x] Environment files and generated/local state are excluded from version control.
- [x] Preview production-credential and publish-permission denial is contractual.
- [x] Production requires a green immutable `main` revision and source metadata.
- [x] Rollback to the previous successful immutable deployment is required.
- [x] No unreviewed shared extension or lifecycle hook is enabled.
- [x] Validator and tests use exact dependency versions.

## Implementation gates (not run in T000)

- [x] T002: inspected read-only CI permissions, negative merge block, and generated artifact provenance.
- [x] T003: prove preview isolation with a test pull request.
- [ ] T004: inspect environment protection and execute a rollback drill.
- [ ] T030: publish and review a privacy policy before any analytics is enabled.
