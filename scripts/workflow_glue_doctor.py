from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

WORKFLOW_PREFIXES = ("agent-foundry-workflow-", "skills-public-workflow-")


VALID_WORKFLOW_SUPPORT_LEVELS = {"manual-only", "generated", "planned"}
VALID_WORKFLOW_ADAPTER_TYPES = {
    "none",
    "commands-markdown-export",
    "custom-agent-export",
    "workflow-rules-export",
    "workflow-skill-export",
    "context-export",
    "tbd",
}


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def run_install_dry_run(repo_root: Path, host_name: str) -> dict:
    command = [
        sys.executable,
        str(repo_root / "scripts" / "install_pack.py"),
        "--host",
        host_name,
        "--pack",
        "engineering-workflow",
        "--target",
        str(repo_root / ".tmp-workflow-glue-smoke"),
        "--include-workflows",
        "--dry-run",
    ]
    completed = subprocess.run(command, cwd=str(repo_root), check=False, capture_output=True, text=True, encoding="utf-8")
    if completed.returncode != 0:
        details = completed.stderr.strip() or completed.stdout.strip() or f"install_pack dry-run failed for `{host_name}`."
        raise RuntimeError(details)
    return json.loads(completed.stdout)


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate workflow glue catalog and command assets.")
    parser.add_argument("--json", action="store_true", help="Print machine-readable JSON.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    host_specs = {item["name"]: item for item in read_json(repo_root / "catalog" / "hosts.json")["hosts"]}
    workflow_catalog = read_json(repo_root / "catalog" / "workflows.json")

    issues: list[str] = []
    seen_ids: set[str] = set()
    workflow_count = 0
    generated_workflow_host_count = 0
    smoke_test_hosts = 0

    for host_name, host in host_specs.items():
        support_level = host.get("workflow_support_level")
        adapter_type = host.get("workflow_adapter_type")
        target_root = host.get("workflow_target_root")
        if support_level not in VALID_WORKFLOW_SUPPORT_LEVELS:
            issues.append(f"catalog/hosts.json: host `{host_name}` uses invalid workflow_support_level `{support_level}`.")
        if adapter_type not in VALID_WORKFLOW_ADAPTER_TYPES:
            issues.append(f"catalog/hosts.json: host `{host_name}` uses invalid workflow_adapter_type `{adapter_type}`.")
        if support_level == "generated":
            generated_workflow_host_count += 1
            if adapter_type in {"none", "tbd", None}:
                issues.append(f"catalog/hosts.json: host `{host_name}` is generated for workflow packaging but has no adapter type.")
            if not target_root:
                issues.append(f"catalog/hosts.json: host `{host_name}` is generated for workflow packaging but has no workflow_target_root.")
            else:
                try:
                    dry_run_payload = run_install_dry_run(repo_root, host_name)
                    smoke_test_hosts += 1
                except Exception as exc:  # noqa: BLE001
                    issues.append(f"workflow dry-run for `{host_name}` failed: {exc}")
                    continue

                if not dry_run_payload.get("selected_workflows"):
                    issues.append(f"workflow dry-run for `{host_name}` produced no selected workflows.")
                    continue

                actions = dry_run_payload.get("actions", [])
                if adapter_type in {
                    "commands-markdown-export",
                    "custom-agent-export",
                    "workflow-rules-export",
                    "workflow-skill-export",
                }:
                    workflow_actions = [item for item in actions if item.get("type") == "generate-workflow"]
                    if len(workflow_actions) != len(workflow_catalog.get("workflows", [])):
                        issues.append(
                            f"workflow dry-run for `{host_name}` should generate `{len(workflow_catalog.get('workflows', []))}` workflow actions."
                        )
                    if adapter_type == "workflow-rules-export":
                        for action in workflow_actions:
                            if not any(prefix in str(action.get("path", "")) for prefix in WORKFLOW_PREFIXES):
                                issues.append(f"workflow dry-run for `{host_name}` produced an unexpected workflow rule path.")
                    if adapter_type == "workflow-skill-export":
                        for action in workflow_actions:
                            if not any(prefix in str(action.get("path", "")) for prefix in WORKFLOW_PREFIXES):
                                issues.append(f"workflow dry-run for `{host_name}` produced an unexpected workflow skill path.")
                            generated_files = set(action.get("generated_files", []))
                            if {"SKILL.md", "agents/openai.yaml"} - generated_files:
                                issues.append(
                                    f"workflow dry-run for `{host_name}` should declare `SKILL.md` and `agents/openai.yaml` outputs."
                                )
                elif adapter_type == "context-export":
                    if len(actions) != 1:
                        issues.append(f"workflow dry-run for `{host_name}` should produce a single merged context export action.")
                    elif not str(actions[0].get("path", "")).endswith("GEMINI.md"):
                        issues.append(f"workflow dry-run for `{host_name}` should export workflow glue into `GEMINI.md`.")
        if support_level == "manual-only" and target_root:
            issues.append(f"catalog/hosts.json: host `{host_name}` is manual-only for workflow packaging but still defines workflow_target_root.")

    for item in workflow_catalog.get("workflows", []):
        workflow_count += 1
        workflow_id = item.get("id")
        if not workflow_id:
            issues.append("catalog/workflows.json: workflow missing `id`.")
            continue
        if workflow_id in seen_ids:
            issues.append(f"catalog/workflows.json: duplicate workflow id `{workflow_id}`.")
        seen_ids.add(workflow_id)

        for key in ("summary_en", "summary_zh", "entry_file", "entry_file_zh"):
            if not item.get(key):
                issues.append(f"catalog/workflows.json: workflow `{workflow_id}` missing `{key}`.")

        for key in ("entry_file", "entry_file_zh"):
            path_value = item.get(key)
            if path_value and not (repo_root / path_value).exists():
                issues.append(f"catalog/workflows.json: workflow `{workflow_id}` references missing file `{path_value}`.")

        for script_path in item.get("recommended_scripts", []):
            if not (repo_root / script_path).exists():
                issues.append(
                    f"catalog/workflows.json: workflow `{workflow_id}` references missing script `{script_path}`."
                )

        for host_name in item.get("manual_hosts", []):
            if host_name not in host_specs:
                issues.append(f"catalog/workflows.json: workflow `{workflow_id}` references unknown host `{host_name}`.")

    payload = {
        "workflow_count": workflow_count,
        "generated_workflow_host_count": generated_workflow_host_count,
        "smoke_test_hosts": smoke_test_hosts,
        "status": "ok" if not issues else "needs-fix",
        "issues": issues,
    }

    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0

    lines = [
        "# Workflow Glue Doctor",
        "",
        f"- Workflows: `{payload['workflow_count']}`",
        f"- Generated workflow hosts: `{payload['generated_workflow_host_count']}`",
        f"- Smoke-tested workflow hosts: `{payload['smoke_test_hosts']}`",
        f"- Status: `{payload['status']}`",
    ]
    if issues:
        lines.extend(["", "## Issues"])
        lines.extend([f"- {item}" for item in issues])
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
