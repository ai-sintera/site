from __future__ import annotations

import contextlib
import importlib.util
import io
from pathlib import Path
import shutil
import tempfile
import unittest

import yaml


REPOSITORY = Path(__file__).resolve().parent.parent
SPEC = importlib.util.spec_from_file_location("validate_sdd", REPOSITORY / "scripts" / "validate_sdd.py")
assert SPEC is not None and SPEC.loader is not None
validate_sdd = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(validate_sdd)


class ValidateSddTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary.name) / "site"
        self.root.mkdir()
        for directory in (".specify", "specs", "public", "docs"):
            shutil.copytree(REPOSITORY / directory, self.root / directory)

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def write_yaml(self, relative: str, value: object) -> None:
        (self.root / relative).write_text(yaml.safe_dump(value, sort_keys=False), encoding="utf-8")

    def read_yaml(self, relative: str) -> object:
        return yaml.safe_load((self.root / relative).read_text(encoding="utf-8"))

    def test_valid_checkout(self) -> None:
        self.assertEqual([], validate_sdd.validate(self.root))

    def test_missing_sdd_artifact_fails_cli(self) -> None:
        (self.root / "specs/001-site/spec.md").unlink()
        output = io.StringIO()
        with contextlib.redirect_stderr(output):
            result = validate_sdd.main(["--root", str(self.root)])
        self.assertEqual(1, result)
        self.assertIn("missing required SDD artifact: specs/001-site/spec.md", output.getvalue())

    def test_missing_brand_asset_fails(self) -> None:
        (self.root / "public/brand/png/site.png").unlink()
        errors = validate_sdd.validate(self.root)
        self.assertIn("missing required brand asset: public/brand/png/site.png", errors)

    def test_schema_invalid_manifest_fails(self) -> None:
        manifest = self.read_yaml("specs/001-site/architecture.yaml")
        del manifest["deployment"]
        self.write_yaml("specs/001-site/architecture.yaml", manifest)
        errors = validate_sdd.validate(self.root)
        self.assertTrue(any("'deployment' is a required property" in error for error in errors), errors)

    def test_unknown_requirement_id_fails(self) -> None:
        manifest = self.read_yaml("specs/001-site/architecture.yaml")
        manifest["requirements"].append("FR-013")
        self.write_yaml("specs/001-site/architecture.yaml", manifest)
        errors = validate_sdd.validate(self.root)
        self.assertTrue(any("'FR-013' does not match" in error for error in errors), errors)

    def test_missing_required_module_fails(self) -> None:
        manifest = self.read_yaml("specs/001-site/architecture.yaml")
        manifest["modules"] = [item for item in manifest["modules"] if item["path"] != "dist/"]
        self.write_yaml("specs/001-site/architecture.yaml", manifest)
        errors = validate_sdd.validate(self.root)
        self.assertIn("architecture manifest does not declare required path: dist/", errors)

    def test_external_extension_cannot_be_registered(self) -> None:
        registry = self.read_yaml(".specify/extensions.yml")
        registry["installed"] = ["sintera-sdd"]
        self.write_yaml(".specify/extensions.yml", registry)
        errors = validate_sdd.validate(self.root)
        self.assertIn("external sintera-sdd must not appear in the installed registry", errors)

    def test_invalid_png_dimensions_fail(self) -> None:
        path = self.root / "public/brand/png/site.png"
        data = bytearray(path.read_bytes())
        data[16:24] = (1).to_bytes(4, "big") + (1).to_bytes(4, "big")
        path.write_bytes(data)
        errors = validate_sdd.validate(self.root)
        self.assertTrue(any("invalid PNG dimensions for public/brand/png/site.png" in error for error in errors))

    def test_malformed_svg_fails(self) -> None:
        (self.root / "public/brand/site.svg").write_text("<svg>", encoding="utf-8")
        errors = validate_sdd.validate(self.root)
        self.assertTrue(any("invalid SVG public/brand/site.svg" in error for error in errors))

    def test_brand_inventory_drift_fails(self) -> None:
        manifest = self.read_yaml("specs/001-site/architecture.yaml")
        manifest["brand"]["requiredAssets"].remove("public/brand/core.svg")
        self.write_yaml("specs/001-site/architecture.yaml", manifest)
        errors = validate_sdd.validate(self.root)
        self.assertIn(
            "required brand assets differ between .specify/validation.yml and architecture.yaml",
            errors,
        )


if __name__ == "__main__":
    unittest.main()
