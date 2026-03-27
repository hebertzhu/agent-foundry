from __future__ import annotations

import argparse
import json
import os
import shutil
from datetime import datetime, timezone
from pathlib import Path

REPO_ID = "agent-foundry"
REPO_DISPLAY_NAME = "Agent Foundry"
LEGACY_REPO_IDS = ("skills-public",)
STORAGE_DIR_NAME = f".{REPO_ID}"


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def skill_description(skill_file: Path) -> str:
    for line in skill_file.read_text(encoding="utf-8").splitlines():
        if line.startswith("description:"):
            return line.split(":", 1)[1].strip()
    return skill_file.parent.name


def repo_version(repo_root: Path) -> str:
    return (repo_root / "VERSION").read_text(encoding="utf-8").strip()


def iso_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def release_manifest(repo_root: Path) -> dict:
    return read_json(repo_root / "release" / "release-manifest.json")


def relative_to_root(path: Path, root: Path) -> str:
    return str(path.resolve().relative_to(root.resolve())).replace("\\", "/")


def current_storage_root(target_root: Path) -> Path:
    return target_root / STORAGE_DIR_NAME


def planned_backup_path(path: Path, target_root: Path, backup_root: Path) -> str:
    return str(backup_root / Path(relative_to_root(path, target_root)))


def existing_conflicts(path: Path, legacy_paths: list[Path]) -> list[Path]:
    return [candidate for candidate in [path, *legacy_paths] if candidate.exists()]


def backup_and_remove_path(path: Path, target_root: Path, backup_root: Path) -> str:
    backup_path = backup_existing_path(path, target_root, backup_root)
    if path.is_dir():
        shutil.rmtree(path)
    else:
        path.unlink()
    return str(backup_path)


def backup_existing_path(path: Path, target_root: Path, backup_root: Path) -> str | None:
    if not path.exists():
        return None
    relative_path = Path(relative_to_root(path, target_root))
    backup_path = backup_root / relative_path
    if backup_path.exists():
        if backup_path.is_dir():
            shutil.rmtree(backup_path)
        else:
            backup_path.unlink()
    backup_path.parent.mkdir(parents=True, exist_ok=True)
    if path.is_dir():
        shutil.copytree(path, backup_path)
    else:
        shutil.copy2(path, backup_path)
    return str(backup_path)


def write_install_receipt(
    receipt_path: Path,
    host: str,
    target: Path,
    pack_name: str,
    selected_skills: list[str],
    selected_workflows: list[str],
    actions: list[dict[str, object]],
    version: str,
    receipt_schema_version: int,
    backup_root: Path | None,
) -> None:
    payload = {
        "repo_name": REPO_ID,
        "repo_display_name": REPO_DISPLAY_NAME,
        "repo_version": version,
        "receipt_schema_version": receipt_schema_version,
        "host": host,
        "target_root": str(target),
        "pack": pack_name,
        "selected_skills": selected_skills,
        "selected_workflows": selected_workflows,
        "installed_at": iso_now(),
        "rollback_supported": True,
        "backup_root": str(backup_root) if backup_root else None,
        "rolled_back_at": None,
        "actions": actions,
    }
    receipt_path.parent.mkdir(parents=True, exist_ok=True)
    receipt_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def render_cursor_rule(skill_name: str, description: str, source_text: str) -> str:
    return "\n".join(
        [
            "---",
            f"description: Generated from {REPO_DISPLAY_NAME} for {skill_name}",
            "globs:",
            "alwaysApply: false",
            "---",
            "",
            f"# {skill_name}",
            "",
            f"Description: {description}",
            "",
            "Source excerpt:",
            "",
            source_text,
            "",
        ]
    )


def render_cursor_workflow_rule(workflow_id: str, description_en: str, source_text_en: str, source_text_zh: str) -> str:
    return "\n".join(
        [
            "---",
            f"description: Generated workflow glue from {REPO_DISPLAY_NAME} for {workflow_id}",
            "globs:",
            "alwaysApply: false",
            "---",
            "",
            f"# Workflow: {workflow_id}",
            "",
            f"English summary: {description_en}",
            "",
            "Use this workflow rule when the task matches the sequence below.",
            "",
            "## English source",
            "",
            source_text_en.strip(),
            "",
            "## 中文来源",
            "",
            source_text_zh.strip(),
            "",
        ]
    )


