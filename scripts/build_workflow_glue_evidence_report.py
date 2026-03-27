from __future__ import annotations

import argparse
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path


OFFICIAL_REFERENCES = [
    "https://developers.openai.com/codex/skills",
    "https://developers.openai.com/codex/guides/agents-md",
    "https://docs.anthropic.com/en/docs/claude-code/slash-commands",
    "https://docs.github.com/en/copilot/customizing-copilot/creating-custom-instructions-for-github-copilot#creating-a-custom-agent-file",
    "https://docs.cursor.com/en/context/rules",
    "https://github.com/google-gemini/gemini-cli",
]


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def iso_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def repo_version(repo_root: Path) -> str:
    return (repo_root / "VERSION").read_text(encoding="utf-8").strip()


def run_json_command(command: list[str], cwd: Path) -> dict:
    completed = subprocess.run(command, cwd=str(cwd), check=False, capture_output=True, text=True, encoding="utf-8")
    if completed.returncode != 0:
        details = completed.stderr.strip() or completed.stdout.strip() or "command failed"
        raise RuntimeError(details)
    return json.loads(completed.stdout)


def workflow_doctor_payload(repo_root: Path) -> dict:
    return run_json_command([sys.executable, str(repo_root / "scripts" / "workflow_glue_doctor.py"), "--json"], repo_root)


def install_dry_run_payload(repo_root: Path, host_name: str) -> dict:
    target_root = repo_root / ".tmp-workflow-glue-evidence"
    return run_json_command(
        [
            sys.executable,
            str(repo_root / "scripts" / "install_pack.py"),
            "--host",
            host_name,
            "--pack",
            "engineering-workflow",
            "--target",
            str(target_root),
            "--include-workflows",
            "--dry-run",
        ],
        repo_root,
    )


def relativize_action_path(path_value: str, target_root: Path) -> str:
    path = Path(path_value)
    try:
        return str(path.resolve().relative_to(target_root.resolve())).replace("\\", "/")
    except Exception:  # noqa: BLE001
        return path_value.replace("\\", "/")


def collect_workflow_session_runs(root: Path) -> list[dict]:
    runs: list[dict] = []
    if not root.exists():
        return runs
    for manifest_path in sorted(root.glob("*/manifest.json")):
        manifest = read_json(manifest_path)
        workflow_ids = [item.get("workflow_id") for item in manifest.get("workflow_results", []) if item.get("workflow_id")]
        workflow_results: list[dict[str, str]] = []
        result_counts: dict[str, int] = {}
        for workflow_ref in manifest.get("workflow_results", []):
            workflow_id = workflow_ref.get("workflow_id")
            file_name = workflow_ref.get("file")
            if not workflow_id or not file_name:
                continue
            workflow_path = manifest_path.parent / file_name
            if not workflow_path.exists():
                workflow_result = "missing"
            else:
                workflow_result = read_json(workflow_path).get("result", "unknown")
            workflow_results.append({"workflow_id": workflow_id, "result": workflow_result})
            result_counts[workflow_result] = result_counts.get(workflow_result, 0) + 1

        if workflow_results and all(item["result"] == "passed" for item in workflow_results):
            run_outcome = "passed"
        elif result_counts.get("failed", 0) and not any(item["result"] == "passed" for item in workflow_results):
            run_outcome = "failed"
        elif result_counts.get("partial", 0) or (result_counts.get("failed", 0) and any(item["result"] == "passed" for item in workflow_results)):
            run_outcome = "mixed"
        elif result_counts.get("not-run", 0):
            run_outcome = "not-run"
        else:
            run_outcome = "unknown"

        runs.append(
            {
                "run_id": manifest.get("run_id", manifest_path.parent.name),
                "path": str(manifest_path.parent.relative_to(root.parent)).replace("\\", "/"),
                "host": manifest.get("host", "unknown"),
                "support_level": manifest.get("support_level", "unknown"),
                "evidence_type": manifest.get("evidence_type", "unknown"),
                "status": manifest.get("status", "unknown"),
                "workflow_ids": workflow_ids,
                "workflow_count": len(workflow_ids),
                "workflow_results": workflow_results,
                "result_counts": result_counts,
                "run_outcome": run_outcome,
                "notes_en": manifest.get("notes_en", ""),
                "notes_zh": manifest.get("notes_zh", ""),
            }
        )
    return runs


