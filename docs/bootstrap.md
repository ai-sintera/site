# Spec Kit bootstrap

## Pinned baseline

| Component | Selected value | Record |
|---|---|---|
| Spec Kit CLI | `specify-cli==1.5.1` | `.specify/init-options.json` |
| Agent integration | Claude Code (`claude`), skills enabled | `.specify/integration.json` |
| Script type | `sh` | `.specify/init-options.json` |
| Validator dependencies | `PyYAML==6.0.5`, `jsonschema==4.26.0` | `scripts/validate-sdd.sh` |
| Site runtime | Node 24.24.0, npm 11.21.3, Astro 7.5.3, TypeScript 6.0.3 | `.nvmrc`, `package.json`, `package-lock.json` |
| Site fonts | Space Grotesk, Inter, IBM Plex Mono through Fontsource 6.0.1 | `package-lock.json` |
| Brand generator | `fonttools==4.69.1`, `brotli==1.2.1`, Sharp 0.35.6 | `scripts/generate_brand_assets.py`, `package-lock.json` |
| Shared preset/extension | `sintera-sdd`, external and not installed | `specs/001-site/contracts/sintera-sdd-extension.yaml` |

## Clean installation

Prerequisites for the Spec Kit-only baseline: Git, Python 3.11 or newer, and `uv` on `PATH`.
The locked Astro/TypeScript prerequisites and complete T001 verification commands are in
`specs/001-site/quickstart.md`.

```bash
uv tool install --force 'specify-cli==1.5.1'
specify --version
./scripts/validate-sdd.sh
```

Expected version output is `specify 1.5.1`. The generated `.specify/` project infrastructure and
`.claude/skills/` integration are committed, so normal development does not rerun initialization.

The initialization performed for T000 was equivalent to:

```bash
specify init . --force --non-interactive --integration claude --script sh
```

Run that command only for a deliberate refresh. `--force` permits merging generated files into a
nonempty repository; inspect all changes and preserve project-local constitution and overrides.
A clean new repository with no generated state can use
`specify init . --integration claude --script sh` interactively.

## Project-local customization

The operative constitution is `.specify/memory/constitution.md`. Site-specific template overrides
are under `.specify/templates/overrides/` and are selected by Spec Kit's normal resolver. Verify
resolution with:

```bash
.specify/scripts/bash/resolve-template.sh spec-template --json
.specify/scripts/bash/resolve-template.sh plan-template --json
.specify/scripts/bash/resolve-template.sh tasks-template --json
.specify/scripts/bash/resolve-template.sh checklist-template --json
```

The baseline validator is local and does not depend on extension hooks:

```bash
./scripts/validate-sdd.sh
uv run --no-project --with 'PyYAML==6.0.5' --with 'jsonschema==4.26.0' \
  python3 -m unittest discover -s tests -v
```

`uv` may populate its own package cache outside the repository. No credentials are required.

## Shared `sintera-sdd` boundary

The reusable preset owns stable cross-repository templates and methodology. The extension owns
commands, validators, and lifecycle hooks. Site-specific content, accessibility, assets, and
deployment rules remain in this repository. `.specify/extensions.yml` deliberately contains an
empty `installed` list and no hooks until a shared package is reviewed.

Before installation, record all of the following in
`specs/001-site/contracts/sintera-sdd-extension.yaml`:

1. Reviewed immutable HTTPS source or local package path.
2. Exact package version and SHA-256 integrity for downloaded content.
3. Compatibility with Spec Kit 1.5.1 and a license/manifest review.
4. Reviewed commands, templates, hooks, permissions, and explicit trust approval.

After reviewing those values, install with the corresponding pinned Spec Kit command:

```bash
specify extension add --from '<reviewed-https-source>' --version '<exact-version>'
```

Do not execute this placeholder command with an unreviewed source. Update the extension contract
from `external` to `installed`, enable it only after successful installation, and update the
architecture manifest, bootstrap instructions, tests, and evidence in the same pull request.
Commit project configuration and reviewed sources, never catalog caches, local trust state,
credentials, or `local-config.yml`.

To roll back, disable the extension and hooks, restore the previous exact contract and registry
state or remove the package, then rerun template resolution, validator tests, and SDD validation.
The project-local baseline must continue to work with the extension disabled.

## Upgrade policy

A Spec Kit or validator dependency upgrade requires a reviewed pull request that updates every
version record, refreshes generated artifacts intentionally, runs the complete T000 checks, and
notes compatibility or migration effects. Do not silently install `latest` in development or CI.