def render_gemini_context(
    pack_name: str,
    skill_payloads: list[tuple[str, str]],
    workflow_payloads: list[tuple[str, str, str]],
) -> str:
    lines = [
        f"# {REPO_DISPLAY_NAME} Export — {pack_name}",
        "",
        f"This file is generated from the public {REPO_DISPLAY_NAME} catalog.",
        "Only generic, reusable guidance is included.",
        "",
        "## Included skills",
    ]
    for skill_name, description in skill_payloads:
        lines.append(f"- `{skill_name}` — {description}")
    if workflow_payloads:
        lines.extend(["", "## Included workflows"])
        for workflow_id, description_en, _ in workflow_payloads:
            lines.append(f"- `{workflow_id}` — {description_en}")
    lines.extend(["", "## Guidance", ""])
    for skill_name, description in skill_payloads:
        lines.append(f"### {skill_name}")
        lines.append(description)
        lines.append("")
    if workflow_payloads:
        lines.extend(["## Workflow guidance", ""])
        for workflow_id, _, workflow_text in workflow_payloads:
            lines.append(f"### {workflow_id}")
            lines.append(workflow_text.strip())
            lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def render_codex_workflow_skill(
    workflow_id: str,
    summary_en: str,
    summary_zh: str,
    source_text_en: str,
    source_text_zh: str,
    recommended_scripts: list[str],
) -> str:
    description = (
        f"Use when you need to {summary_en.rstrip('.').lower()}. "
        f"Prefer this generated `{REPO_DISPLAY_NAME}` workflow skill when the task matches `{workflow_id}`. "
        "Do not use for unrelated coding tasks."
    )
    lines = [
        "---",
        f"name: {REPO_ID}-workflow-{workflow_id}",
        f"description: {json.dumps(description, ensure_ascii=False)}",
        "---",
        "",
        f"# {REPO_DISPLAY_NAME} workflow: {workflow_id}",
        "",
        f"This generated Codex skill packages a reusable workflow glue asset from {REPO_DISPLAY_NAME}.",
        "",
        "## Trigger summary",
        f"- English: {summary_en}",
        f"- 中文：{summary_zh}",
    ]
    if recommended_scripts:
        lines.extend(["", "## Recommended scripts"])
        lines.extend([f"- `{path}`" for path in recommended_scripts])
    lines.extend(
        [
            "",
            "## English workflow asset",
            "",
            source_text_en.strip(),
            "",
            "## 中文工作流资产",
            "",
            source_text_zh.strip(),
            "",
            "## Output contract",
            "",
            "- Summarize what you ran.",
            "- Name the files or paths refreshed.",
            "- Call out remaining gaps or blockers before claiming the workflow is done.",
            "",
        ]
    )
    return "\n".join(lines)


def render_codex_workflow_metadata(workflow_id: str, summary_en: str) -> str:
    lines = [
        "interface:",
        f"  display_name: {json.dumps(f'{REPO_DISPLAY_NAME} / {workflow_id}', ensure_ascii=False)}",
        f"  short_description: {json.dumps(summary_en, ensure_ascii=False)}",
        "policy:",
        "  allow_implicit_invocation: true",
        "",
    ]
    return "\n".join(lines)


def ensure_copilot_skill_file(dst: Path) -> None:
    upper = dst / "SKILL.md"
    lower = dst / "skill.md"
    if not upper.exists():
        return
    if os.path.normcase(str(upper)) == os.path.normcase(str(lower)):
        content = upper.read_text(encoding="utf-8")
        upper.unlink()
        lower.write_text(content, encoding="utf-8")
        return
    shutil.copyfile(upper, lower)


def render_claude_command(workflow_id: str, description: str, source_text: str) -> str:
    return "\n".join(
        [
            "---",
            f"description: {description}",
            "---",
            "",
            f"# {workflow_id}",
            "",
            "Use this workflow when the task matches the command purpose below.",
            "",
            source_text.strip(),
            "",
        ]
    )


