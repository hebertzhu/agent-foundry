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


def locate_workflow_file(run_dir: Path, workflow_id: str) -> Path:
    manifest = read_json(run_dir / "manifest.json")
    for workflow_ref in manifest.get("workflow_results", []):
        if workflow_ref.get("workflow_id") == workflow_id:
            return run_dir / workflow_ref["file"]
    raise ValueError(f"Workflow `{workflow_id}` is not declared in `{run_dir / 'manifest.json'}`.")


def main() -> int:
    parser = argparse.ArgumentParser(description="Update a single workflow session result in a draft or committed workflow run.")
    parser.add_argument("--run-dir", required=True, help="Path to a draft or committed workflow run directory.")
    parser.add_argument("--workflow-id", required=True, help="Workflow id, for example `benchmark-refresh`.")
    parser.add_argument("--result", help="Workflow result: passed, failed, partial, not-run, or unknown.")
    parser.add_argument("--baseline-result", help="Baseline result when available.")
    parser.add_argument("--task-prompt-excerpt-en", help="English task prompt excerpt.")
    parser.add_argument("--task-prompt-excerpt-zh", help="Chinese task prompt excerpt.")
    parser.add_argument("--asset-type", help="Observed surface asset type.")
    parser.add_argument("--entry-path", help="Observed surface entry path.")
    parser.add_argument("--observed-step", action="append", default=None, help="Observed workflow step. Repeat to build a list.")
    parser.add_argument("--output-path", action="append", default=None, help="Output path produced by the workflow. Repeat to build a list.")
    parser.add_argument("--transcript-ref", help="Transcript, trace, or screenshot reference.")
    parser.add_argument("--notes-en", help="English note.")
    parser.add_argument("--notes-zh", help="Chinese note.")
    args = parser.parse_args()

    if not any(
        value is not None
        for value in [
            args.result,
            args.baseline_result,
            args.task_prompt_excerpt_en,
            args.task_prompt_excerpt_zh,
            args.asset_type,
            args.entry_path,
            args.observed_step,
            args.output_path,
            args.transcript_ref,
            args.notes_en,
            args.notes_zh,
        ]
    ):
        raise ValueError("Provide at least one field to update.")

    run_dir = resolve_run_dir(args.run_dir)
    workflow_path = locate_workflow_file(run_dir, args.workflow_id)
    workflow_result = read_json(workflow_path)

    if args.result is not None:
        workflow_result["result"] = args.result
    if args.baseline_result is not None:
        workflow_result["baseline_result"] = args.baseline_result
    if args.task_prompt_excerpt_en is not None:
        workflow_result["task_prompt_excerpt_en"] = args.task_prompt_excerpt_en
    if args.task_prompt_excerpt_zh is not None:
        workflow_result["task_prompt_excerpt_zh"] = args.task_prompt_excerpt_zh
    if args.asset_type is not None:
        workflow_result.setdefault("observed_surface", {})["asset_type"] = args.asset_type
    if args.entry_path is not None:
        workflow_result.setdefault("observed_surface", {})["entry_path"] = args.entry_path
    if args.observed_step is not None:
        workflow_result["observed_steps"] = args.observed_step
    if args.output_path is not None:
        workflow_result["output_paths"] = args.output_path
    if args.transcript_ref is not None:
        workflow_result["transcript_ref"] = args.transcript_ref
    if args.notes_en is not None:
        workflow_result["notes_en"] = args.notes_en
    if args.notes_zh is not None:
        workflow_result["notes_zh"] = args.notes_zh

    write_json(workflow_path, workflow_result)
    print(json.dumps(workflow_result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
