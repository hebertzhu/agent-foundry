"""Read the editable sources and build deterministic, public discovery indexes."""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VERSION = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def encode(value) -> str:
    return json.dumps(value, indent=2, ensure_ascii=False) + "\n"


def check_name(name: str) -> str:
    if not isinstance(name, str) or len(name) > 64 or not SLUG.fullmatch(name):
        raise ValueError(f"Invalid package name: {name!r}")
    return name


def metadata(folder: Path) -> dict:
    # This repository uses a deliberately small YAML subset: a plain name
    # and a JSON-quoted one-line description. Export never evaluates YAML.
    text = (folder / "SKILL.md").read_text(encoding="utf-8")
    head = re.fullmatch(r'---\nname: ([^\n]+)\ndescription: (".*?")\n---\n(.+)', text, re.S)
    if not head or head[1] != folder.name or not head[3].strip():
        raise ValueError(f"Invalid skill entry: {folder}")
    description = json.loads(head[2])
    if not 1 <= len(description.strip()) <= 1024 or any(c in description for c in "<>\r\n"):
        raise ValueError(f"Invalid description: {folder}")
    return {"name": check_name(folder.name), "description": description}


def indexed(items: list[dict], key: str) -> dict[str, dict]:
    result = {}
    for item in items:
        name = check_name(item[key])
        if name in result:
            raise ValueError(f"Duplicate {key}: {name}")
        result[name] = item
    return result


def hosts() -> dict[str, dict]:
    targets = indexed(read_json(ROOT / "catalog/hosts.json")["hosts"], "name")
    for item in targets.values():
        if not re.fullmatch(r"\.[a-z0-9-]+/skills", item["target_root"]):
            raise ValueError(f"Invalid host directory: {item['name']}")
    return targets


def workflows() -> dict[str, dict]:
    return indexed(read_json(ROOT / "catalog/workflows.json")["workflows"], "id")


def packs() -> dict[str, dict]:
    entries = []
    for file in sorted((ROOT / "packs").glob("*/manifest.json")):
        item = read_json(file)
        if item["version"] != VERSION or item["name"] != file.parent.name:
            raise ValueError(f"Manifest name/version mismatch: {file}")
        if not item["skills"] or len(item["skills"]) != len(set(item["skills"])):
            raise ValueError(f"Empty or duplicate membership: {file}")
        entries.append({**item, "installable_manifest": file.relative_to(ROOT).as_posix()})
    return indexed(entries, "name")


def skill_dirs(area: str) -> dict[str, Path]:
    return {check_name(p.parent.name): p.parent for p in sorted((ROOT / area).glob("*/SKILL.md"))}


def pack_guide(manifests: dict, zh: bool) -> str:
    lines = [
        "# 技能包" if zh else "# Skill packs",
        "",
        "[English](PACKS.md) · [安装](INSTALL.zh-CN.md)" if zh else
        "[简体中文](PACKS.zh-CN.md) · [Installation](INSTALL.md)",
        "",
        "按任务选择。可点击包名查看清单，点击技能名查看具体做法。安装不会自动启动工作流。" if zh else
        "Choose by task. Open a pack for its manifest or a skill for its instructions. Installation runs no workflow.",
        "",
        "```bash",
        "python scripts/install_pack.py --host codex --target ../my-project --pack engineering-workflow --dry-run",
        "```",
        "",
        "从 0.1 迁移时，Git 与持续集成能力见 `release-quality`，计划、工作区隔离与委派见 `context-systems`。" if zh else
        "Moving from 0.1? Find Git and CI in `release-quality` and planning, worktree isolation and delegation in `context-systems`.",
    ]
    for name in sorted(manifests, key=lambda n: (n != "engineering-workflow", n)):
        item = manifests[name]
        members = " · ".join(f"[{s}](../skills/{s}/SKILL.md)" for s in item["skills"])
        lines.extend(["", f"## [{name}](../{item['installable_manifest']})", "",
                      item["summary_zh" if zh else "summary_en"], "", members])
    return "\n".join(lines) + "\n"


def build_indexes() -> dict[str, str]:
    manifests = packs()
    host_map = hosts()
    workflows_by_id = workflows()
    roots = skill_dirs("skills")
    flow_dirs = skill_dirs("workflows")
    if set(flow_dirs) != set(workflows_by_id) or set(flow_dirs) & set(roots):
        raise ValueError("Workflow catalog and source directories disagree or overlap skills")
    seen = set(flow_dirs)
    for key, flow in workflows_by_id.items():
        metadata(flow_dirs[key])
        for alias in flow["aliases"]:
            if check_name(alias) in seen:
                raise ValueError(f"Duplicate alias: {alias}")
            seen.add(alias)
    membership = {key: [] for key in roots}
    for name, item in manifests.items():
        for skill in item["skills"]:
            if skill not in roots:
                raise ValueError(f"Unknown skill {skill} in {name}")
            membership[skill].append(name)

    skills = [
        {**metadata(folder), "packs": membership[name], "public_path": f"skills/{name}/SKILL.md"}
        for name, folder in roots.items()
    ]
    return {
        "docs/PACKS.md": pack_guide(manifests, False),
        "docs/PACKS.zh-CN.md": pack_guide(manifests, True),
        "catalog/packs.json": encode({"version": VERSION, "packs": list(manifests.values())}),
        "catalog/skills-catalog.json": encode({"version": VERSION, "skills": skills}),
        "release/release-manifest.json": encode({
            "repo_name": "agent-foundry",
            "repo_version": VERSION,
            "install_receipt_schema_version": 3,
            "packs": list(manifests),
            "skill_count": len(skills),
            "workflows": list(flow_dirs),
            "host_paths": {name: h["target_root"] for name, h in host_map.items()},
        }),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Check discovery indexes against the source directories.")
    parser.add_argument("--write", action="store_true", help="Refresh generated indexes.")
    args = parser.parse_args()
    stale = []
    for name, contents in build_indexes().items():
        path = ROOT / name
        if not path.is_file() or path.read_text(encoding="utf-8") != contents:
            stale.append(name)
            if args.write:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(contents, encoding="utf-8", newline="\n")
    if stale and not args.write:
        print("Stale indexes: " + ", ".join(stale) + ". Run python scripts/catalog.py --write")
        return 1
    print(f"Agent Foundry {VERSION}: {len(skill_dirs('skills'))} skills, {len(packs())} packs, "
          f"{len(workflows())} workflows, {len(hosts())} project targets.")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8", errors="backslashreplace")
    raise SystemExit(main())
