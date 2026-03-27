from __future__ import annotations

import argparse
import json
from pathlib import Path


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def weighted_score(score: float, weight: int) -> float:
    return round(score * weight / 10, 2)


def main() -> int:
    parser = argparse.ArgumentParser(description="Build a Markdown comparison report from a rubric and scored input JSON.")
    parser.add_argument("--rubric", required=True, help="Path to the comparison rubric JSON.")
    parser.add_argument("--input", required=True, help="Path to the scored comparison input JSON.")
    parser.add_argument("--output", required=True, help="Path to the generated Markdown report.")
    args = parser.parse_args()

    rubric = read_json(Path(args.rubric))
    comparison = read_json(Path(args.input))

    axes = {axis["id"]: axis for axis in rubric["axes"]}
    repos = {repo["id"]: repo for repo in comparison["repos"]}

    scores_by_repo: dict[str, list[dict]] = {repo_id: [] for repo_id in repos}
    for item in comparison["scores"]:
        axis = axes[item["axis_id"]]
        repo = repos[item["repo_id"]]
        enriched = {
            "axis_id": item["axis_id"],
            "axis_title_en": axis["title_en"],
            "axis_title_zh": axis["title_zh"],
            "weight": axis["weight"],
            "score": item["score"],
            "weighted_score": weighted_score(item["score"], axis["weight"]),
            "note_en": item.get("note_en", ""),
            "note_zh": item.get("note_zh", ""),
            "evidence_paths": item.get("evidence_paths", []),
            "repo_name": repo["name"],
        }
        scores_by_repo[item["repo_id"]].append(enriched)

    totals = {}
    for repo_id, items in scores_by_repo.items():
        totals[repo_id] = round(sum(item["weighted_score"] for item in items), 2)

    lines = [
        "# Comparison Report",
        "",
        f"- Status: `{comparison.get('status', 'unknown')}`",
        f"- Generated at: `{comparison.get('generated_at', 'unknown')}`",
        f"- Rubric version: `{rubric.get('version', 'unknown')}`",
        "",
        "## Total weighted scores",
        "| Repo | Weighted total / 100 | Influence note |",
        "|---|---:|---|",
    ]
    for repo_id, repo in repos.items():
        lines.append(
            f"| `{repo['name']}` | {totals.get(repo_id, 0):.2f} | {repo.get('influence_note_en', 'n/a')} |"
        )

    for repo_id, repo in repos.items():
        items = sorted(scores_by_repo[repo_id], key=lambda item: item["axis_id"])
        lines.extend(
            [
                "",
                f"## {repo['name']}",
                "| Axis | Weight | Score / 10 | Weighted | Evidence |",
                "|---|---:|---:|---:|---|",
            ]
        )
        for item in items:
            evidence = "<br>".join(f"`{path}`" for path in item["evidence_paths"]) if item["evidence_paths"] else "n/a"
            lines.append(
                f"| {item['axis_title_en']} | {item['weight']} | {item['score']:.1f} | {item['weighted_score']:.2f} | {evidence} |"
            )
        lines.extend(["", "### Notes"])
        for item in items:
            lines.append(f"- **{item['axis_title_en']}**: {item['note_en']}")
            if item["note_zh"]:
                lines.append(f"  - {item['note_zh']}")

    Path(args.output).write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
