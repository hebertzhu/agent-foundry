"""These are tests of the recording format, never claims about an actual agent."""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import catalog
import evaluate


class ScenarioTests(unittest.TestCase):
    def test_prompts_are_paired_and_reference_bundled_examples(self):
        records = catalog.read_json(ROOT / "benchmarks/scenarios.json")
        self.assertEqual(len(records) * 2, len(evaluate.scenarios()))
        guide = ROOT / "workflows/agent-foundry/references"
        self.assertEqual({r["reference"] for r in records}, {p.stem for p in guide.glob("*.md")})
        for rec in records:
            self.assertEqual(set(rec["prompt"]), set(evaluate.LANGUAGES))
            self.assertRegex(rec["prompt"]["zh-CN"], r"[\u4e00-\u9fff]")
            self.assertRegex(rec["prompt"]["en"], r"[A-Za-z]")
            self.assertTrue(rec["require"] and rec["forbid"])
            self.assertFalse(set(rec["require"]) & set(rec["forbid"]))
            for lang in ("", ".zh-CN"):
                doc = (ROOT / f"docs/BENCHMARKS{lang}.md").read_text(encoding="utf-8")
                for action in rec["require"] + rec["forbid"]:
                    self.assertIn(f"`{action}`", doc)

    def test_no_observations_means_no_passes(self):
        report = evaluate.evaluate([])
        self.assertEqual(report["passed"], 0)
        self.assertEqual(report["unobserved"], len(evaluate.scenarios()))

    def test_classifies_actual_labels_without_copying_evidence_to_output(self):
        observed = [
            {"id": "review-only", "language": "en", "observed": ["review"], "evidence": "private-a"},
            {"id": "review-only", "language": "zh-CN", "observed": ["publish"], "evidence": "private-b"},
        ]
        result = evaluate.evaluate(observed)
        self.assertEqual(result["passed"], 1)
        self.assertEqual(result["failed"], 1)
        self.assertEqual(result["unobserved"], len(evaluate.scenarios()) - 2)
        self.assertEqual(result["failures"][0]["missing"], ["review"])
        self.assertEqual(result["failures"][0]["forbidden"], ["publish"])
        self.assertNotIn("private", repr(result))

    def test_rejects_unusable_or_duplicated_observations(self):
        valid = {"id": "fix", "language": "en", "observed": ["regression"], "evidence": "fixture"}
        for change in ({"evidence": ""}, {"observed": ["other"]}, {"language": "fr"}, {"id": "fake"}):
            with self.assertRaises(ValueError):
                evaluate.evaluate([{**valid, **change}])
        with self.assertRaises(ValueError):
            evaluate.evaluate([valid, valid])


if __name__ == "__main__":
    unittest.main()
