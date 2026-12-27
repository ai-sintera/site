# Quickstart: Validate the T000 SDD Baseline

## Prerequisites

- Git
- Python 3.11 or newer
- [`uv`](https://docs.astral.sh/uv/) on `PATH`

No Node dependencies are required until T001.

## Reproduce the pinned Spec Kit tool

```bash
uv tool install --force 'specify-cli==1.5.1'
specify --version
```

Expected: `specify 1.5.1`. Do not rerun `specify init` for routine validation; initialization
has already been committed. If deliberately refreshing generated files, follow
`docs/bootstrap.md` and review every diff.

## Validate a checkout

From the repository root:

```bash
./scripts/validate-sdd.sh
```

Expected: zero exit, `SDD validation passed`, and counts for required artifacts and brand assets.
The command validates the manifest, required paths, extension state, SVG syntax, and PNG shape.

Run the negative and positive unit tests:

```bash
uv run --no-project \
  --with 'PyYAML==6.0.5' \
  --with 'jsonschema==4.26.0' \
  python3 -m unittest discover -s tests -v
```

Expected: all tests pass. Tests use temporary repository copies and never modify the checkout.

## Verify clean-checkout behavior

```bash
git archive HEAD | tar -x -C "$(mktemp -d)"
```

For a fully automated archive test, use `tests/test_validate_sdd.py` after committing the branch;
the validator itself can also be pointed at an exported directory:

```bash
uv run --no-project --with 'PyYAML==6.0.5' --with 'jsonschema==4.26.0' \
  python3 scripts/validate_sdd.py --root /path/to/exported-site
```

## Review scope

1. Read `spec.md` for prioritized stories, FR-001–FR-011, and SC-001–SC-007.
2. Read `data-model.md` for canonical routes and ownership.
3. Read `architecture.yaml` and `contracts/` for machine boundaries.
4. Read `tasks.md`: only T000 is complete; later checks are not implied by a green T000 validator.
5. Read `evidence.md` for executed and unrun checks.

## Expected failure examples

Removing `specs/001-site/spec.md`, invalidating `architecture.yaml`, deleting a required PNG,
or registering the external extension must produce a nonzero result and a path-specific error.
Restore only through Git after exploring such failures in a temporary copy.
