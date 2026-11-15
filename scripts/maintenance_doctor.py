from __future__ import annotations

import argparse
import json
from pathlib import Path


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def main() -> int:
    parser = argparse.ArgumentParser(description="Suggest which repo assets must be reviewed after changing skills, packs, or hosts.")
    parser.add_argument("--changed-skill", action="append", default=[])
    parser.add_argument("--changed-pack", action="append", default=[])
    parser.add_argument("--changed-host", action="append", default=[])
    parser.add_argument("--json", action="store_true", help="Print machine-readable JSON instead of Markdown.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    catalog = read_json(repo_root / "catalog" / "skills-catalog.json")
    packs = {item["name"]: item for item in read_json(repo_root / "catalog" / "packs.json")["packs"]}
    hosts = {item["name"]: item for item in read_json(repo_root / "catalog" / "hosts.json")["hosts"]}
    skill_index = {item["name"]: item for item in catalog["skills"]}

    review_files = {
        "README.md",
        "README.zh-CN.md",
        "catalog/skills-catalog.json",
        "catalog/packs.json",
        "docs/BENCHMARKS.md",
        "docs/BENCHMARKS.zh-CN.md",
        "docs/SUPPORT_MATRIX.md",
        "docs/SUPPORT_MATRIX.zh-CN.md",
    }
    touched_packs = set(args.changed_pack)
    benchmark_suites = set()

    for skill_name in args.changed_skill:
        entry = skill_index.get(skill_name)
        if not entry:
            review_files.add(f"skills/{skill_name}/SKILL.md")
            continue
        if entry.get("public_path"):
            review_files.add(entry["public_path"])
        for pack_name in entry.get("packs", []):
            touched_packs.add(pack_name)

    for pack_name in sorted(touched_packs):
        review_files.add(f"packs/{pack_name}/manifest.json")
        pack = packs.get(pack_name)
        if pack:
            benchmark_suites.update(pack.get("benchmark_suites", []))

    for host_name in args.changed_host:
        if host_name in hosts:
            review_files.add("catalog/hosts.json")
            review_files.add("docs/SUPPORT_MATRIX.md")
            review_files.add("docs/SUPPORT_MATRIX.zh-CN.md")
            review_files.add("docs/INSTALL.md")
            review_files.add("docs/INSTALL.zh-CN.md")
            review_files.add("docs/WORKFLOW_GLUE.md")
            review_files.add("docs/WORKFLOW_GLUE.zh-CN.md")
            review_files.add("docs/WORKFLOW_GLUE_EVIDENCE.md")
            review_files.add("docs/WORKFLOW_GLUE_EVIDENCE.zh-CN.md")
            review_files.add("docs/WORKFLOW_EVIDENCE_PLAYBOOK.md")
            review_files.add("docs/WORKFLOW_EVIDENCE_PLAYBOOK.zh-CN.md")

    for suite_name in sorted(benchmark_suites):
        review_files.add(f"benchmarks/cases/{suite_name}.json")

    payload = {
        "changed_skills": args.changed_skill,
        "changed_packs": sorted(touched_packs),
        "changed_hosts": args.changed_host,
        "review_files": sorted(review_files),
        "benchmark_suites": sorted(benchmark_suites),
        "recommended_commands": [],
        "note": "Advisory impact list only; no checks ran. Select validation only for requested acceptance or project requirements.",
    }

    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0

    lines = ["# Maintenance Doctor", "", "## Review files"]
    lines.extend([f"- `{item}`" for item in payload["review_files"]])
    if payload["benchmark_suites"]:
        lines.extend(["", "## Benchmark suites to revisit"])
        lines.extend([f"- `{item}`" for item in payload["benchmark_suites"]])
    lines.extend(["", payload["note"]])
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
