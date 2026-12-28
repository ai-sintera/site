# Contracts

| Contract | Purpose | Status |
|---|---|---|
| `architecture.schema.json` | JSON Schema draft 2020-12 for `architecture.yaml` | Active T000 |
| `site-content.schema.json` | Frontmatter, provenance, ownership, and publication contract | Active for T001/T010/T020 |
| `sintera-sdd-extension.yaml` | External shared preset/extension installation and rollback boundary | Active T000; package not installed |
| `static-deployment.yaml` | Static artifact, preview isolation, production gate, and rollback interface | Active for T002-T004 |
| `production-release.schema.json` | Closed public source/artifact/tree/timestamp production metadata | Active for T004; live use pending authorization |

Unknown schema major versions fail closed. A contract change after its implementation begins
requires an ADR, compatibility/migration note, task updates, and repeated affected checks.
