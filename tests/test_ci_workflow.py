"""Regression tests for the site pull request quality gate (FR-012)."""

from __future__ import annotations

import itertools
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

import yaml


ROOT = Path(__file__).resolve().parents[1]
WORKFLOW_PATH = ROOT / ".github" / "workflows" / "ci.yml"
DOCS_PATH = ROOT / "docs" / "ci.md"

CHECKOUT = "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1"
SETUP_NODE = "actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce"
UPLOAD_ARTIFACT = "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9"
SETUP_UV = "astral-sh/setup-uv@36300bab3f61b84e19f32b6bd26b7897f3c7e951"
UV_SHA256 = "0bfe1e1319fcf977189b2cae1e39de6525f9412714a580b5c6d209d03e7dceab"


class PullRequestWorkflowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.workflow_text = WORKFLOW_PATH.read_text(encoding="utf-8")
        cls.workflow = yaml.safe_load(cls.workflow_text)
        cls.jobs = cls.workflow["jobs"]

    def steps(self, job: str) -> list[dict]:
        return self.jobs[job]["steps"]

    def step_with_id(self, job: str, step_id: str) -> dict:
        return next(step for step in self.steps(job) if step.get("id") == step_id)

    def test_trigger_concurrency_and_least_privilege(self) -> None:
        # PyYAML's YAML 1.1 SafeLoader decodes an unquoted `on` key as boolean True.
        triggers = self.workflow.get("on", self.workflow.get(True))
        self.assertEqual(
            {"opened", "synchronize", "reopened", "ready_for_review"},
            set(triggers["pull_request"]["types"]),
        )
        self.assertEqual(["main"], triggers["push"]["branches"])
        self.assertEqual({"contents": "read"}, self.workflow["permissions"])
        self.assertNotIn("pull_request_target", self.workflow_text)
        self.assertNotIn("${{ secrets.", self.workflow_text)
        self.assertTrue(self.workflow["concurrency"]["cancel-in-progress"])
        self.assertIn("github.event.pull_request.number", self.workflow["concurrency"]["group"])
        self.assertIn("github.event_name", self.workflow["concurrency"]["group"])
        self.assertIn("github.ref_name", self.workflow["concurrency"]["group"])

        for job in ("site", "sdd"):
            self.assertEqual("ubuntu-24.04", self.jobs[job]["runs-on"])
            self.assertLessEqual(self.jobs[job]["timeout-minutes"], 30)
            checkout = next(step for step in self.steps(job) if step.get("uses") == CHECKOUT)
            self.assertIs(checkout["with"]["persist-credentials"], False)

    def test_all_actions_use_reviewed_immutable_commits(self) -> None:
        used = {
            step["uses"]
            for job in self.jobs.values()
            for step in job.get("steps", [])
            if "uses" in step
        }
        self.assertEqual({CHECKOUT, SETUP_NODE, UPLOAD_ARTIFACT, SETUP_UV}, used)

    def test_site_job_uses_locked_tooling_and_all_quality_gates(self) -> None:
        self.assertEqual("24.24.0", (ROOT / ".nvmrc").read_text(encoding="utf-8").strip())
        setup = next(step for step in self.steps("site") if step.get("uses") == SETUP_NODE)
        self.assertEqual(".nvmrc", setup["with"]["node-version-file"])
        self.assertEqual("npm", setup["with"]["cache"])
        self.assertEqual("package-lock.json", setup["with"]["cache-dependency-path"])

        commands = "\n".join(step.get("run", "") for step in self.steps("site"))
        for command in (
            "npm install --global npm@11.21.3 --no-audit --no-fund",
            'test "$(npm --version)" = "11.21.3"',
            "npm ci",
            "npm run format:check",
            "npm run lint",
            "npm run typecheck",
            "npm test",
            "npm run build",
            "npm run check:site",
            "npx playwright install --with-deps chromium",
            "npm run test:shell",
        ):
            self.assertIn(command, commands)

    def test_sdd_job_uses_pinned_bootstrap_and_negative_tests(self) -> None:
        setup = next(step for step in self.steps("sdd") if step.get("uses") == SETUP_UV)
        self.assertEqual("0.13.15", setup["with"]["version"])
        self.assertEqual("3.11.14", setup["with"]["python-version"])
        self.assertEqual("true", setup["with"]["require-checksums"])
        self.assertEqual(UV_SHA256, setup["with"]["checksum"])
        self.assertEqual("true", setup["with"]["enable-cache"])
        self.assertEqual("scripts/validate-sdd.sh", setup["with"]["cache-dependency-glob"])

        commands = "\n".join(step.get("run", "") for step in self.steps("sdd"))
        self.assertIn("./scripts/validate-sdd.sh", commands)
        self.assertIn("uv run --no-project", commands)
        self.assertIn("--with 'PyYAML==6.0.5'", commands)
        self.assertIn("--with 'jsonschema==4.26.0'", commands)
        self.assertIn("python3 -m unittest discover -s tests -v", commands)

    def test_artifact_is_complete_and_tied_to_the_tested_revision(self) -> None:
        upload = self.step_with_id("site", "upload")
        self.assertEqual(UPLOAD_ARTIFACT, upload["uses"])
        self.assertEqual("success()", upload["if"])
        self.assertEqual("site-dist-${{ github.sha }}", upload["with"]["name"])
        self.assertEqual("dist/", upload["with"]["path"])
        self.assertEqual("error", upload["with"]["if-no-files-found"])
        self.assertEqual(7, upload["with"]["retention-days"])
        self.assertIs(upload["with"]["include-hidden-files"], True)

        build_index = self.steps("site").index(self.step_with_id("site", "build"))
        static_index = self.steps("site").index(self.step_with_id("site", "static"))
        upload_index = self.steps("site").index(upload)
        self.assertGreater(upload_index, static_index)
        self.assertGreater(static_index, build_index)

    def test_job_summaries_expose_failures_and_revision(self) -> None:
        for job, step_id in (("site", "summary"), ("sdd", "summary")):
            summary = self.step_with_id(job, step_id)
            self.assertIn("always()", summary["if"])
            self.assertIn("GITHUB_STEP_SUMMARY", summary["run"])
            self.assertIn("PR_HEAD", summary["run"])
            self.assertIn("BUILD_REVISION", summary["run"])
            self.assertEqual(
                "${{ github.event_name == 'pull_request' && github.event.pull_request.head.sha || github.sha }}",
                summary["env"]["PR_HEAD"],
            )
            self.assertEqual("${{ github.sha }}", summary["env"]["BUILD_REVISION"])

        site_summary = self.step_with_id("site", "summary")
        for result in (
            "FORMAT_RESULT",
            "LINT_RESULT",
            "TYPES_RESULT",
            "UNIT_RESULT",
            "BUILD_RESULT",
            "STATIC_RESULT",
            "BROWSER_RESULT",
            "UPLOAD_RESULT",
        ):
            self.assertIn(result, site_summary["run"])
        self.assertIn("ARTIFACT_URL", site_summary["run"])

    def test_aggregate_summary_fails_closed_for_every_result_combination(self) -> None:
        aggregate = self.jobs["required"]
        self.assertEqual("Required PR checks", aggregate["name"])
        self.assertEqual({"site", "sdd"}, set(aggregate["needs"]))
        self.assertEqual("always()", aggregate["if"])
        self.assertEqual(
            "${{ github.event_name == 'pull_request' && github.event.pull_request.head.sha || github.sha }}",
            aggregate["steps"][0]["env"]["PR_HEAD"],
        )
        script = aggregate["steps"][0]["run"]

        with tempfile.TemporaryDirectory() as directory:
            summary_path = Path(directory) / "summary.md"
            for site_result, sdd_result in itertools.product(
                ("success", "failure", "cancelled", "skipped"), repeat=2
            ):
                with self.subTest(site=site_result, sdd=sdd_result):
                    summary_path.write_text("", encoding="utf-8")
                    completed = subprocess.run(
                        ["bash", "-c", script],
                        check=False,
                        env={
                            **os.environ,
                            "SITE_RESULT": site_result,
                            "SDD_RESULT": sdd_result,
                            "PR_HEAD": "0" * 40,
                            "BUILD_REVISION": "1" * 40,
                            "RUN_URL": "https://example.invalid/run",
                            "GITHUB_STEP_SUMMARY": str(summary_path),
                        },
                        capture_output=True,
                        text=True,
                    )
                    expected = 0 if site_result == sdd_result == "success" else 1
                    self.assertEqual(expected, completed.returncode, completed.stdout + completed.stderr)
                    summary = summary_path.read_text(encoding="utf-8")
                    self.assertIn("Required PR checks", summary)
                    self.assertIn(site_result, summary)
                    self.assertIn(sdd_result, summary)

    def test_documentation_describes_reproduction_artifact_and_enforcement(self) -> None:
        documentation = DOCS_PATH.read_text(encoding="utf-8")
        for required in (
            "Required PR checks",
            "site-dist-",
            "npm ci",
            "npm run typecheck",
            "npm run check:site",
            "npm run test:shell",
            "./scripts/validate-sdd.sh",
            "provider credentials",
            "pushes to `main`",
        ):
            self.assertIn(required, documentation)


if __name__ == "__main__":
    unittest.main()
