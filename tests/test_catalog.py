"""Ensure the published content, links and generated metadata agree."""
import json
import re
import sys
import unittest
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import catalog


class CatalogTests(unittest.TestCase):
    def test_generated_indexes_are_current(self):
        for relative, expected in catalog.build_indexes().items():
            with self.subTest(path=relative):
                contents = (ROOT / relative).read_text(encoding="utf-8")
                self.assertTrue(contents == expected, f"Run python scripts/catalog.py --write for {relative}")

    def test_pack_and_skill_indexes_agree_in_both_directions(self):
        skills = catalog.read_json(ROOT / "catalog/skills-catalog.json")["skills"]
        manifest = catalog.read_json(ROOT / "release/release-manifest.json")
        packs = catalog.packs()
        self.assertEqual(manifest["repo_version"], catalog.VERSION)
        self.assertEqual(manifest["skill_count"], len(skills))
        self.assertEqual({p["name"] for p in skills}, set(catalog.skill_dirs("skills")))
        for entry in skills:
            name = entry["name"]
            self.assertEqual(entry["packs"], [k for k, p in packs.items() if name in p["skills"]])
            self.assertTrue((ROOT / entry["public_path"]).is_file())
        for lang in ("", ".zh-CN"):
            readme = (ROOT / f"README{lang}.md").read_text(encoding="utf-8")
            for value in (len(skills), len(packs)):
                self.assertIn(str(value), readme)
            self.assertIn(catalog.VERSION, (ROOT / f"CHANGELOG{lang}.md").read_text(encoding="utf-8"))

    def test_skill_format_and_relative_resources(self):
        for section in ("skills", "workflows"):
            for name, folder in catalog.skill_dirs(section).items():
                with self.subTest(name=name):
                    fields = catalog.metadata(folder)
                    self.assertEqual(fields["name"], name)
                    self.assertIn("SKILL.md", {f.name for f in folder.iterdir()})
                    text = (folder / "SKILL.md").read_text(encoding="utf-8")
                    self.assertRegex(text, r"[\u4e00-\u9fff]")
                    self.assertRegex(text.split("---\n", 2)[2], "[a-zA-Z]{5,}")
                    for link in re.findall(r"`((?:assets|scripts|references|agents)/[^\s`]+)", text):
                        target = (folder / link).resolve()
                        self.assertTrue(target.is_relative_to(folder) and target.exists(), link)

    def test_project_layouts_are_documented(self):
        for lang in ("", ".zh-CN"):
            text = (ROOT / f"docs/SUPPORT_MATRIX{lang}.md").read_text(encoding="utf-8")
            for host, config in catalog.hosts().items():
                self.assertIn(f"`{host}`", text)
                self.assertIn(config["target_root"], text)

    def test_workflow_ui_metadata_points_to_correct_name(self):
        for name, folder in catalog.skill_dirs("workflows").items():
            content = (folder / "agents/openai.yaml").read_text(encoding="utf-8")
            fields = {k: json.loads(v) for k, v in re.findall(r"^  (\w+): (.+)$", content, re.M)}
            self.assertIn("$" + name, fields["default_prompt"])
            self.assertTrue(25 <= len(fields["short_description"]) <= 64)

    def test_public_markdown_links(self):
        pages = [*ROOT.glob("*.md")]
        for area in ("docs", "examples", "workflows", "skills", ".github"):
            pages.extend((ROOT / area).rglob("*.md"))
        for page in pages:
            text = page.read_text(encoding="utf-8")
            for link in re.findall(r"\]\(([^)\s]+)\)", text):
                if "://" in link or link.startswith("mailto:"):
                    continue
                rel, _, anchor = unquote(link).partition("#")
                dest = (page.parent / rel).resolve() if rel else page
                with self.subTest(page=page, link=link):
                    self.assertTrue(dest.is_relative_to(ROOT) and dest.exists(), link)
                    if page.is_relative_to(ROOT / "workflows") or page.is_relative_to(ROOT / "skills"):
                        # A copied skill cannot depend on another folder in the checkout.
                        folder = ROOT.joinpath(*page.relative_to(ROOT).parts[:2])
                        self.assertTrue(dest.is_relative_to(folder))
                    if anchor and dest.suffix == ".md":
                        headings = re.findall(r"^#+ +(.+)$", dest.read_text(encoding="utf-8"), re.M)
                        anchors = [re.sub(r"[^\w -]", "", h.lower()).replace(" ", "-") for h in headings]
                        self.assertIn(anchor, anchors)

    def test_python_and_json_resources_parse_offline(self):
        for area in ("scripts", "skills", "catalog", "benchmarks", "packs", "release", "workflows"):
            base = ROOT / area
            for file in base.rglob("*.py"):
                compile(file.read_bytes(), str(file), "exec")
            for extension in ("*.json", "*.ipynb"):
                for file in base.rglob(extension):
                    if file.name.startswith("observations."):
                        continue
                    catalog.read_json(file)

    def test_key_documentation_is_bilingual(self):
        for english in [ROOT / "README.md", ROOT / "CHANGELOG.md", ROOT / "CONTRIBUTING.md",
                        ROOT / "examples/codex/AGENTS.md", *(ROOT / "docs").glob("*.md")]:
            if not english.name.endswith(".zh-CN.md"):
                self.assertTrue(english.with_suffix(".zh-CN.md").is_file(), english)


if __name__ == "__main__":
    unittest.main()
