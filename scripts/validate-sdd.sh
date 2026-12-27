#!/usr/bin/env bash
set -euo pipefail

ROOT="$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v uv >/dev/null 2>&1; then
    printf '%s\n' 'ERROR: uv is required; see docs/bootstrap.md.' >&2
    exit 1
fi

exec uv run --no-project \
    --with 'PyYAML==6.0.5' \
    --with 'jsonschema==4.26.0' \
    python3 "$ROOT/scripts/validate_sdd.py" --root "$ROOT"