def build_payload(repo_root: Path) -> dict:
    hosts = read_json(repo_root / "catalog" / "hosts.json")["hosts"]
    workflows = read_json(repo_root / "catalog" / "workflows.json")["workflows"]
    doctor = workflow_doctor_payload(repo_root)
    target_root = repo_root / ".tmp-workflow-glue-evidence"

    host_entries: list[dict[str, object]] = []
    for host in hosts:
        entry: dict[str, object] = {
            "name": host["name"],
            "level": host["level"],
            "workflow_support_level": host["workflow_support_level"],
            "workflow_adapter_type": host["workflow_adapter_type"],
            "workflow_target_root": host["workflow_target_root"],
            "workflow_notes_en": host.get("workflow_notes_en", ""),
            "workflow_notes_zh": host.get("workflow_notes_zh", ""),
            "smoke_test_status": "not-run",
            "selected_workflows": [],
            "sample_actions": [],
        }
        if host["workflow_support_level"] == "generated":
            dry_run = install_dry_run_payload(repo_root, host["name"])
            entry["smoke_test_status"] = "ok"
            entry["selected_workflows"] = dry_run.get("selected_workflows", [])
            normalized_actions = []
            for item in dry_run.get("actions", []):
                normalized = dict(item)
                if "path" in normalized:
                    normalized["path"] = relativize_action_path(str(normalized["path"]), target_root)
                normalized_actions.append(normalized)
            workflow_actions = [item for item in normalized_actions if item.get("type") == "generate-workflow"]
            entry["sample_actions"] = workflow_actions or normalized_actions
        elif host["workflow_support_level"] == "manual-only":
            entry["smoke_test_status"] = "manual-only"
        else:
            entry["smoke_test_status"] = "planned"
        host_entries.append(entry)

    return {
        "generated_at": iso_now(),
        "repo_version": repo_version(repo_root),
        "workflow_count": len(workflows),
        "workflow_ids": [item["id"] for item in workflows],
        "doctor": doctor,
        "real_session_runs": collect_workflow_session_runs(repo_root / "workflows" / "runs"),
        "draft_session_runs": collect_workflow_session_runs(repo_root / "workflows" / "drafts"),
        "official_references": OFFICIAL_REFERENCES,
        "hosts": host_entries,
    }


