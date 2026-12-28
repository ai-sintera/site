"""Regression tests for protected green-main production deployment (FR-010)."""

from __future__ import annotations

from pathlib import Path
import re
import unittest

import yaml


ROOT = Path(__file__).resolve().parents[1]
WORKFLOW_PATH = ROOT / ".github" / "workflows" / "deploy.yml"
DOCS_PATH = ROOT / "docs" / "release.md"
ADR_PATH = ROOT / "specs" / "001-site" / "decisions" / "ADR-004.md"

CHECKOUT = "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1"
SETUP_NODE = "actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce"
UPLOAD_ARTIFACT = "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9"
DOWNLOAD_ARTIFACT = "actions/download-artifact@3e5f45b2cfb9172054b4087a40e8e0b5a5461e7c"
WRANGLER_ACTION = "cloudflare/wrangler-action@953926a2e2182532811c01a25e53647d93bf07c0"


class ProductionWorkflowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.workflow_text = WORKFLOW_PATH.read_text(encoding="utf-8")
        cls.workflow = yaml.safe_load(cls.workflow_text)
        cls.jobs = cls.workflow["jobs"]

    def steps(self, job: str) -> list[dict]:
        return self.jobs[job]["steps"]

    def step_with_id(self, job: str, step_id: str) -> dict:
        return next(step for step in self.steps(job) if step.get("id") == step_id)

    def test_triggers_accept_only_completed_main_ci_and_explicit_operations(self) -> None:
        triggers = self.workflow.get("on", self.workflow.get(True))
        self.assertEqual({"Pull Request CI"}, set(triggers["workflow_run"]["workflows"]))
        self.assertEqual(["completed"], triggers["workflow_run"]["types"])
        self.assertEqual(["main"], triggers["workflow_run"]["branches"])
        inputs = triggers["workflow_dispatch"]["inputs"]
        self.assertEqual({"deploy", "rollback"}, set(inputs["operation"]["options"]))
        self.assertIn("run_id", inputs)
        self.assertIn("target_deployment_id", inputs)
        self.assertNotIn("pull_request", triggers)
        self.assertNotIn("pull_request_target", self.workflow_text)
        self.assertNotIn("schedule", triggers)
        self.assertEqual({"contents": "read"}, self.workflow["permissions"])

    def test_job_permissions_and_environment_are_fail_closed(self) -> None:
        self.assertEqual({"contents": "read", "actions": "read"}, self.jobs["resolve"]["permissions"])
        self.assertEqual({"contents": "read", "actions": "read"}, self.jobs["prepare"]["permissions"])
        self.assertEqual({"contents": "read", "actions": "read"}, self.jobs["publish"]["permissions"])
        self.assertEqual({"contents": "read"}, self.jobs["rollback"]["permissions"])
        for job_name in ("publish", "rollback"):
            job = self.jobs[job_name]
            self.assertEqual("production", job["environment"]["name"])
            self.assertEqual("${{ vars.PRODUCTION_URL }}", job["environment"]["url"])
            self.assertEqual("site-production", job["concurrency"]["group"])
            self.assertFalse(job["concurrency"]["cancel-in-progress"])
        for job_name in ("resolve", "prepare"):
            self.assertNotIn("environment", self.jobs[job_name])
        for job in self.jobs.values():
            self.assertNotIn("id-token", job["permissions"])
            self.assertNotIn("pages", job["permissions"])
            self.assertNotIn("deployments", job["permissions"])
            self.assertLessEqual(job["timeout-minutes"], 30)
        for job_name in ("resolve", "prepare"):
            job_text = yaml.safe_dump(self.jobs[job_name])
            self.assertNotIn("secrets.", job_text)
            self.assertNotIn("CLOUDFLARE_API_TOKEN", job_text)

    def test_all_actions_use_reviewed_immutable_commits(self) -> None:
        used = {
            step["uses"]
            for job in self.jobs.values()
            for step in job.get("steps", [])
            if "uses" in step
        }
        self.assertEqual(
            {CHECKOUT, SETUP_NODE, UPLOAD_ARTIFACT, DOWNLOAD_ARTIFACT, WRANGLER_ACTION},
            used,
        )
        for action in used:
            self.assertRegex(action.split("@")[1], re.compile(r"^[0-9a-f]{40}$"))

    def test_resolver_and_preparation_bind_the_same_immutable_run(self) -> None:
        resolve = self.step_with_id("resolve", "resolve")
        self.assertIn("node deploy/resolve-production.mjs", resolve["run"])
        for variable in ("GITHUB_TOKEN", "INPUT_RUN_ID", "INPUT_OPERATION"):
            self.assertIn(variable, resolve["env"])
        prepare_download = self.step_with_id("prepare", "download")
        self.assertEqual(DOWNLOAD_ARTIFACT, prepare_download["uses"])
        self.assertEqual("${{ needs.resolve.outputs.artifact_id }}", prepare_download["with"]["artifact-ids"])
        self.assertEqual("${{ needs.resolve.outputs.run_id }}", prepare_download["with"]["run-id"])
        self.assertEqual("${{ github.repository }}", prepare_download["with"]["repository"])
        self.assertEqual("${{ github.token }}", prepare_download["with"]["github-token"])
        self.assertEqual("error", prepare_download["with"]["digest-mismatch"])
        prepare = self.step_with_id("prepare", "prepare")
        self.assertIn("node deploy/prepare-production.mjs", prepare["run"])
        upload = self.step_with_id("prepare", "upload")
        self.assertEqual(UPLOAD_ARTIFACT, upload["uses"])
        self.assertEqual(1, upload["with"]["retention-days"])
        self.assertEqual("error", upload["with"]["if-no-files-found"])
        self.assertIn("site-production-", upload["with"]["name"])
        self.assertNotIn("npm run build", self.workflow_text)
        for job_name in ("resolve", "prepare"):
            for step in self.steps(job_name):
                if step.get("uses") == CHECKOUT:
                    self.assertIs(step["with"]["persist-credentials"], False)

    def test_publish_rechecks_main_after_approval_and_uses_locked_provider(self) -> None:
        steps = self.steps("publish")
        recheck = self.step_with_id("publish", "recheck_main")
        finalize = self.step_with_id("publish", "finalize")
        capture = self.step_with_id("publish", "capture_previous")
        deploy = self.step_with_id("publish", "deploy")
        provider_verify = self.step_with_id("publish", "verify_provider")
        public_verify = self.step_with_id("publish", "verify_public")
        self.assertIn("git fetch --no-tags origin main", recheck["run"])
        self.assertIn("refs/remotes/origin/main", recheck["run"])
        self.assertIn("SOURCE_REVISION", recheck["run"])
        self.assertIn("node deploy/finalize-production.mjs", finalize["run"])
        self.assertIn("node deploy/production-provider.mjs", capture["run"])
        self.assertEqual("capture", capture["env"]["PROVIDER_OPERATION"])
        self.assertEqual(WRANGLER_ACTION, deploy["uses"])
        self.assertEqual("${{ secrets.CLOUDFLARE_API_TOKEN }}", deploy["with"]["apiToken"])
        self.assertEqual("${{ secrets.CLOUDFLARE_ACCOUNT_ID }}", deploy["with"]["accountId"])
        self.assertEqual("4.177.0", deploy["with"]["wranglerVersion"])
        self.assertEqual("npm", deploy["with"]["packageManager"])
        self.assertNotIn("gitHubToken", deploy["with"])
        for argument in ("pages deploy", "--branch=main", "--commit-hash", "--commit-dirty=false"):
            self.assertIn(argument, deploy["with"]["command"])
        self.assertIn("vars.CLOUDFLARE_PROJECT_NAME", deploy["with"]["command"])
        self.assertIn("verify", provider_verify["env"]["PROVIDER_OPERATION"])
        self.assertIn("node deploy/verify-public-release.mjs", public_verify["run"])
        self.assertEqual("${{ vars.PRODUCTION_URL }}", public_verify["env"]["PRODUCTION_URL"])
        ordered_ids = [
            steps.index(recheck),
            steps.index(finalize),
            steps.index(capture),
            steps.index(deploy),
            steps.index(provider_verify),
            steps.index(public_verify),
        ]
        self.assertEqual(sorted(ordered_ids), ordered_ids)
        commands = "\n".join(step.get("run", "") for step in steps)
        self.assertIn("npx playwright install --with-deps chromium", commands)
        self.assertIn("npm run test:preview", commands)
        self.assertIn("PREVIOUS_DEPLOYMENT_ID", self.step_with_id("publish", "summary")["run"])

    def test_publish_downloads_only_the_validated_handoff(self) -> None:
        download = self.step_with_id("publish", "download")
        self.assertEqual(DOWNLOAD_ARTIFACT, download["uses"])
        self.assertEqual("${{ needs.prepare.outputs.handoff_artifact_id }}", download["with"]["artifact-ids"])
        self.assertEqual("error", download["with"]["digest-mismatch"])
        self.assertNotIn("run-id", download["with"])
        finalize = self.step_with_id("publish", "finalize")
        for variable in (
            "SOURCE_REVISION",
            "ARTIFACT_ID",
            "ARTIFACT_DIGEST",
            "ARTIFACT_TREE_SHA256",
            "BUILT_AT_UTC",
        ):
            self.assertIn(variable, finalize["env"])

    def test_rollback_is_explicit_idempotent_and_publicly_verified(self) -> None:
        rollback_job = self.jobs["rollback"]
        self.assertIn("inputs.operation == 'rollback'", rollback_job["if"])
        self.assertIn("workflow_dispatch", rollback_job["if"])
        rollback = self.step_with_id("rollback", "rollback")
        self.assertIn("node deploy/rollback-production.mjs", rollback["run"])
        for variable in (
            "CLOUDFLARE_API_TOKEN",
            "CLOUDFLARE_ACCOUNT_ID",
            "CLOUDFLARE_PROJECT_NAME",
            "TARGET_DEPLOYMENT_ID",
        ):
            self.assertIn(variable, rollback["env"])
        self.assertEqual("${{ secrets.CLOUDFLARE_API_TOKEN }}", rollback["env"]["CLOUDFLARE_API_TOKEN"])
        self.assertEqual("${{ inputs.target_deployment_id }}", rollback["env"]["TARGET_DEPLOYMENT_ID"])
        public_verify = self.step_with_id("rollback", "verify_public")
        self.assertIn("node deploy/verify-public-release.mjs", public_verify["run"])
        for variable in (
            "EXPECTED_SOURCE_REVISION",
            "EXPECTED_ARTIFACT_SHA256",
            "EXPECTED_ARTIFACT_TREE_SHA256",
            "EXPECTED_BUILT_AT_UTC",
            "EXPECTED_DEPLOYED_AT_UTC",
        ):
            self.assertIn(variable, public_verify["env"])
        commands = "\n".join(step.get("run", "") for step in self.steps("rollback"))
        self.assertIn("npm run test:preview", commands)
        self.assertNotIn("wrangler-action", yaml.safe_dump(rollback_job))

    def test_environment_and_release_documentation_cover_live_limits(self) -> None:
        documentation = DOCS_PATH.read_text(encoding="utf-8")
        for required in (
            "Cloudflare Pages",
            "production",
            "Required reviewers",
            "CLOUDFLARE_API_TOKEN",
            "CLOUDFLARE_ACCOUNT_ID",
            "CLOUDFLARE_PROJECT_NAME",
            "PRODUCTION_URL",
            "release.json",
            "rollback",
            "not-run",
            "explicit authorization",
        ):
            self.assertIn(required, documentation)
        adr = ADR_PATH.read_text(encoding="utf-8")
        for required in ("gh-pages", "idempotent", "canonical", "workflow_run", "latest 100"):
            self.assertIn(required, adr)


if __name__ == "__main__":
    unittest.main()
