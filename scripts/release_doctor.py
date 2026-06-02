from __future__ import annotations

import argparse
import json
from pathlib import Path


REQUIRED_DOCS = [
    "README.md",
    "README.zh-CN.md",
    "CHANGELOG.md",
    "docs/GITHUB_LAUNCH_KIT.md",
    "docs/GITHUB_LAUNCH_KIT.zh-CN.md",
    "docs/INSTALL.md",
    "docs/INSTALL.zh-CN.md",
    "docs/AGENT_HARNESS.md",
    "docs/AGENT_HARNESS.zh-CN.md",
    "docs/BENCHMARKS.md",
    "docs/BENCHMARKS.zh-CN.md",
    "docs/BENCHMARK_RUNS.md",
    "docs/BENCHMARK_RUNS.zh-CN.md",
    "docs/BENCHMARK_PLAYBOOK.md",
    "docs/BENCHMARK_PLAYBOOK.zh-CN.md",
    "docs/SIMULATED_BENCHMARKS.md",
    "docs/SIMULATED_BENCHMARKS.zh-CN.md",
    "docs/COMPARISON.md",
    "docs/COMPARISON.zh-CN.md",
    "docs/WORKFLOW_GLUE.md",
    "docs/WORKFLOW_GLUE.zh-CN.md",
    "docs/WORKFLOW_GLUE_EVIDENCE.md",
    "docs/WORKFLOW_GLUE_EVIDENCE.zh-CN.md",
    "docs/WORKFLOW_EVIDENCE_PLAYBOOK.md",
    "docs/WORKFLOW_EVIDENCE_PLAYBOOK.zh-CN.md",
    "docs/SUPPORT_MATRIX.md",
    "docs/SUPPORT_MATRIX.zh-CN.md",
    "docs/COMMUNITY.md",
    "docs/COMMUNITY.zh-CN.md",
]


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def has_placeholder_text(path: Path) -> bool:
    text = path.read_text(encoding="utf-8")
    return "????" in text or "\ufffd" in text


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate release readiness for Agent Foundry.")
    parser.add_argument("--json", action="store_true", help="Print machine-readable JSON.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    version = (repo_root / "VERSION").read_text(encoding="utf-8").strip()

    json_files = sorted(repo_root.rglob("*.json"))
    for path in json_files:
        json.loads(path.read_text(encoding="utf-8"))

    skills_catalog = read_json(repo_root / "catalog" / "skills-catalog.json")
    release_manifest = read_json(repo_root / "release" / "release-manifest.json")
    packs = read_json(repo_root / "catalog" / "packs.json")["packs"]
    public_ready = [item for item in skills_catalog["skills"] if item["status"] == "public-ready"]
    public_skill_files = sorted((repo_root / "skills").glob("*/SKILL.md"))
    text_assets = (
        [repo_root / path for path in REQUIRED_DOCS]
        + sorted(repo_root.rglob("*.md"))
        + sorted(repo_root.rglob("*.json"))
        + sorted(repo_root.rglob("*.yml"))
        + sorted(repo_root.rglob("*.yaml"))
        + sorted(repo_root.rglob("*.txt"))
    )
    placeholder_assets = sorted(
        {
            str(path.relative_to(repo_root))
            for path in text_assets
            if path.exists() and has_placeholder_text(path)
        }
    )

    missing_docs = [doc for doc in REQUIRED_DOCS if not (repo_root / doc).exists()]
    version_mismatches = []
    missing_release_pack_versions = []
    for pack in packs:
        manifest_path = pack.get("installable_manifest")
        if not manifest_path:
            continue
        manifest = read_json(repo_root / manifest_path)
        if manifest["version"] != version:
            version_mismatches.append(manifest_path)
        if pack["name"] not in release_manifest["stable_pack_versions"]:
            missing_release_pack_versions.append(pack["name"])
    if release_manifest["repo_version"] != version:
        version_mismatches.append("release/release-manifest.json")
    example_scorecard = read_json(repo_root / "benchmarks" / "results" / "example-scorecard.json")
    if example_scorecard["repo_version"] != version:
        version_mismatches.append("benchmarks/results/example-scorecard.json")

    missing_public = sorted({item["name"] for item in public_ready} - {path.parent.name for path in public_skill_files})

    payload = {
        "repo_version": version,
        "json_files": len(json_files),
        "public_ready_catalog_count": len(public_ready),
        "public_ready_file_count": len(public_skill_files),
        "missing_docs": missing_docs,
        "missing_public_skill_files": missing_public,
        "placeholder_assets": placeholder_assets,
        "version_mismatches": version_mismatches,
        "missing_release_pack_versions": missing_release_pack_versions,
        "stable_pack_count": sum(1 for item in packs if item.get("installable_manifest")),
        "status": "ok"
        if not missing_docs
        and not missing_public
        and not placeholder_assets
        and not version_mismatches
        and not missing_release_pack_versions
        else "needs-fix",
    }

    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0

    lines = [
        "# Release Doctor",
        "",
        f"- Repo version: `{payload['repo_version']}`",
        f"- JSON files parsed: `{payload['json_files']}`",
        f"- Public-ready skills: `{payload['public_ready_file_count']}` / `{payload['public_ready_catalog_count']}`",
        f"- Stable packs: `{payload['stable_pack_count']}`",
        f"- Status: `{payload['status']}`",
    ]
    if payload["missing_docs"]:
        lines.extend(["", "## Missing docs"])
        lines.extend([f"- `{item}`" for item in payload["missing_docs"]])
    if payload["missing_public_skill_files"]:
        lines.extend(["", "## Missing public-ready skill files"])
        lines.extend([f"- `{item}`" for item in payload["missing_public_skill_files"]])
    if payload["placeholder_assets"]:
        lines.extend(["", "## Placeholder or corrupted text detected"])
        lines.extend([f"- `{item}`" for item in payload["placeholder_assets"]])
    if payload["version_mismatches"]:
        lines.extend(["", "## Version mismatches"])
        lines.extend([f"- `{item}`" for item in payload["version_mismatches"]])
    if payload["missing_release_pack_versions"]:
        lines.extend(["", "## Missing release manifest pack versions"])
        lines.extend([f"- `{item}`" for item in payload["missing_release_pack_versions"]])
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
