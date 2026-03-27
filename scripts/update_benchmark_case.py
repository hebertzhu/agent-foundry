from __future__ import annotations

import argparse
import json
from pathlib import Path


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, payload: dict) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def resolve_run_dir(run_dir: str) -> Path:
    path = Path(run_dir)
    if not path.is_absolute():
        path = (Path.cwd() / path).resolve()
    return path


def locate_suite_file(run_dir: Path, suite_id: str) -> Path:
    manifest = read_json(run_dir / "manifest.json")
    for suite_ref in manifest.get("suite_results", []):
        if suite_ref.get("suite_id") == suite_id:
            return run_dir / suite_ref["file"]
    raise ValueError(f"Suite `{suite_id}` is not declared in `{run_dir / 'manifest.json'}`.")


def main() -> int:
    parser = argparse.ArgumentParser(description="Update a single benchmark case in a draft or committed run.")
    parser.add_argument("--run-dir", required=True, help="Path to a draft or run directory.")
    parser.add_argument("--suite-id", required=True, help="Suite id, for example `core-routing-bilingual`.")
    parser.add_argument("--case-id", required=True, help="Case id inside the suite result file.")
    parser.add_argument("--result", help="Case result: passed, failed, partial, not-run, or unknown.")
    parser.add_argument("--baseline-result", help="Baseline result when available.")
    parser.add_argument("--observed-skill", help="Observed skill for routing cases.")
    parser.add_argument("--observed-pack", help="Observed pack for routing cases.")
    parser.add_argument("--observed-sequence", action="append", default=None, help="Observed sequence item for workflow cases. Repeat to build a list.")
    parser.add_argument("--notes-en", help="English note.")
    parser.add_argument("--notes-zh", help="Chinese note.")
    args = parser.parse_args()

    if not any(
        value is not None
        for value in [
            args.result,
            args.baseline_result,
            args.observed_skill,
            args.observed_pack,
            args.observed_sequence,
            args.notes_en,
            args.notes_zh,
        ]
    ):
        raise ValueError("Provide at least one field to update.")

    run_dir = resolve_run_dir(args.run_dir)
    suite_path = locate_suite_file(run_dir, args.suite_id)
    suite_result = read_json(suite_path)

    target_case = None
    for case in suite_result.get("cases", []):
        if case.get("case_id") == args.case_id:
            target_case = case
            break
    if target_case is None:
        raise ValueError(f"Case `{args.case_id}` not found in `{suite_path}`.")

    if args.result is not None:
        target_case["result"] = args.result
    if args.baseline_result is not None:
        target_case["baseline_result"] = args.baseline_result
    if args.observed_skill is not None:
        target_case["observed_skill"] = args.observed_skill
    if args.observed_pack is not None:
        target_case["observed_pack"] = args.observed_pack
    if args.observed_sequence is not None:
        target_case["observed_sequence"] = args.observed_sequence
    if args.notes_en is not None:
        target_case["notes_en"] = args.notes_en
    if args.notes_zh is not None:
        target_case["notes_zh"] = args.notes_zh

    write_json(suite_path, suite_result)
    print(json.dumps(target_case, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