def render_copilot_agent(workflow_id: str, description: str, source_text: str) -> str:
    return "\n".join(
        [
            "---",
            f"name: {workflow_id}",
            f"description: {description}",
            "---",
            "",
            f"You are the `{workflow_id}` workflow agent from {REPO_DISPLAY_NAME}.",
            "",
            "Follow the workflow below carefully and keep your output concise, evidence-based, and repository-aware.",
            "",
            source_text.strip(),
            "",
        ]
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Install or export an {REPO_DISPLAY_NAME} pack for a target host.")
    parser.add_argument("--host", choices=["codex", "claude", "copilot", "cursor", "gemini-cli"])
    parser.add_argument("--target", help="Target project or workspace root.")
    parser.add_argument("--pack", help="Pack name from packs/<pack>/manifest.json.")
    parser.add_argument("--skill", action="append", default=[], help="Extra individual skills to export.")
    parser.add_argument("--force", action="store_true", help="Overwrite existing exported files.")
    parser.add_argument("--dry-run", action="store_true", help="Print actions without writing files.")
    parser.add_argument("--list-packs", action="store_true", help="List installable and catalog packs.")
    parser.add_argument("--list-hosts", action="store_true", help="List supported hosts and adapter levels.")
    parser.add_argument("--list-workflows", action="store_true", help="List public-ready workflow glue assets.")
    parser.add_argument("--include-workflows", action="store_true", help="Also export all public-ready workflow assets when supported by the host.")
    parser.add_argument("--workflow", action="append", default=[], help="Extra individual workflows to export.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    version = repo_version(repo_root)
    release = release_manifest(repo_root)
    hosts = {item["name"]: item for item in read_json(repo_root / "catalog" / "hosts.json")["hosts"]}
    packs = {item["name"]: item for item in read_json(repo_root / "catalog" / "packs.json")["packs"]}
    workflows = {item["id"]: item for item in read_json(repo_root / "catalog" / "workflows.json")["workflows"]}

    if args.list_hosts:
        print(json.dumps({"repo_version": version, "hosts": list(hosts.values())}, ensure_ascii=False, indent=2))
        return 0

    if args.list_packs:
        print(json.dumps({"repo_version": version, "packs": list(packs.values())}, ensure_ascii=False, indent=2))
        return 0

    if args.list_workflows:
        print(json.dumps({"repo_version": version, "workflows": list(workflows.values())}, ensure_ascii=False, indent=2))
        return 0

    if not args.host or not args.target:
        raise SystemExit("--host and --target are required unless using --list-packs, --list-hosts, or --list-workflows.")

    if args.pack:
        if args.pack not in packs:
            raise SystemExit(f"Unknown pack: {args.pack}")
        manifest_path = packs[args.pack]["installable_manifest"]
        if not manifest_path:
            raise SystemExit(f"Pack '{args.pack}' is catalog-only and not installable yet.")
        manifest = read_json(repo_root / manifest_path)
        selected_skills = list(manifest["skills"])
        pack_name = manifest["name"]
    else:
        selected_skills = []
        pack_name = "ad-hoc-export"

    selected_skills.extend(args.skill)
    selected_skills = list(dict.fromkeys(selected_skills))
    selected_workflows = list(dict.fromkeys((list(workflows) if args.include_workflows else []) + args.workflow))
    if not selected_skills and not selected_workflows:
        raise SystemExit("Select at least one pack, one --skill, or one workflow export option.")

    missing = [name for name in selected_skills if not (repo_root / "skills" / name / "SKILL.md").exists()]
    if missing:
        raise SystemExit(f"Missing public-ready skills: {', '.join(missing)}")
    missing_workflows = [name for name in selected_workflows if name not in workflows]
    if missing_workflows:
        raise SystemExit(f"Missing public-ready workflows: {', '.join(missing_workflows)}")

    host = hosts[args.host]
    target_root = Path(args.target)
    actions: list[dict[str, object]] = []
    receipt_name = f"{args.host}-{pack_name}.json"
    receipt_path = current_storage_root(target_root) / "receipts" / receipt_name
    backup_root = current_storage_root(target_root) / "backups" / f"{args.host}-{pack_name}"

    if not args.dry_run and args.force and backup_root.exists():
        shutil.rmtree(backup_root)

    if selected_skills and host["adapter_type"].startswith("native-copy"):
        export_root = target_root / host["target_root"]
        for skill_name in selected_skills:
            src = repo_root / "skills" / skill_name
            dst = export_root / skill_name
            action: dict[str, object] = {
                "type": "copy",
                "name": skill_name,
                "path": str(dst),
                "existed_before": dst.exists(),
                "backup_path": None,
            }
            if dst.exists():
                if not args.force:
                    raise SystemExit(f"Destination already exists: {dst}. Re-run with --force to replace it.")
                action["backup_path"] = str(backup_root / Path(relative_to_root(dst, target_root)))
            actions.append(action)
            if args.dry_run:
                continue
            if dst.exists():
                action["backup_path"] = backup_existing_path(dst, target_root, backup_root)
                shutil.rmtree(dst)
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copytree(src, dst)
            if args.host == "copilot":
                ensure_copilot_skill_file(dst)
    elif selected_skills and args.host == "cursor":
        export_root = target_root / host["target_root"]
        for skill_name in selected_skills:
            src_skill = repo_root / "skills" / skill_name / "SKILL.md"
            text = src_skill.read_text(encoding="utf-8")
            dst = export_root / f"{REPO_ID}-{skill_name}.mdc"
            legacy_paths = [export_root / f"{legacy_repo_id}-{skill_name}.mdc" for legacy_repo_id in LEGACY_REPO_IDS]
            conflicts = existing_conflicts(dst, legacy_paths)
            action = {
                "type": "generate",
                "name": skill_name,
                "path": str(dst),
                "existed_before": dst.exists(),
                "backup_path": None,
                "legacy_backups": [],
            }
            if conflicts:
                if not args.force:
                    joined = ", ".join(str(item) for item in conflicts)
                    raise SystemExit(f"Destination already exists: {joined}. Re-run with --force to replace it.")
                if dst.exists():
                    action["backup_path"] = planned_backup_path(dst, target_root, backup_root)
                action["legacy_backups"] = [
                    {"path": str(path), "backup_path": planned_backup_path(path, target_root, backup_root)}
                    for path in legacy_paths
                    if path.exists()
                ]
            actions.append(action)
            if args.dry_run:
                continue
            if dst.exists():
                action["backup_path"] = backup_and_remove_path(dst, target_root, backup_root)
            legacy_backups = []
            for legacy_path in legacy_paths:
                if legacy_path.exists():
                    legacy_backups.append(
                        {"path": str(legacy_path), "backup_path": backup_and_remove_path(legacy_path, target_root, backup_root)}
                    )
            action["legacy_backups"] = legacy_backups
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_text(render_cursor_rule(skill_name, skill_description(src_skill), text), encoding="utf-8")
    elif selected_skills and args.host == "gemini-cli":
        pass
    elif selected_skills:
        raise SystemExit(f"Unsupported host: {args.host}")

    if selected_workflows:
        if args.host == "codex":
            export_root = target_root / host["target_root"]
            for workflow_id in selected_workflows:
                workflow = workflows[workflow_id]
                source_path_en = repo_root / workflow["entry_file"]
                source_path_zh = repo_root / workflow["entry_file_zh"]
                dst = export_root / f"{REPO_ID}-workflow-{workflow_id}"
                legacy_paths = [
                    export_root / f"{legacy_repo_id}-workflow-{workflow_id}" for legacy_repo_id in LEGACY_REPO_IDS
                ]
                conflicts = existing_conflicts(dst, legacy_paths)
                action = {
                    "type": "generate-workflow",
                    "name": workflow_id,
                    "path": str(dst),
                    "existed_before": dst.exists(),
                    "backup_path": None,
                    "legacy_backups": [],
                    "generated_files": ["SKILL.md", "agents/openai.yaml"],
                }
                if conflicts:
                    if not args.force:
                        joined = ", ".join(str(item) for item in conflicts)
                        raise SystemExit(f"Destination already exists: {joined}. Re-run with --force to replace it.")
                    if dst.exists():
                        action["backup_path"] = planned_backup_path(dst, target_root, backup_root)
                    action["legacy_backups"] = [
                        {"path": str(path), "backup_path": planned_backup_path(path, target_root, backup_root)}
                        for path in legacy_paths
                        if path.exists()
                    ]
                actions.append(action)
                if args.dry_run:
                    continue
                if dst.exists():
                    action["backup_path"] = backup_and_remove_path(dst, target_root, backup_root)
                legacy_backups = []
                for legacy_path in legacy_paths:
                    if legacy_path.exists():
                        legacy_backups.append(
                            {"path": str(legacy_path), "backup_path": backup_and_remove_path(legacy_path, target_root, backup_root)}
                        )
                action["legacy_backups"] = legacy_backups
                dst.mkdir(parents=True, exist_ok=True)
                (dst / "SKILL.md").write_text(
                    render_codex_workflow_skill(
                        workflow_id,
                        workflow["summary_en"],
                        workflow["summary_zh"],
                        source_path_en.read_text(encoding="utf-8"),
                        source_path_zh.read_text(encoding="utf-8"),
                        workflow.get("recommended_scripts", []),
                    ),
                    encoding="utf-8",
                )
                agents_dir = dst / "agents"
                agents_dir.mkdir(parents=True, exist_ok=True)
                (agents_dir / "openai.yaml").write_text(
                    render_codex_workflow_metadata(workflow_id, workflow["summary_en"]),
                    encoding="utf-8",
                )
        elif args.host == "claude":
            export_root = target_root / ".claude" / "commands" / REPO_ID
            legacy_roots = [target_root / ".claude" / "commands" / legacy_repo_id for legacy_repo_id in LEGACY_REPO_IDS]
            for workflow_id in selected_workflows:
                workflow = workflows[workflow_id]
                source_path = repo_root / workflow["entry_file"]
                dst = export_root / f"{workflow_id}.md"
                legacy_paths = [root / f"{workflow_id}.md" for root in legacy_roots]
                conflicts = existing_conflicts(dst, legacy_paths)
                action = {
                    "type": "generate-workflow",
                    "name": workflow_id,
                    "path": str(dst),
                    "existed_before": dst.exists(),
                    "backup_path": None,
                    "legacy_backups": [],
                }
                if conflicts:
                    if not args.force:
                        joined = ", ".join(str(item) for item in conflicts)
                        raise SystemExit(f"Destination already exists: {joined}. Re-run with --force to replace it.")
                    if dst.exists():
                        action["backup_path"] = planned_backup_path(dst, target_root, backup_root)
                    action["legacy_backups"] = [
                        {"path": str(path), "backup_path": planned_backup_path(path, target_root, backup_root)}
                        for path in legacy_paths
                        if path.exists()
                    ]
                actions.append(action)
                if args.dry_run:
                    continue
                if dst.exists():
                    action["backup_path"] = backup_and_remove_path(dst, target_root, backup_root)
                legacy_backups = []
                for legacy_path in legacy_paths:
                    if legacy_path.exists():
                        legacy_backups.append(
                            {"path": str(legacy_path), "backup_path": backup_and_remove_path(legacy_path, target_root, backup_root)}
                        )
                action["legacy_backups"] = legacy_backups
                dst.parent.mkdir(parents=True, exist_ok=True)
                dst.write_text(
                    render_claude_command(workflow_id, workflow["summary_en"], source_path.read_text(encoding="utf-8")),
                    encoding="utf-8",
                )
        elif args.host == "copilot":
            export_root = target_root / ".github" / "agents"
            for workflow_id in selected_workflows:
                workflow = workflows[workflow_id]
                source_path = repo_root / workflow["entry_file"]
                dst = export_root / f"{REPO_ID}-{workflow_id}.agent.md"
                legacy_paths = [export_root / f"{legacy_repo_id}-{workflow_id}.agent.md" for legacy_repo_id in LEGACY_REPO_IDS]
                conflicts = existing_conflicts(dst, legacy_paths)
                action = {
                    "type": "generate-workflow",
                    "name": workflow_id,
                    "path": str(dst),
                    "existed_before": dst.exists(),
                    "backup_path": None,
                    "legacy_backups": [],
                }
                if conflicts:
                    if not args.force:
                        joined = ", ".join(str(item) for item in conflicts)
                        raise SystemExit(f"Destination already exists: {joined}. Re-run with --force to replace it.")
                    if dst.exists():
                        action["backup_path"] = planned_backup_path(dst, target_root, backup_root)
                    action["legacy_backups"] = [
                        {"path": str(path), "backup_path": planned_backup_path(path, target_root, backup_root)}
                        for path in legacy_paths
                        if path.exists()
                    ]
                actions.append(action)
                if args.dry_run:
                    continue
                if dst.exists():
                    action["backup_path"] = backup_and_remove_path(dst, target_root, backup_root)
                legacy_backups = []
                for legacy_path in legacy_paths:
                    if legacy_path.exists():
                        legacy_backups.append(
                            {"path": str(legacy_path), "backup_path": backup_and_remove_path(legacy_path, target_root, backup_root)}
                        )
                action["legacy_backups"] = legacy_backups
                dst.parent.mkdir(parents=True, exist_ok=True)
                dst.write_text(
                    render_copilot_agent(workflow_id, workflow["summary_en"], source_path.read_text(encoding="utf-8")),
                    encoding="utf-8",
                )
        elif args.host == "cursor":
            export_root = target_root / ".cursor" / "rules"
            for workflow_id in selected_workflows:
                workflow = workflows[workflow_id]
                source_path_en = repo_root / workflow["entry_file"]
                source_path_zh = repo_root / workflow["entry_file_zh"]
                dst = export_root / f"{REPO_ID}-workflow-{workflow_id}.mdc"
                legacy_paths = [
                    export_root / f"{legacy_repo_id}-workflow-{workflow_id}.mdc" for legacy_repo_id in LEGACY_REPO_IDS
                ]
                conflicts = existing_conflicts(dst, legacy_paths)
                action = {
                    "type": "generate-workflow",
                    "name": workflow_id,
                    "path": str(dst),
                    "existed_before": dst.exists(),
                    "backup_path": None,
                    "legacy_backups": [],
                }
                if conflicts:
                    if not args.force:
                        joined = ", ".join(str(item) for item in conflicts)
                        raise SystemExit(f"Destination already exists: {joined}. Re-run with --force to replace it.")
                    if dst.exists():
                        action["backup_path"] = planned_backup_path(dst, target_root, backup_root)
                    action["legacy_backups"] = [
                        {"path": str(path), "backup_path": planned_backup_path(path, target_root, backup_root)}
                        for path in legacy_paths
                        if path.exists()
                    ]
                actions.append(action)
                if args.dry_run:
                    continue
                if dst.exists():
                    action["backup_path"] = backup_and_remove_path(dst, target_root, backup_root)
                legacy_backups = []
                for legacy_path in legacy_paths:
                    if legacy_path.exists():
                        legacy_backups.append(
                            {"path": str(legacy_path), "backup_path": backup_and_remove_path(legacy_path, target_root, backup_root)}
                        )
                action["legacy_backups"] = legacy_backups
                dst.parent.mkdir(parents=True, exist_ok=True)
                dst.write_text(
                    render_cursor_workflow_rule(
                        workflow_id,
                        workflow["summary_en"],
                        source_path_en.read_text(encoding="utf-8"),
                        source_path_zh.read_text(encoding="utf-8"),
                    ),
                    encoding="utf-8",
                )
        elif args.host == "gemini-cli":
            pass
        else:
            raise SystemExit(
                "Workflow export is currently supported only for Codex, Claude Code, GitHub Copilot, Cursor, and Gemini CLI."
            )

    if args.host == "gemini-cli" and (selected_skills or selected_workflows):
        export_root = target_root / host["target_root"]
        dst = export_root / "GEMINI.md"
        action = {
            "type": "generate",
            "name": pack_name,
            "path": str(dst),
            "existed_before": dst.exists(),
            "backup_path": None,
        }
        if dst.exists():
            if not args.force:
                raise SystemExit(f"Destination already exists: {dst}. Re-run with --force to replace it.")
            action["backup_path"] = str(backup_root / Path(relative_to_root(dst, target_root)))
        actions.append(action)
        if not args.dry_run:
            if dst.exists():
                action["backup_path"] = backup_existing_path(dst, target_root, backup_root)
            export_root.mkdir(parents=True, exist_ok=True)
            skill_payloads = []
            for skill_name in selected_skills:
                src_skill = repo_root / "skills" / skill_name / "SKILL.md"
                skill_payloads.append((skill_name, skill_description(src_skill)))
            workflow_payloads = []
            for workflow_id in selected_workflows:
                workflow = workflows[workflow_id]
                workflow_payloads.append(
                    (
                        workflow_id,
                        workflow["summary_en"],
                        (repo_root / workflow["entry_file"]).read_text(encoding="utf-8")
                        + "\n\n## 中文来源\n\n"
                        + (repo_root / workflow["entry_file_zh"]).read_text(encoding="utf-8"),
                    )
                )
            dst.write_text(render_gemini_context(pack_name, skill_payloads, workflow_payloads), encoding="utf-8")

    if not args.dry_run:
        has_any_backup = any(item.get("backup_path") or item.get("legacy_backups") for item in actions)
        write_install_receipt(
            receipt_path,
            args.host,
            target_root,
            pack_name,
            selected_skills,
            selected_workflows,
            actions,
            version,
            int(release.get("install_receipt_schema_version", 1)),
            backup_root if has_any_backup else None,
        )

    print(
        json.dumps(
            {
                "repo_version": version,
                "host": args.host,
                "pack": pack_name,
                "selected_skills": selected_skills,
                "selected_workflows": selected_workflows,
                "dry_run": args.dry_run,
                "actions": actions,
                "install_receipt": str(receipt_path),
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
