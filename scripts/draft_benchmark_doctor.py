from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path


SCAFFOLD_NOTES_EN = "Fill this after running the host."
SCAFFOLD_NOTES_ZH = "宿主运行后再填写。"


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, payload: dict) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def inspect_draft(draft_dir: Path) -> dict:
    issues: list[str] = []
    warnings: list[str] = []

    manifest_path = draft_dir / "manifest.json"
    if not manifest_path.exists():
        raise FileNotFoundError(f"Missing manifest: {manifest_path}")
    manifest = read_json(manifest_path)

    run_notes_path = draft_dir / "RUN_NOTES.md"
    if not run_notes_path.exists():
        issues.append("Missing `RUN_NOTES.md`.")
        run_notes_text = ""
    else:
        run_notes_text = run_notes_path.read_text(encoding="utf-8")
        if "[fill-in]" in run_notes_text:
            issues.append("`RUN_NOTES.md` still contains `[fill-in]` placeholders.")

    suite_files: list[dict] = []
    not_run_cases = 0
    scaffold_note_cases = 0

    for suite_ref in manifest.get("suite_results", []):
        suite_id = suite_ref.get("suite_id")
        file_name = suite_ref.get("file")
        if not suite_id or not file_name:
            issues.append("Manifest contains a suite entry missing `suite_id` or `file`.")
            continue

        suite_path = draft_dir / file_name
        if not suite_path.exists():
            issues.append(f"Missing suite result file `{file_name}`.")
            continue

        suite_result = read_json(suite_path)
        if suite_result.get("suite_id") != suite_id:
            issues.append(f"`{file_name}` has suite_id mismatch for `{suite_id}`.")

        suite_entry = {
            "suite_id": suite_id,
            "file": file_name,
            "status": suite_result.get("status", "unknown"),
            "cases_total": len(suite_result.get("cases", [])),
            "not_run_cases": 0,
            "scaffold_note_cases": 0,
        }

        for case in suite_result.get("cases", []):
            result = case.get("result")
            if result == "not-run":
                not_run_cases += 1
                suite_entry["not_run_cases"] += 1

            notes_en = str(case.get("notes_en", ""))
            notes_zh = str(case.get("notes_zh", ""))
            if notes_en.startswith(SCAFFOLD_NOTES_EN) or notes_zh.startswith(SCAFFOLD_NOTES_ZH):
                scaffold_note_cases += 1
                suite_entry["scaffold_note_cases"] += 1

            if result != "not-run":
                if "observed_skill" in case and case.get("observed_skill") in (None, ""):
                    warnings.append(f"`{file_name}` case `{case.get('case_id')}` has no `observed_skill`.")
                if "observed_sequence" in case and not case.get("observed_sequence"):
                    warnings.append(f"`{file_name}` case `{case.get('case_id')}` has empty `observed_sequence`.")

        suite_files.append(suite_entry)

    if not_run_cases:
        issues.append(f"Draft still has `{not_run_cases}` case(s) marked `not-run`.")
    if scaffold_note_cases:
        issues.append(f"Draft still has `{scaffold_note_cases}` case note(s) using scaffold text.")

    return {
        "run_id": manifest.get("run_id", draft_dir.name),
        "host": manifest.get("host", "unknown"),
        "benchmark_type": manifest.get("benchmark_type", "unknown"),
        "support_level": manifest.get("support_level", "unknown"),
        "status": "ready" if not issues else "needs-fill",
        "manifest_status": manifest.get("status", "unknown"),
        "issues": issues,
        "warnings": warnings,
        "suite_files": suite_files,
        "manifest": manifest,
        "run_notes_path": str(run_notes_path),
    }


def promote_draft(draft_dir: Path, inspection: dict, target_root: Path, status: str, force: bool, move: bool) -> Path:
    manifest = inspection["manifest"]
    run_id = manifest["run_id"]
    target_dir = target_root / run_id
    if target_dir.exists():
        if not force:
            raise FileExistsError(f"Target directory `{target_dir}` already exists. Use `--force` to overwrite it.")
        shutil.rmtree(target_dir)

    shutil.copytree(draft_dir, target_dir)

    manifest_path = target_dir / "manifest.json"
    promoted_manifest = read_json(manifest_path)
    promoted_manifest["status"] = status
    write_json(manifest_path, promoted_manifest)

    for suite_ref in promoted_manifest.get("suite_results", []):
        suite_path = target_dir / suite_ref["file"]
        suite_result = read_json(suite_path)
        suite_result["status"] = status
        write_json(suite_path, suite_result)

    if move:
        shutil.rmtree(draft_dir)

    return target_dir


def render_report(inspection: dict) -> str:
    lines = [
        "# Draft Benchmark Doctor",
        "",
        f"- Run id: `{inspection['run_id']}`",
        f"- Host: `{inspection['host']}`",
        f"- Support level: `{inspection['support_level']}`",
        f"- Benchmark type: `{inspection['benchmark_type']}`",
        f"- Draft status: `{inspection['manifest_status']}`",
        f"- Readiness: `{inspection['status']}`",
    ]
    if inspection["suite_files"]:
        lines.extend(["", "## Suite files"])
        lines.append("| Suite | Cases | `not-run` | Scaffold notes |")
        lines.append("|---|---:|---:|---:|")
        for item in inspection["suite_files"]:
            lines.append(
                f"| `{item['suite_id']}` | {item['cases_total']} | {item['not_run_cases']} | {item['scaffold_note_cases']} |"
            )
    if inspection["issues"]:
        lines.extend(["", "## Issues"])
        lines.extend([f"- {item}" for item in inspection["issues"]])
    if inspection["warnings"]:
        lines.extend(["", "## Warnings"])
        lines.extend([f"- {item}" for item in inspection["warnings"]])
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Inspect a benchmark draft and optionally promote it into committed evidence.")
    parser.add_argument("--draft-dir", required=True, help="Path to the draft run directory.")
    parser.add_argument("--json", action="store_true", help="Print machine-readable JSON.")
    parser.add_argument("--promote-target", help="Directory root to promote into, for example `benchmarks/runs`.")
    parser.add_argument("--promote-status", default="manual-run", help="Status written when a draft is promoted.")
    parser.add_argument("--move", action="store_true", help="Delete the draft after a successful promotion.")
    parser.add_argument("--force", action="store_true", help="Overwrite the promoted target if it already exists.")
    args = parser.parse_args()

    draft_dir = Path(args.draft_dir)
    if not draft_dir.is_absolute():
        draft_dir = (Path.cwd() / draft_dir).resolve()

    inspection = inspect_draft(draft_dir)
    payload = {key: value for key, value in inspection.items() if key != "manifest"}

    promoted_to = None
    if args.promote_target:
        target_root = Path(args.promote_target)
        if not target_root.is_absolute():
            target_root = (Path.cwd() / target_root).resolve()
        if inspection["issues"]:
            raise ValueError("Draft is not ready for promotion. Fix the reported issues first.")
        promoted_to = promote_draft(
            draft_dir=draft_dir,
            inspection=inspection,
            target_root=target_root,
            status=args.promote_status,
            force=args.force,
            move=args.move,
        )
        payload["promoted_to"] = str(promoted_to)

    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0

    print(render_report(payload))
    if promoted_to is not None:
        print("")
        print(f"- Promoted to: `{promoted_to}`")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
