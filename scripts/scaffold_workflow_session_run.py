from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path


VALID_EVIDENCE_TYPES = {
    "manual-transcript-review",
    "semi-automated-host-run",
    "automated-adapter-run",
}


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, payload: dict) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def resolve_output_root(repo_root: Path, output_root: str | None, run_id: str) -> Path:
    if output_root:
        root = Path(output_root)
        if not root.is_absolute():
            root = (Path.cwd() / root).resolve()
        return root / run_id
    return repo_root / "workflows" / "drafts" / run_id


def collect_selected_workflows(repo_root: Path, workflow_ids: list[str], include_all: bool) -> list[dict]:
    catalog = read_json(repo_root / "catalog" / "workflows.json")["workflows"]
    workflow_map = {item["id"]: item for item in catalog}
    if include_all:
        return list(catalog)
    selected: list[dict] = []
    seen: set[str] = set()
    for workflow_id in workflow_ids:
        if workflow_id not in workflow_map:
            raise ValueError(f"Unknown workflow `{workflow_id}`.")
        if workflow_id not in seen:
            selected.append(workflow_map[workflow_id])
            seen.add(workflow_id)
    if not selected:
        raise ValueError("Select at least one workflow with `--workflow` or use `--all-workflows`.")
    return selected


def asset_type_for_host(host_meta: dict) -> str:
    adapter = host_meta.get("workflow_adapter_type")
    mapping = {
        "workflow-skill-export": "generated-workflow-skill",
        "commands-markdown-export": "project-slash-command",
        "custom-agent-export": "custom-agent-profile",
        "workflow-rules-export": "workflow-rule",
        "context-export": "merged-context-file",
    }
    return mapping.get(adapter, "manual-instructions")


def build_workflow_result(workflow: dict, host_meta: dict) -> dict:
    return {
        "workflow_id": workflow["id"],
        "result": "not-run",
        "baseline_result": "unknown",
        "task_prompt_excerpt_en": "[fill-in]",
        "task_prompt_excerpt_zh": "[fill-in]",
        "observed_surface": {
            "asset_type": asset_type_for_host(host_meta),
            "entry_path": "[fill-in]",
        },
        "observed_steps": [],
        "output_paths": [],
        "transcript_ref": None,
        "notes_en": "Fill this after running the host. Expected workflow: " + workflow["summary_en"],
        "notes_zh": "宿主运行后再填写。预期工作流：" + workflow["summary_zh"],
    }


def build_run_notes(template_text: str, *, run_id: str, host: str, support_level: str, evidence_type: str, status: str, repo_version: str, workflows: list[dict]) -> str:
    workflow_lines = []
    for workflow in workflows:
        workflow_lines.append(f"- `{workflow['id']}` · {workflow['summary_en']} / {workflow['summary_zh']}")
    replacements = {
        "{{run_id}}": run_id,
        "{{host}}": host,
        "{{support_level}}": support_level,
        "{{evidence_type}}": evidence_type,
        "{{status}}": status,
        "{{repo_version}}": repo_version,
        "{{workflow_list}}": "\n".join(workflow_lines),
    }
    result = template_text
    for old, new in replacements.items():
        result = result.replace(old, new)
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description="Scaffold a workflow session evidence draft for a host and selected workflows.")
    parser.add_argument("--run-id", required=True, help="Draft run id, for example `codex-workflow-session-demo`.")
    parser.add_argument("--host", required=True, help="Host name from `catalog/hosts.json`.")
    parser.add_argument("--workflow", action="append", default=[], help="Workflow id to include. Can be repeated.")
    parser.add_argument("--all-workflows", action="store_true", help="Include all public-ready workflows.")
    parser.add_argument(
        "--evidence-type",
        default="manual-transcript-review",
        choices=sorted(VALID_EVIDENCE_TYPES),
        help="Evidence class for the draft run.",
    )
    parser.add_argument("--status", default="draft-prep", help="Draft status label written into the manifest.")
    parser.add_argument("--support-level", help="Override support level. Defaults to host metadata.")
    parser.add_argument("--output-root", help="Directory where drafts should be created. Defaults to `workflows/drafts/`.")
    parser.add_argument("--notes-en", help="Override English manifest note.")
    parser.add_argument("--notes-zh", help="Override Chinese manifest note.")
    parser.add_argument("--force", action="store_true", help="Overwrite an existing draft directory.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    repo_version = (repo_root / "VERSION").read_text(encoding="utf-8").strip()
    host_map = {item["name"]: item for item in read_json(repo_root / "catalog" / "hosts.json")["hosts"]}
    if args.host not in host_map:
        raise ValueError(f"Unknown host `{args.host}`.")
    host_meta = host_map[args.host]

    selected_workflows = collect_selected_workflows(repo_root, args.workflow, args.all_workflows)
    output_dir = resolve_output_root(repo_root, args.output_root, args.run_id)
    if output_dir.exists() and any(output_dir.iterdir()) and not args.force:
        raise ValueError(f"Draft directory `{output_dir}` already exists. Use `--force` to overwrite it.")
    output_dir.mkdir(parents=True, exist_ok=True)

    support_level = args.support_level or host_meta.get("workflow_support_level") or host_meta.get("level", "unknown")
    notes_en = args.notes_en or f"Draft scaffold for a {args.host} workflow session run. Replace with real evidence before committing."
    notes_zh = args.notes_zh or f"{args.host} workflow session run 的草稿骨架。提交前请替换成真实证据。"

    manifest = {
        "run_id": args.run_id,
        "repo_version": repo_version,
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "status": args.status,
        "evidence_type": args.evidence_type,
        "host": args.host,
        "support_level": support_level,
        "notes_en": notes_en,
        "notes_zh": notes_zh,
        "workflow_results": [],
    }

    for workflow in selected_workflows:
        file_name = f"{workflow['id']}.json"
        manifest["workflow_results"].append({"workflow_id": workflow["id"], "file": file_name})
        write_json(output_dir / file_name, build_workflow_result(workflow, host_meta))

    write_json(output_dir / "manifest.json", manifest)

    template_text = (repo_root / "workflows" / "templates" / "run-notes.template.md").read_text(encoding="utf-8")
    notes_text = build_run_notes(
        template_text,
        run_id=args.run_id,
        host=args.host,
        support_level=support_level,
        evidence_type=args.evidence_type,
        status=args.status,
        repo_version=repo_version,
        workflows=selected_workflows,
    )
    (output_dir / "RUN_NOTES.md").write_text(notes_text, encoding="utf-8")

    print(str(output_dir))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
