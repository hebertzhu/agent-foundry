"""End-to-end exports use temporary projects and never start a host client."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import catalog
import project
from install_pack import select

HOSTS = {
    "codex": ".agents/skills",
    "claude": ".claude/skills",
    "copilot": ".github/skills",
    "cursor": ".cursor/skills",
    "gemini-cli": ".gemini/skills",
}


class ExportTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name).resolve()
        self.root = self.base / "示例 project"
        self.skills = self.root / HOSTS["codex"]
        self.state = self.root / ".agent-foundry"

    def cli(self, script, *args, error=False):
        result = subprocess.run(
            [sys.executable, "-X", "utf8", str(ROOT / "scripts" / script), *map(str, args)],
            cwd=self.base, capture_output=True, encoding="utf-8", timeout=30,
        )
        if error:
            self.assertNotEqual(result.returncode, 0, result.stdout)
            self.assertNotIn("Traceback", result.stderr)
            return result.stderr
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout)

    def export(self, *args, host="codex", error=False):
        return self.cli("install_pack.py", "--host", host, "--target", self.root, *args, error=error)

    def undo(self, receipt, *args, error=False):
        return self.cli("rollback_install.py", "--receipt", receipt, *args, error=error)

    def original(self, name="brainstorming", content="original"):
        folder = self.skills / name
        folder.mkdir(exist_ok=True, parents=True)
        (folder / "SKILL.md").write_text(content, encoding="utf-8")
        (folder / "notes.txt").write_bytes(b"preserve\x00this")
        return folder

    def test_lists_match_editable_sources_without_creating_project(self):
        for label, expected in (("skills", catalog.skill_dirs("skills")), ("workflows", catalog.workflows()),
                                ("hosts", HOSTS), ("packs", catalog.packs())):
            entries = self.cli("install_pack.py", "--list-" + label)[label]
            self.assertEqual({r.get("name", r.get("id")) for r in entries}, set(expected))
        self.assertFalse(self.root.exists())

    def test_dry_run_resolves_aliases_and_deduplicates(self):
        plan = self.export("--workflow", "new-era", "--workflow", "agent-foundry",
                           "--pack", "engineering-workflow", "--skill", "brainstorming", "--dry-run")
        self.assertEqual(len(plan["actions"]), len(catalog.packs()["engineering-workflow"]["skills"]) + 1)
        self.assertEqual(plan["actions"][-1]["path"], ".agents/skills/agent-foundry")
        self.assertIsNone(plan["receipt"])
        self.assertFalse(self.root.exists())

    def test_unknown_selection_does_not_write(self):
        for args in [(), ("--pack", "missing"), ("--workflow", "benchmark-refresh"),
                     ("--skill", "../outside"), ("--skill", "sora")]:
            self.export(*args, error=True)
            self.assertFalse(self.root.exists())

    def test_missing_target_does_not_use_current_directory(self):
        self.cli("install_pack.py", "--host", "codex", "--skill", "brainstorming", error=True)
        self.assertFalse(any(self.base.iterdir()))

    def test_each_host_gets_complete_workflows_and_a_runnable_skill(self):
        for host, prefix in HOSTS.items():
            with self.subTest(host=host):
                result = self.export("--include-workflows", "--skill", "jupyter-notebook", host=host)
                folder = self.root / prefix
                for name in catalog.workflows():
                    self.assertEqual(project.digest(folder / name), project.digest(ROOT / "workflows" / name))
                    self.assertIn("SKILL.md", {p.name for p in (folder / name).iterdir()})
                self.assertTrue((folder / "agent-foundry/references/review.md").is_file())
                notebook = folder / "jupyter-notebook"
                output = self.base / f"{host}.ipynb"
                subprocess.run(
                    [sys.executable, "-X", "utf8", str(notebook / "scripts/new_notebook.py"),
                     "--title", "示例", "--kind", "tutorial", "--out", str(output)],
                    capture_output=True, check=True, timeout=30,
                )
                self.assertIn("示例", catalog.read_json(output)["cells"][0]["source"][0])
                self.undo(result["receipt"])
                self.assertFalse(any(folder.iterdir()))

    def test_every_pack_round_trips_on_every_layout(self):
        for host, prefix in HOSTS.items():
            for name, pack in catalog.packs().items():
                with self.subTest(host=host, pack=name):
                    plan = project.plan_install(self.root, host, select(name, [], [], False), False)
                    receipt = project.install(self.root, host, name, plan)
                    self.assertEqual({p.name for p in (self.root / prefix).iterdir()}, set(pack["skills"]))
                    for skill in pack["skills"]:
                        self.assertEqual(project.digest(self.root / prefix / skill),
                                         project.digest(ROOT / "skills" / skill))
                    project.rollback(receipt)
                    self.assertFalse(any((self.root / prefix).iterdir()))

    def test_redirected_output_with_non_unicode_locale(self):
        env = {"PYTHONIOENCODING": "cp1252"}
        with mock.patch.dict(os.environ, env):
            report = self.export("--workflow", "agent-foundry")
            self.assertEqual(Path(report["target"]), self.root)
            skills = self.cli("install_pack.py", "--list-skills")["skills"]
            self.assertRegex(skills[0]["description"], r"[\u4e00-\u9fff]")
            self.undo(report["receipt"])

    def test_export_omits_local_caches_and_hidden_configuration(self):
        folder = self.base / "source" / "skills" / "sample"
        folder.mkdir(parents=True)
        (folder / "SKILL.md").write_text('---\nname: sample\ndescription: "Test skill"\n---\nTest')
        (folder / ".env").write_text("example")
        (folder / "__pycache__").mkdir()
        (folder / "__pycache__" / "cached.pyc").write_bytes(b"cache")
        with mock.patch.object(project, "ROOT", folder.parents[1]):
            actions = project.plan_install(self.root, "codex", [("skills", "sample")], False)
            receipt = project.install(self.root, "codex", project.AD_HOC, actions)
            self.assertEqual({f.name for f in (self.skills / "sample").iterdir()}, {"SKILL.md"})
            project.rollback(receipt)

    def test_successive_replacements_keep_separate_originals(self):
        old = self.original(content="version zero")
        initial = project.digest(old)
        args = ("--skill", old.name, "--force")
        first = self.export(*args)["receipt"]
        new = project.digest(old)
        extra = old / "fresh.txt"
        extra.write_text("version one with user edits")
        edited = project.digest(old)
        second = self.export(*args)["receipt"]
        self.assertEqual(project.digest(old), new)
        self.undo(second)
        self.assertEqual(project.digest(old), edited)
        self.undo(first, error=True)
        extra.unlink()
        self.undo(first)
        self.assertEqual(project.digest(old), initial)

    def test_final_conflict_does_not_install_the_first_skill(self):
        old = self.original("systematic-debugging")
        before = project.digest(self.root)
        self.assertIn("Conflicting", self.export("--skill", "brainstorming", "--skill", old.name, error=True))
        self.assertEqual(project.digest(self.root), before)
        self.assertFalse(self.state.exists())

    def test_repeat_is_noop_and_overlapping_pack_is_preserved(self):
        first = self.export("--skill", "brainstorming")
        same = self.export("--skill", "brainstorming", "--force")
        self.assertIsNone(same["receipt"])
        self.assertEqual(same["actions"][0]["action"], "unchanged")
        second = self.export("--pack", "engineering-workflow")
        self.assertEqual(len(list((self.state / "receipts").glob("*.json"))), 2)
        self.undo(second["receipt"])
        self.assertEqual([p.name for p in self.skills.iterdir()], ["brainstorming"])
        self.undo(first["receipt"])

    def test_independent_exports_have_distinct_receipts(self):
        first = self.export("--skill", "brainstorming")["receipt"]
        second = self.export("--workflow", "agent-foundry")["receipt"]
        self.assertNotEqual(first, second)
        self.assertNotIn(str(self.base), Path(first).read_text(encoding="utf-8"))
        self.undo(first)
        self.assertTrue((self.skills / "agent-foundry").is_dir())
        self.undo(second)
        self.assertIn("already", self.undo(second, error=True))

    def test_force_restores_existing_content_and_dry_run_is_read_only(self):
        old = self.original()
        original = project.digest(old)
        args = ("--pack", "engineering-workflow", "--force")
        preview = self.export(*args, "--dry-run")
        self.assertIn("replace", [item["action"] for item in preview["actions"]])
        self.assertFalse(self.state.exists())
        report = self.export(*args)
        self.assertNotEqual(project.digest(old), original)
        before = project.digest(self.root)
        self.undo(report["receipt"], "--dry-run")
        self.assertEqual(project.digest(self.root), before)
        self.cli("rollback_install.py", "--target", self.root, "--host", "codex",
                 "--pack", "engineering-workflow")
        self.assertEqual(project.digest(old), original)
        self.assertEqual([p.name for p in self.skills.iterdir()], ["brainstorming"])

    def test_rollback_checks_every_destination_before_removing_anything(self):
        report = self.export("--pack", "engineering-workflow")
        (self.skills / "brainstorming/my-edits.md").write_text("keep")
        before = project.digest(self.root)
        self.assertIn("changed", self.undo(report["receipt"], error=True))
        self.assertEqual(before, project.digest(self.root))

    def test_missing_backup_preserves_installed_copy(self):
        self.original()
        receipt = self.export("--skill", "brainstorming", "--force")["receipt"]
        next((self.state / "transactions").rglob("notes.txt")).unlink()
        before = project.digest(self.root)
        self.assertIn("Backup", self.undo(receipt, error=True))
        self.assertEqual(before, project.digest(self.root))

    def test_receipt_cannot_choose_an_arbitrary_destination(self):
        receipt = Path(self.export("--workflow", "agent-foundry")["receipt"])
        other = self.base / "unrelated.txt"
        other.write_text("keep")
        data = catalog.read_json(receipt)
        data["actions"][0]["path"] = str(other)
        receipt.write_text(catalog.encode(data), encoding="utf-8")
        self.undo(receipt, error=True)
        self.assertEqual(other.read_text(), "keep")
        self.assertTrue((self.skills / "agent-foundry").is_dir())

    def test_does_not_follow_legacy_absolute_paths(self):
        legacy = self.state / "receipts/codex-engineering-workflow.json"
        legacy.parent.mkdir(parents=True)
        legacy.write_text('{"receipt_schema_version":2,"actions":[{"path":"somewhere"}]}')
        self.assertIn("legacy", self.undo(legacy, error=True))
        self.assertTrue(legacy.exists())

    def test_uses_receipt_location_after_project_move(self):
        self.original()
        receipt = Path(self.export("--force", "--skill", "brainstorming")["receipt"])
        moved = self.base / "moved"
        self.root.rename(moved)
        self.undo(moved / receipt.relative_to(self.root))
        self.assertEqual((moved / HOSTS["codex"] / "brainstorming/SKILL.md").read_text(), "original")
        self.assertFalse(self.root.exists())

    def test_preserves_legacy_and_unrelated_configuration(self):
        paths = ["AGENTS.md", ".codex/skills/brainstorming/SKILL.md", ".gemini/GEMINI.md",
                 ".cursor/rules/local.mdc", ".github/agents/role.agent.md", ".claude/commands/local.md"]
        for rel in paths:
            file = self.root / rel
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text("keep")
        for host in HOSTS:
            report = self.export("--workflow", "agent-foundry", "--force", host=host)
            self.undo(report["receipt"])
        for rel in paths:
            self.assertEqual((self.root / rel).read_text(), "keep")

    def test_rejects_unmanaged_folder_even_with_force(self):
        folder = self.skills / "brainstorming"
        folder.mkdir(parents=True)
        (folder / "other.txt").write_text("preserve")
        self.export("--skill", folder.name, "--force", error=True)
        self.assertEqual((folder / "other.txt").read_text(), "preserve")

    def test_link_to_outside_directory_is_refused(self):
        other = self.base / "elsewhere"
        self.root.mkdir()
        other.mkdir()
        link = self.root / ".agents"
        if os.name == "nt":
            # Windows junctions exercise reparse points without developer mode.
            subprocess.run([
                "powershell.exe", "-NoProfile", "-NonInteractive", "-Command",
                "$ErrorActionPreference='Stop'\n"
                "New-Item -ItemType Junction -Path $env:TEST_LINK -Target $env:TEST_OTHER | Out-Null",
            ], env={**os.environ, "TEST_LINK": str(link), "TEST_OTHER": str(other)}, check=True, timeout=30)
        else:
            link.symlink_to(other, target_is_directory=True)
        self.export("--pack", "engineering-workflow", "--force", error=True)
        self.assertFalse(any(other.iterdir()))

    def test_operation_lock_blocks_overlapping_writer(self):
        with project.exclusive(self.root):
            self.assertIn("progress", self.export("--skill", "brainstorming", error=True))
        self.assertFalse(self.skills.exists())

    def test_mid_install_error_reverses_prior_renames(self):
        existing = self.original()
        original = project.digest(existing)
        actions = project.plan_install(self.root, "codex", select("engineering-workflow", [], [], False), True)
        real_move = project._move

        def interrupted(src, dst):
            if dst.name == "systematic-debugging":
                raise OSError("simulated write failure")
            real_move(src, dst)

        with mock.patch.object(project, "_move", side_effect=interrupted):
            with self.assertRaisesRegex(OSError, "simulated"):
                project.install(self.root, "codex", "engineering-workflow", actions)
        self.assertEqual(project.digest(existing), original)
        self.assertFalse((self.skills / "systematic-debugging").exists())
        self.assertFalse(list(self.state.rglob("*.json")))

    def test_failed_receipt_write_reverses_install_and_rollback(self):
        folder = self.original()
        before = project.digest(folder)
        plan = project.plan_install(self.root, "codex", [("skills", folder.name)], True)
        with mock.patch.object(project, "write_receipt", side_effect=OSError("simulated")):
            with self.assertRaises(OSError):
                project.install(self.root, "codex", project.AD_HOC, plan)
        self.assertEqual(before, project.digest(folder))
        receipt = project.install(self.root, "codex", project.AD_HOC, plan)
        current = project.digest(self.root)
        with mock.patch.object(project, "write_receipt", side_effect=OSError("simulated")):
            with self.assertRaises(OSError):
                project.rollback(receipt)
        self.assertEqual(current, project.digest(self.root))
        project.rollback(receipt)
        self.assertEqual(before, project.digest(folder))


if __name__ == "__main__":
    unittest.main()
