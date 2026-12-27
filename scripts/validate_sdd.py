#!/usr/bin/env python3
"""Validate the Sintera site SDD inventory and architecture boundaries."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import struct
import sys
import xml.etree.ElementTree as ET

from jsonschema import Draft202012Validator
import yaml


def _load_yaml(path: Path) -> object:
    with path.open(encoding="utf-8") as stream:
        return yaml.safe_load(stream)


def _within_root(root: Path, relative: str) -> bool:
    candidate = (root / relative).resolve()
    return candidate == root.resolve() or root.resolve() in candidate.parents


def _validate_extension(root: Path, config: dict) -> list[str]:
    settings = config.get("sharedExtension", {})
    extension_id = settings.get("id")
    contract_path = settings.get("contract")
    registry_path = settings.get("registry")
    if not all(isinstance(value, str) and value for value in (extension_id, contract_path, registry_path)):
        return ["sharedExtension must define nonempty id, contract, and registry paths"]

    errors: list[str] = []
    try:
        contract = _load_yaml(root / contract_path)
        registry = _load_yaml(root / registry_path)
    except (OSError, UnicodeError, yaml.YAMLError) as error:
        return [f"shared extension configuration cannot be read: {error}"]
    if not isinstance(contract, dict) or not isinstance(registry, dict):
        return ["shared extension contract and registry must be mappings"]
    if contract.get("id") != extension_id:
        errors.append(f"shared extension contract id must be {extension_id!r}")

    installed = registry.get("installed", [])
    if not isinstance(installed, list):
        return [f"{registry_path}: installed must be a list"]
    registered = [
        item.get("id") if isinstance(item, dict) else item
        for item in installed
    ]
    is_registered = extension_id in registered
    status = contract.get("status")
    enabled = contract.get("enabled")

    if status == "external":
        if enabled is not False:
            errors.append("external sintera-sdd contract must set enabled: false")
        if is_registered:
            errors.append("external sintera-sdd must not appear in the installed registry")
    elif status == "installed":
        if enabled is not True:
            errors.append("installed sintera-sdd contract must set enabled: true")
        if not is_registered:
            errors.append("installed sintera-sdd is missing from the registry")
        for field in ("source", "version", "integrity", "specKitCompatibility"):
            if not isinstance(contract.get(field), str) or not contract[field].strip():
                errors.append(f"installed sintera-sdd requires nonempty {field}")
    else:
        errors.append("sintera-sdd status must be 'external' or 'installed'")
    return errors


def _validate_brand_asset(root: Path, relative: str, manifest: dict) -> list[str]:
    path = root / relative
    errors: list[str] = []
    if not _within_root(root, relative):
        return [f"brand asset escapes repository root: {relative}"]
    if not path.is_file():
        return [f"missing required brand asset: {relative}"]
    if path.stat().st_size == 0:
        return [f"required brand asset is empty: {relative}"]

    if relative.endswith(".svg"):
        try:
            element = ET.parse(path).getroot()
            if element.tag.rsplit("}", 1)[-1] != "svg":
                errors.append(f"brand asset root element is not SVG: {relative}")
        except (ET.ParseError, OSError, UnicodeError) as error:
            errors.append(f"invalid SVG {relative}: {error}")
    elif relative.endswith(".png"):
        try:
            with path.open("rb") as stream:
                header = stream.read(24)
            if len(header) != 24 or header[:8] != b"\x89PNG\r\n\x1a\n" or header[12:16] != b"IHDR":
                errors.append(f"invalid PNG header: {relative}")
            else:
                width, height = struct.unpack(">II", header[16:24])
                brand = manifest.get("brand", {})
                expected = (brand.get("avatarWidth"), brand.get("avatarHeight"))
                if (width, height) != expected:
                    errors.append(
                        f"invalid PNG dimensions for {relative}: {width}x{height}; "
                        f"expected {expected[0]}x{expected[1]}"
                    )
        except OSError as error:
            errors.append(f"cannot read PNG {relative}: {error}")
    else:
        errors.append(f"unsupported required brand asset format: {relative}")
    return errors


def validate(root: Path) -> list[str]:
    """Return all validation errors; an empty list means the checkout is valid."""
    root = root.resolve()
    config_path = root / ".specify" / "validation.yml"
    try:
        config = _load_yaml(config_path)
    except (OSError, UnicodeError, yaml.YAMLError) as error:
        return [f"cannot load {config_path}: {error}"]
    if not isinstance(config, dict) or config.get("schemaVersion") != 1:
        return [".specify/validation.yml must be a mapping with schemaVersion: 1"]

    errors: list[str] = []
    for relative in config.get("requiredArtifacts", []):
        if not isinstance(relative, str) or not _within_root(root, relative):
            errors.append(f"invalid required artifact path: {relative!r}")
        elif not (root / relative).is_file():
            errors.append(f"missing required SDD artifact: {relative}")
        elif (root / relative).stat().st_size == 0:
            errors.append(f"required SDD artifact is empty: {relative}")
    for relative in config.get("requiredDirectories", []):
        if not isinstance(relative, str) or not _within_root(root, relative):
            errors.append(f"invalid required directory path: {relative!r}")
        elif not (root / relative).is_dir():
            errors.append(f"missing required SDD directory: {relative}")

    architecture = config.get("architecture", {})
    manifest_path = architecture.get("manifest")
    schema_path = architecture.get("schema")
    if not isinstance(manifest_path, str) or not isinstance(schema_path, str):
        return errors + ["architecture manifest and schema paths must be strings"]
    try:
        manifest = _load_yaml(root / manifest_path)
    except (OSError, UnicodeError, yaml.YAMLError) as error:
        return errors + [f"cannot parse architecture manifest {manifest_path}: {error}"]
    try:
        with (root / schema_path).open(encoding="utf-8") as stream:
            schema = json.load(stream)
        Draft202012Validator.check_schema(schema)
    except (OSError, UnicodeError, json.JSONDecodeError) as error:
        return errors + [f"cannot load architecture schema {schema_path}: {error}"]
    except Exception as error:
        return errors + [f"invalid architecture schema {schema_path}: {error}"]

    validator = Draft202012Validator(schema)
    for error in sorted(validator.iter_errors(manifest), key=lambda item: list(item.absolute_path)):
        location = "/".join(str(part) for part in error.absolute_path) or "<root>"
        errors.append(f"architecture schema violation at {location}: {error.message}")
    if not isinstance(manifest, dict):
        return errors

    modules = manifest.get("modules", [])
    module_paths = {
        module.get("path") for module in modules if isinstance(module, dict)
    } if isinstance(modules, list) else set()
    for required in architecture.get("requiredPaths", []):
        if required not in module_paths:
            errors.append(f"architecture manifest does not declare required path: {required}")

    configured_assets = config.get("requiredBrandAssets", [])
    manifest_assets = manifest.get("brand", {}).get("requiredAssets", []) if isinstance(manifest.get("brand"), dict) else []
    if not isinstance(configured_assets, list) or not all(isinstance(item, str) for item in configured_assets):
        errors.append("requiredBrandAssets must be a list of paths")
        configured_assets = []
    if set(configured_assets) != set(manifest_assets):
        errors.append("required brand assets differ between .specify/validation.yml and architecture.yaml")
    for relative in configured_assets:
        errors.extend(_validate_brand_asset(root, relative, manifest))

    errors.extend(_validate_extension(root, config))
    return errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--root",
        type=Path,
        default=Path(__file__).resolve().parent.parent,
        help="repository root (defaults to the script's parent directory)",
    )
    args = parser.parse_args(argv)
    if not args.root.is_dir():
        print(f"ERROR: repository root is not a directory: {args.root}", file=sys.stderr)
        return 1

    errors = validate(args.root)
    if errors:
        for error in errors:
            print(f"ERROR: {error}", file=sys.stderr)
        print(f"SDD validation failed with {len(errors)} error(s).", file=sys.stderr)
        return 1

    config = _load_yaml(args.root.resolve() / ".specify" / "validation.yml")
    print(
        "SDD validation passed: "
        f"{len(config['requiredArtifacts'])} required artifacts, "
        f"{len(config['requiredBrandAssets'])} brand assets, and architecture schema v1."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