def render_markdown(payload: dict, language: str) -> str:
    is_zh = language == "zh-CN"
    generated_hosts = [host for host in payload["hosts"] if host["workflow_support_level"] == "generated"]
    non_generated_hosts = [host for host in payload["hosts"] if host["workflow_support_level"] != "generated"]
    committed_runs = payload["real_session_runs"]
    draft_runs = payload["draft_session_runs"]
    successful_runs = [item for item in committed_runs if item.get("run_outcome") == "passed"]
    failed_runs = [item for item in committed_runs if item.get("run_outcome") == "failed"]
    mixed_runs = [item for item in committed_runs if item.get("run_outcome") == "mixed"]

    lines = [
        "# Workflow Glue 证据" if is_zh else "# Workflow Glue Evidence",
        "",
        f"[English](./WORKFLOW_GLUE_EVIDENCE.md)" if is_zh else "[简体中文](./WORKFLOW_GLUE_EVIDENCE.zh-CN.md)",
        "",
        f"- {'生成时间' if is_zh else 'Generated at'}: `{payload['generated_at']}`",
        f"- {'仓库版本' if is_zh else 'Repo version'}: `{payload['repo_version']}`",
        f"- {'工作流数量' if is_zh else 'Workflow count'}: `{payload['workflow_count']}`",
        f"- {'doctor 状态' if is_zh else 'Doctor status'}: `{payload['doctor']['status']}`",
        f"- {'已 smoke test 的 generated 宿主数' if is_zh else 'Smoke-tested generated hosts'}: `{payload['doctor']['smoke_test_hosts']}`",
        f"- {'真实会话 runs' if is_zh else 'Real session runs'}: `{len(committed_runs)}`",
        f"- {'其中成功 runs' if is_zh else 'Successful real runs'}: `{len(successful_runs)}`",
        f"- {'其中阻塞/失败 runs' if is_zh else 'Blocked or failed real runs'}: `{len(failed_runs)}`",
        f"- {'其中混合结果 runs' if is_zh else 'Mixed-result real runs'}: `{len(mixed_runs)}`",
        f"- {'草稿会话 runs' if is_zh else 'Draft session runs'}: `{len(draft_runs)}`",
        "",
        "## 证据范围" if is_zh else "## Evidence scope",
        "",
        (
            "这份页面展示的是 **workflow packaging dry-run smoke test** 证据：它证明公开仓能为哪些宿主生成 workflow 资产、生成到哪里、以及 doctor 是否通过。"
            if is_zh
            else "This page shows **workflow packaging dry-run smoke test** evidence: which hosts can receive generated workflow assets, where those assets land, and whether the doctor passes."
        ),
        "",
        (
            "它不是用户真实生产会话的替代品，但它能把 workflow glue 从“仓内能力”升级成“可展示、可回归、可辩护的公开产品面”。"
            if is_zh
            else "It is not a substitute for real production sessions, but it turns workflow glue from an internal capability into a public surface that is visible, regression-testable, and defensible."
        ),
        "",
        (
            "这里的真实会话证据既可以是 **成功执行证据**，也可以是 **真实阻塞证据**。关键是宿主行为被真实观察并被诚实记录，而不是被脑补成成功。"
            if is_zh
            else "Real session evidence here can include both **successful execution evidence** and **real blocked evidence**. The key is that host behavior was genuinely observed and recorded honestly, not imagined into a success."
        ),
        "",
        "## 验证摘要" if is_zh else "## Verification summary",
        "",
        "| 宿主 | Workflow 层级 | 适配方式 | Smoke test | 输出位置 |"
        if is_zh
        else "| Host | Workflow level | Adapter | Smoke test | Output target |",
        "|---|---|---|---|---|",
    ]
    for host in payload["hosts"]:
        lines.append(
            f"| `{host['name']}` | `{host['workflow_support_level']}` | `{host['workflow_adapter_type']}` | `{host['smoke_test_status']}` | `{host['workflow_target_root'] or 'n/a'}` |"
        )

    lines.extend(["", "## 已验证的 generated 宿主" if is_zh else "## Smoke-tested generated hosts", ""])
    for host in generated_hosts:
        lines.extend(
            [
                f"### {host['name']}",
                "",
                f"- {'适配方式' if is_zh else 'Adapter type'}: `{host['workflow_adapter_type']}`",
                f"- {'导出目标' if is_zh else 'Export target'}: `{host['workflow_target_root']}`",
                f"- {'Smoke test' if is_zh else 'Smoke test'}: `{host['smoke_test_status']}`",
                f"- {'工作流数量' if is_zh else 'Workflow count'}: `{len(host['selected_workflows'])}`",
                f"- {'说明' if is_zh else 'Notes'}: {host['workflow_notes_zh'] if is_zh else host['workflow_notes_en']}",
                "",
                f"#### {'示例导出路径' if is_zh else 'Sample exported paths'}",
                "",
            ]
        )
        for action in host["sample_actions"]:
            generated_files = action.get("generated_files", [])
            suffix = ""
            if generated_files:
                suffix = (
                    f"（生成 `{', '.join(generated_files)}`）"
                    if is_zh
                    else f"(generates `{', '.join(generated_files)}`)"
                )
            lines.append(f"- `{action['name']}` → `{action['path']}` {suffix}".rstrip())
        lines.append("")

    lines.extend(["## 其余宿主" if is_zh else "## Remaining hosts", ""])
    for host in non_generated_hosts:
        lines.append(
            f"- `{host['name']}` — `{host['workflow_support_level']}` — {host['workflow_notes_zh'] if is_zh else host['workflow_notes_en']}"
        )

    lines.extend(["", "## 真实 session 证据" if is_zh else "## Real session evidence", ""])
    if committed_runs:
        lines.append("| Run | 宿主 | 结果 | 证据类型 | 工作流 | 路径 |" if is_zh else "| Run | Host | Outcome | Evidence type | Workflows | Path |")
        lines.append("|---|---|---|---|---|---|")
        for item in committed_runs:
            workflow_result_text = ", ".join(f"{entry['workflow_id']}:{entry['result']}" for entry in item.get("workflow_results", []))
            lines.append(
                f"| `{item['run_id']}` | `{item['host']}` | `{item.get('run_outcome', 'unknown')}` | `{item['evidence_type']}` | `{workflow_result_text}` | `{item['path']}` |"
            )
    else:
        lines.append(
            "当前还没有已提交的真实 session 级 workflow run。请用 workflow evidence playbook 先搭第一条诚实 run。"
            if is_zh
            else "No committed real-session workflow runs yet. Use the workflow evidence playbook to scaffold the first honest run."
        )

    lines.extend(["", "## 草稿会话证据" if is_zh else "## Draft session runs", ""])
    if draft_runs:
        lines.append("| Run | 宿主 | 状态 | 工作流数 | 路径 |" if is_zh else "| Run | Host | Status | Workflows | Path |")
        lines.append("|---|---|---|---:|---|")
        for item in draft_runs:
            lines.append(
                f"| `{item['run_id']}` | `{item['host']}` | `{item['status']}` | {item['workflow_count']} | `{item['path']}` |"
            )
    else:
        lines.append("当前还没有 workflow 草稿 run。" if is_zh else "No workflow draft runs yet.")

    lines.extend(
        [
            "",
            "## 下一步的诚实动作" if is_zh else "## Next honest step",
            "",
            "先在 `workflows/drafts/` 下搭一条新的草稿 run，用真实宿主行为回填，再提升到 `workflows/runs/`，最后重生成本页。"
            if is_zh
            else "Scaffold a new draft run under `workflows/drafts/`, fill it from real host behavior, promote it into `workflows/runs/`, then regenerate this page.",
            "",
            "- `python scripts/scaffold_workflow_session_run.py --run-id <next-run-id> --host <host> --workflow <workflow-id>`",
            "- `python scripts/draft_workflow_session_doctor.py --draft-dir workflows/drafts/<run-id>`",
            "- `python scripts/draft_workflow_session_doctor.py --draft-dir workflows/drafts/<run-id> --promote-target workflows/runs`",
            "- `python scripts/build_workflow_glue_evidence_report.py`",
            "",
            "- `docs/WORKFLOW_EVIDENCE_PLAYBOOK.zh-CN.md`" if is_zh else "- `docs/WORKFLOW_EVIDENCE_PLAYBOOK.md`",
        ]
    )

    lines.extend(["", "## 官方参考" if is_zh else "## Official references", ""])
    for url in payload["official_references"]:
        lines.append(f"- <{url}>")

    lines.extend(
        [
            "",
            "## 重生成" if is_zh else "## Regenerate",
            "",
            "- `python scripts/workflow_glue_doctor.py`",
            "- `python scripts/build_workflow_glue_evidence_report.py`",
            "",
        ]
    )
    return "\n".join(lines).rstrip() + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description="Build workflow glue evidence JSON and bilingual Markdown reports.")
    parser.add_argument(
        "--json-output",
        default="workflows/results/workflow-glue-evidence.json",
        help="Machine-readable workflow glue evidence output.",
    )
    parser.add_argument(
        "--md-output",
        default="docs/WORKFLOW_GLUE_EVIDENCE.md",
        help="English Markdown output path.",
    )
    parser.add_argument(
        "--md-zh-output",
        default="docs/WORKFLOW_GLUE_EVIDENCE.zh-CN.md",
        help="Simplified Chinese Markdown output path.",
    )
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    payload = build_payload(repo_root)

    json_output = repo_root / args.json_output
    md_output = repo_root / args.md_output
    md_zh_output = repo_root / args.md_zh_output

    json_output.parent.mkdir(parents=True, exist_ok=True)
    md_output.parent.mkdir(parents=True, exist_ok=True)
    md_zh_output.parent.mkdir(parents=True, exist_ok=True)

    json_output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    md_output.write_text(render_markdown(payload, "en"), encoding="utf-8")
    md_zh_output.write_text(render_markdown(payload, "zh-CN"), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
