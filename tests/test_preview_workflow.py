"""Regression tests for artifact-bound, preview-only deployment (FR-009)."""

from __future__ import annotations

from pathlib import Path
import re
import unittest

import yaml


ROOT = Path(__file__).resolve().parents[1]
WORKFLOW_PATH = ROOT / ".github" / "workflows" / "preview.yml"
DOCS_PATH = ROOT / "docs" / "previews.md"
ADR_PATH = ROOT / "specs" / "001-site" / "decisions" / "ADR-003.md"

CHECKOUT = "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1"
SETUP_NODE = "actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce"
UPLOAD_ARTIFACT = "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9"
DOWNLOAD_ARTIFACT = "actions/download-artifact@3e5f45b2cfb9172054b4087a40e8e0b5a5461e7c"


class PreviewWorkflowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.workflow_text = WORKFLOW_PATH.read_text(encoding="utf-8")
        cls.workflow = yaml.safe_load(cls.workflow_text)
        cls.jobs = cls.workflow["jobs"]

    def steps(self, job: str) -> list[dict]:
        return self.jobs[job]["steps"]

    def step_with_id(self, job: str, step_id: str) -> dict:
        return next(step for step in self.steps(job) if step.get("id") == step_id)

    def test_triggers_never_execute_untrusted_pr_source_with_write_access(self) -> None:
        triggers = self.workflow.get("on", self.workflow.get(True))
        self.assertEqual({"Pull Request CI"}, set(triggers["workflow_run"]["workflows"]))
        self.assertEqual(["completed"], triggers["workflow_run"]["types"])
        self.assertIn(
            "github.event.workflow_run.event == 'pull_request'",
            self.jobs["resolve"]["if"],
        )
        self.assertEqual(["closed"], triggers["pull_request"]["types"])
        self.assertIn("workflow_dispatch", triggers)
        self.assertIn("schedule", triggers)
        self.assertNotIn("pull_request_target", self.workflow_text)
        self.assertNotIn("${{ secrets.", self.workflow_text)
        self.assertIn("== 'success'", self.jobs["resolve"]["if"])

    def test_job_permissions_separate_read_prepare_publish_report_and_cleanup(self) -> None:
        self.assertEqual({"contents": "read"}, self.workflow["permissions"])
        self.assertEqual(
            {"contents": "read", "actions": "read", "checks": "write", "pull-requests": "read"},
            self.jobs["resolve"]["permissions"],
        )
        self.assertEqual(
            {"contents": "read", "actions": "read"}, self.jobs["prepare"]["permissions"]
        )
        self.assertEqual(
            {"contents": "write", "actions": "read", "pull-requests": "read"},
            self.jobs["publish"]["permissions"],
        )
        self.assertEqual(
            {"contents": "read", "checks": "write", "pull-requests": "write"},
            self.jobs["report"]["permissions"],
        )
        self.assertEqual(
            {"contents": "write", "pull-requests": "read"},
            self.jobs["cleanup"]["permissions"],
        )
        for job in self.jobs.values():
            self.assertNotIn("id-token", job["permissions"])
            self.assertNotIn("pages", job["permissions"])
            self.assertLessEqual(job["timeout-minutes"], 20)

    def test_all_actions_use_reviewed_immutable_commits(self) -> None:
        used = {
            step["uses"]
            for job in self.jobs.values()
            for step in job.get("steps", [])
            if "uses" in step
        }
        self.assertEqual({CHECKOUT, SETUP_NODE, UPLOAD_ARTIFACT, DOWNLOAD_ARTIFACT}, used)
        for action in used:
            self.assertRegex(action.split("@")[1], re.compile(r"^[0-9a-f]{40}$"))

    def test_preparation_downloads_the_exact_resolved_artifact(self) -> None:
        download = self.step_with_id("prepare", "download")
        self.assertEqual(DOWNLOAD_ARTIFACT, download["uses"])
        self.assertEqual("${{ needs.resolve.outputs.artifact_id }}", download["with"]["artifact-ids"])
        self.assertEqual("${{ needs.resolve.outputs.run_id }}", download["with"]["run-id"])
        self.assertEqual("${{ github.repository }}", download["with"]["repository"])
        self.assertEqual("${{ github.token }}", download["with"]["github-token"])
        self.assertEqual("error", download["with"]["digest-mismatch"])

        prepare = self.step_with_id("prepare", "prepare")
        for variable in (
            "PR_HEAD_SHA",
            "BUILD_SHA",
            "ARTIFACT_ID",
            "ARTIFACT_DIGEST",
            "BUILT_AT_UTC",
            "SOURCE_DIRECTORY",
            "OUTPUT_DIRECTORY",
        ):
            self.assertIn(variable, prepare["env"])
        self.assertIn("node deploy/prepare-preview.mjs", prepare["run"])
        upload = self.step_with_id("prepare", "upload")
        self.assertEqual(UPLOAD_ARTIFACT, upload["uses"])
        self.assertEqual(1, upload["with"]["retention-days"])
        self.assertEqual("error", upload["with"]["if-no-files-found"])

    def test_publisher_is_limited_to_gh_pages_and_numeric_pr_directory(self) -> None:
        checkout = self.step_with_id("publish", "checkout_pages")
        self.assertEqual("gh-pages", checkout["with"]["ref"])
        self.assertIs(checkout["with"]["persist-credentials"], True)
        self.assertEqual("preview", self.jobs["publish"]["environment"]["name"])
        self.assertIn("needs.resolve.outputs.preview_url", self.jobs["publish"]["environment"]["url"])
        self.assertEqual("site-preview-pages-write", self.jobs["publish"]["concurrency"]["group"])
        self.assertFalse(self.jobs["publish"]["concurrency"]["cancel-in-progress"])

        commands = "\n".join(step.get("run", "") for step in self.steps("publish"))
        self.assertIn("HEAD:refs/heads/gh-pages", commands)
        self.assertNotIn("HEAD:refs/heads/main", commands)
        self.assertIn("previews/pr-${PR_NUMBER}", commands)
        self.assertIn("git -C pages diff --cached --quiet", commands)
        self.assertIn("preview.json", commands)
        self.assertIn("test -f pages/.nojekyll", commands)
        self.assertIn("PR_HEAD_SHA", commands)

    def test_only_publish_and_cleanup_persist_git_credentials(self) -> None:
        for job_name in ("resolve", "prepare", "report", "cleanup"):
            for step in self.steps(job_name):
                if step.get("uses") == CHECKOUT and step.get("with", {}).get("ref") != "gh-pages":
                    self.assertIs(step["with"]["persist-credentials"], False)
        cleanup_checkout = self.step_with_id("cleanup", "checkout_pages")
        self.assertEqual("gh-pages", cleanup_checkout["with"]["ref"])
        self.assertIs(cleanup_checkout["with"]["persist-credentials"], True)

    def test_reporting_runs_after_failures_and_targets_the_pr_head(self) -> None:
        report = self.jobs["report"]
        self.assertIn("always()", report["if"])
        self.assertEqual({"resolve", "prepare", "publish"}, set(report["needs"]))
        step = self.step_with_id("report", "report")
        self.assertIn("node deploy/report-preview.mjs", step["run"])
        for variable in (
            "CHECK_RUN_ID",
            "PR_NUMBER",
            "PR_HEAD_SHA",
            "PREVIEW_URL",
            "PREPARE_RESULT",
            "PUBLISH_RESULT",
            "RUN_URL",
        ):
            self.assertIn(variable, step["env"])
        self.assertIn("Preview deployment", self.workflow_text)

    def test_cleanup_is_scheduled_manual_and_idempotent(self) -> None:
        cleanup = self.jobs["cleanup"]
        self.assertIn("pull_request", cleanup["if"])
        self.assertIn("schedule", cleanup["if"])
        self.assertIn("workflow_dispatch", cleanup["if"])
        self.assertEqual("site-preview-pages-write", cleanup["concurrency"]["group"])
        run = self.step_with_id("cleanup", "plan")["run"]
        self.assertIn("node deploy/cleanup-preview.mjs", run)
        commit = self.step_with_id("cleanup", "commit")
        self.assertIn("steps.plan.outputs.changed == 'true'", commit["if"])
        self.assertIn("HEAD:refs/heads/gh-pages", commit["run"])

    def test_documentation_and_adr_cover_provider_security_retention_and_limits(self) -> None:
        documentation = DOCS_PATH.read_text(encoding="utf-8")
        for required in (
            "gh-pages",
            "30 days",
            "workflow_dispatch",
            "workflow_run",
            "production",
            "Preview deployment",
            "preview.json",
            "one day",
            "Rollback",
        ):
            self.assertIn(required, documentation)
        adr = ADR_PATH.read_text(encoding="utf-8")
        self.assertIn("alpha", adr)
        self.assertIn("pull_request_target", adr)
        self.assertIn("must not", adr.lower())


if __name__ == "__main__":
    unittest.main()
