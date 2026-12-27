# Sintera site

Public marketing site and product documentation for Sintera.

The repository currently contains the reviewed brand asset baseline and the T000 Spec-Driven
Development foundation. The Astro site, public pages, CI, and deployments are planned in
[`specs/001-site/tasks.md`](specs/001-site/tasks.md); they are not implemented yet.

## Validate the SDD baseline

Prerequisites: Git, Python 3.11+, and `uv`.

```bash
uv tool install --force 'specify-cli==1.5.1'
./scripts/validate-sdd.sh
```

See [`docs/bootstrap.md`](docs/bootstrap.md) for the pinned Claude integration, template
resolution, shared `sintera-sdd` installation boundary, and upgrade procedure.
[`specs/001-site/quickstart.md`](specs/001-site/quickstart.md) documents positive and negative
validation. Executed results and deferred checks are recorded in
[`specs/001-site/evidence.md`](specs/001-site/evidence.md).

## Project governance

- [Constitution](.specify/memory/constitution.md)
- [Site specification](specs/001-site/spec.md)
- [Implementation plan](specs/001-site/plan.md)
- [Architecture manifest](specs/001-site/architecture.yaml)
- [Brand guide](public/brand/brand-guide.md)
