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


def normalize_run_notes_for_promoted_run(run_notes_path: Path, run_id: str, status: str) -> None:
    if not run_notes_path.exists():
        return

    text = run_notes_path.read_text(encoding="utf-8")
    replacements = {
        "- Draft status: `draft-prep`": f"- Run status: `{status}`",
        f"`workflows/drafts/{run_id}/TRANSCRIPT.md`": f"`workflows/runs/{run_id}/TRANSCRIPT.md`",
        "- All scaffold placeholders have been replaced for this run.": "- All scaffold placeholders have been replaced for this committed run.",
        "- Do not move this run into `workflows/runs/` until each workflow result file reflects real host behavior.": "- This run is already promoted into `workflows/runs/` and can be cited as real host evidence.",
    }
    normalized = text
    for old_text, new_text in replacements.items():
        normalized = normalized.replace(old_text, new_text)

    if normalized != text:
        run_notes_path.write_text(normalized, encoding="utf-8")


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
    else:
        run_notes_text = run_notes_path.read_text(encoding="utf-8")
        if "[fill-in]" in run_notes_text:
            issues.append("`RUN_NOTES.md` still contains `[fill-in]` placeholders.")

    workflow_files: list[dict] = []
    not_run_count = 0
    scaffold_note_count = 0
    prompt_placeholder_count = 0
    entry_path_placeholder_count = 0

    for workflow_ref in manifest.get("workflow_results", []):
        workflow_id = workflow_ref.get("workflow_id")
        file_name = workflow_ref.get("file")
        if not workflow_id or not file_name:
            issues.append("Manifest contains a workflow entry missing `workflow_id` or `file`.")
            continue

        workflow_path = draft_dir / file_name
        if not workflow_path.exists():
            issues.append(f"Missing workflow result file `{file_name}`.")
            continue

        result = read_json(workflow_path)
        if result.get("workflow_id") != workflow_id:
            issues.append(f"`{file_name}` has workflow_id mismatch for `{workflow_id}`.")

        workflow_entry = {
            "workflow_id": workflow_id,
            "file": file_name,
            "result": result.get("result", "unknown"),
            "scaffold_notes": 0,
            "prompt_placeholders": 0,
            "entry_path_placeholders": 0,
        }

        if result.get("result") == "not-run":
            not_run_count += 1

        notes_en = str(result.get("notes_en", ""))
        notes_zh = str(result.get("notes_zh", ""))
        if notes_en.startswith(SCAFFOLD_NOTES_EN) or notes_zh.startswith(SCAFFOLD_NOTES_ZH):
            scaffold_note_count += 1
            workflow_entry["scaffold_notes"] = 1

        if result.get("task_prompt_excerpt_en") == "[fill-in]" or result.get("task_prompt_excerpt_zh") == "[fill-in]":
            prompt_placeholder_count += 1
            workflow_entry["prompt_placeholders"] = 1

        entry_path = str(result.get("observed_surface", {}).get("entry_path"))
        if entry_path == "[fill-in]":
            entry_path_placeholder_count += 1
            workflow_entry["entry_path_placeholders"] = 1

        if result.get("result") != "not-run":
            if not result.get("observed_steps"):
                warnings.append(f"`{file_name}` has no `observed_steps` even though it is not `not-run`.")
            if not result.get("output_paths"):
                warnings.append(f"`{file_name}` has empty `output_paths`.")

        workflow_files.append(workflow_entry)

    if not_run_count:
        issues.append(f"Draft still has `{not_run_count}` workflow result(s) marked `not-run`.")
    if scaffold_note_count:
        issues.append(f"Draft still has `{scaffold_note_count}` workflow note(s) using scaffold text.")
    if prompt_placeholder_count:
        issues.append(f"Draft still has `{prompt_placeholder_count}` workflow prompt placeholder(s).")
    if entry_path_placeholder_count:
        issues.append(f"Draft still has `{entry_path_placeholder_count}` workflow entry-path placeholder(s).")

    return {
        "run_id": manifest.get("run_id", draft_dir.name),
        "host": manifest.get("host", "unknown"),
        "evidence_type": manifest.get("evidence_type", "unknown"),
        "support_level": manifest.get("support_level", "unknown"),
        "status": "ready" if not issues else "needs-fill",
        "manifest_status": manifest.get("status", "unknown"),
        "issues": issues,
        "warnings": warnings,
        "workflow_files": workflow_files,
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

    for workflow_ref in promoted_manifest.get("workflow_results", []):
        workflow_path = target_dir / workflow_ref["file"]
        result = read_json(workflow_path)
        result["status"] = status
        write_json(workflow_path, result)

    normalize_run_notes_for_promoted_run(
        run_notes_path=target_dir / "RUN_NOTES.md",
        run_id=run_id,
        status=status,
    )

    if move:
        shutil.rmtree(draft_dir)

    return target_dir


def render_report(inspection: dict) -> str:
    lines = [
        "# Draft Workflow Session Doctor",
        "",
        f"- Run id: `{inspection['run_id']}`",
        f"- Host: `{inspection['host']}`",
        f"- Support level: `{inspection['support_level']}`",
        f"- Evidence type: `{inspection['evidence_type']}`",
        f"- Draft status: `{inspection['manifest_status']}`",
        f"- Readiness: `{inspection['status']}`",
    ]
    if inspection["workflow_files"]:
        lines.extend(["", "## Workflow files"])
        lines.append("| Workflow | Result | Scaffold notes | Prompt placeholders | Entry placeholders |")
        lines.append("|---|---|---:|---:|---:|")
        for item in inspection["workflow_files"]:
            lines.append(
                f"| `{item['workflow_id']}` | `{item['result']}` | {item['scaffold_notes']} | {item['prompt_placeholders']} | {item['entry_path_placeholders']} |"
            )
    if inspection["issues"]:
        lines.extend(["", "## Issues"])
        lines.extend([f"- {item}" for item in inspection["issues"]])
    if inspection["warnings"]:
        lines.extend(["", "## Warnings"])
        lines.extend([f"- {item}" for item in inspection["warnings"]])
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Inspect a workflow session draft and optionally promote it into committed evidence.")
    parser.add_argument("--draft-dir", required=True, help="Path to the draft workflow session directory.")
    parser.add_argument("--json", action="store_true", help="Print machine-readable JSON.")
    parser.add_argument("--promote-target", help="Directory root to promote into, for example `workflows/runs`.")
    parser.add_argument("--promote-status", default="committed-real-session", help="Status written when a draft is promoted.")
    parser.add_argument("--move", action="store_true", help="Delete the draft after successful promotion.")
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
