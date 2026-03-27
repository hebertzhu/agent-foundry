from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path


GENERATED_AT = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def pct(value: float) -> str:
    return f"{value * 100:.1f}%"


def ratio(numerator: int, denominator: int) -> float:
    if denominator == 0:
        return 0.0
    return round(numerator / denominator, 3)


def evidence_rank(value: str) -> int:
    return EVIDENCE_RANK.get(value, -1)


def strongest_evidence(values: list[str]) -> str | None:
    if not values:
        return None
    return max(values, key=evidence_rank)


def check(name: str, passed: bool, en: str, zh: str) -> dict:
    return {"name": name, "passed": passed, "requirement_en": en, "requirement_zh": zh}


def evaluate_maturity(summary: dict) -> tuple[dict[str, list[dict]], str]:
    committed_runs = summary["committed_run_count"]
    first_class_hosts = summary["first_class_host_count_with_evidence"]
    generated_hosts = summary["generated_host_count_with_evidence"]
    supported_hosts = summary["supported_host_count_with_evidence"]
    suite_coverage = summary["suite_coverage_count"]
    workflow_coverage = summary["workflow_suite_coverage_count"]
    strongest_rank = evidence_rank(summary.get("strongest_evidence_class") or "")
    report_count = summary["scorecard_count"] + summary["report_count"]

    levels = {
        "bronze": [
            check(
                "committed-runs",
                committed_runs >= 1,
                "At least 1 committed benchmark run manifest.",
                "至少有 1 个已提交的 benchmark run manifest。",
            ),
            check(
                "first-class-host",
                first_class_hosts >= 1,
                "At least 1 first-class host has committed benchmark evidence.",
                "至少有 1 个 first-class 宿主具备已提交 benchmark 证据。",
            ),
            check(
                "suite-coverage",
                suite_coverage >= 2,
                "At least 2 suites are covered by committed runs.",
                "至少有 2 套 suite 被已提交 run 覆盖。",
            ),
            check(
                "generated-output",
                report_count >= 2,
                "At least 1 scorecard and 1 human-readable report are committed.",
                "至少提交了 1 份 scorecard 和 1 份可读报告。",
            ),
        ],
        "silver": [
            check(
                "committed-runs",
                committed_runs >= 2,
                "At least 2 committed benchmark runs exist.",
                "至少有 2 个已提交 benchmark runs。",
            ),
            check(
                "supported-hosts",
                supported_hosts >= 2,
                "At least 2 implemented hosts have committed benchmark evidence.",
                "至少有 2 个已实现宿主具备已提交 benchmark 证据。",
            ),
            check(
                "suite-coverage",
                suite_coverage >= 4,
                "At least 4 suites are covered by committed runs.",
                "至少有 4 套 suite 被已提交 run 覆盖。",
            ),
            check(
                "workflow-suite",
                workflow_coverage >= 1,
                "At least 1 workflow suite is covered by committed runs.",
                "至少有 1 套 workflow suite 被已提交 run 覆盖。",
            ),
            check(
                "semi-automated-or-better",
                strongest_rank >= evidence_rank("semi-automated-host-run"),
                "Strongest committed evidence is semi-automated host run or better.",
                "最强的已提交证据至少达到 semi-automated host run。",
            ),
        ],
        "gold": [
            check(
                "committed-runs",
                committed_runs >= 3,
                "At least 3 committed benchmark runs exist.",
                "至少有 3 个已提交 benchmark runs。",
            ),
            check(
                "supported-hosts",
                supported_hosts >= 3,
                "At least 3 implemented hosts have committed benchmark evidence.",
                "至少有 3 个已实现宿主具备已提交 benchmark 证据。",
            ),
            check(
                "suite-coverage",
                suite_coverage >= 8,
                "At least 8 suites are covered by committed runs.",
                "至少有 8 套 suite 被已提交 run 覆盖。",
            ),
            check(
                "host-mix",
                first_class_hosts >= 1 and generated_hosts >= 1,
                "Evidence includes both first-class and generated hosts.",
                "证据同时覆盖 first-class 与 generated 宿主。",
            ),
            check(
                "automated-adapter",
                strongest_rank >= evidence_rank("automated-adapter-run"),
                "Strongest committed evidence is automated adapter run.",
                "最强的已提交证据达到 automated adapter run。",
            ),
        ],
    }

    current_level = "none"
    for level_name in ("bronze", "silver", "gold"):
        if all(item["passed"] for item in levels[level_name]):
            current_level = level_name

    return levels, current_level


def build_index(repo_root: Path) -> dict:
    version = (repo_root / "VERSION").read_text(encoding="utf-8").strip()
    evidence_levels = {
        item["id"]: item for item in read_json(repo_root / "benchmarks" / "evidence-levels.json")["levels"]
    }
    global EVIDENCE_RANK
    EVIDENCE_RANK = {item_id: index for index, item_id in enumerate(evidence_levels.keys())}
    hosts = {item["name"]: item for item in read_json(repo_root / "catalog" / "hosts.json")["hosts"]}
    supported_hosts = {name: meta for name, meta in hosts.items() if meta.get("level") in {"first-class", "generated"}}
    suite_specs = {item["id"]: item for item in [read_json(path) for path in sorted((repo_root / "benchmarks" / "cases").glob("*.json"))]}

    committed_runs: list[dict] = []
    simulated_bundles: list[dict] = []
    suite_coverage: dict[str, dict] = {}
    host_coverage: dict[str, dict] = {
        name: {
            "host": name,
            "support_level": meta["level"],
            "committed_run_count": 0,
            "suite_count": 0,
            "cases_total": 0,
            "highest_evidence_class": None,
            "benchmark_types": [],
            "notes_en": meta["notes_en"],
            "notes_zh": meta["notes_zh"],
        }
        for name, meta in supported_hosts.items()
    }

    for suite_id, suite_spec in suite_specs.items():
        suite_coverage[suite_id] = {
            "suite_id": suite_id,
            "title_en": suite_spec["title_en"],
            "title_zh": suite_spec["title_zh"],
            "pack": suite_spec["pack"],
            "kind": suite_spec["kind"],
            "cases_total": len(suite_spec["cases"]),
            "run_ids": [],
            "hosts": [],
            "evidence_classes": [],
        }

    for manifest_path in sorted((repo_root / "benchmarks" / "runs").glob("*/manifest.json")):
        manifest = read_json(manifest_path)
        host_name = manifest["host"]
        if host_name not in supported_hosts:
            continue

        benchmark_type = manifest.get("benchmark_type", "manual-transcript-review")
        suite_ids = [item["suite_id"] for item in manifest.get("suite_results", []) if item.get("suite_id") in suite_specs]
        suite_count = len(suite_ids)
        cases_total = sum(len(suite_specs[suite_id]["cases"]) for suite_id in suite_ids)
        packs_covered = sorted({suite_specs[suite_id]["pack"] for suite_id in suite_ids})
        kinds = sorted({suite_specs[suite_id]["kind"] for suite_id in suite_ids})

        committed_runs.append(
            {
                "run_id": manifest["run_id"],
                "host": host_name,
                "support_level": supported_hosts[host_name]["level"],
                "status": manifest.get("status", "manual-run"),
                "benchmark_type": benchmark_type,
                "suite_count": suite_count,
                "cases_total": cases_total,
                "suite_ids": suite_ids,
                "packs_covered": packs_covered,
                "kinds": kinds,
                "notes_en": manifest.get("notes_en", ""),
                "notes_zh": manifest.get("notes_zh", ""),
                "manifest_path": str(manifest_path.relative_to(repo_root)).replace("\\", "/"),
            }
        )

        host_entry = host_coverage[host_name]
        host_entry["committed_run_count"] += 1
        host_entry["suite_count"] += suite_count
        host_entry["cases_total"] += cases_total
        host_entry["benchmark_types"] = sorted(set(host_entry["benchmark_types"]) | {benchmark_type})
        current_strongest = host_entry["highest_evidence_class"]
        if current_strongest is None or evidence_rank(benchmark_type) > evidence_rank(current_strongest):
            host_entry["highest_evidence_class"] = benchmark_type

        for suite_id in suite_ids:
            suite_entry = suite_coverage[suite_id]
            suite_entry["run_ids"] = sorted(set(suite_entry["run_ids"]) | {manifest["run_id"]})
            suite_entry["hosts"] = sorted(set(suite_entry["hosts"]) | {host_name})
            suite_entry["evidence_classes"] = sorted(
                set(suite_entry["evidence_classes"]) | {benchmark_type},
                key=evidence_rank,
            )

    committed_runs = sorted(committed_runs, key=lambda item: (item["host"], item["run_id"]))
    host_coverage_list = [host_coverage[name] for name in sorted(host_coverage)]
    suite_coverage_list = [suite_coverage[name] for name in sorted(suite_coverage)]

    supported_host_count_with_evidence = sum(1 for item in host_coverage_list if item["committed_run_count"] > 0)
    first_class_host_count_with_evidence = sum(
        1 for item in host_coverage_list if item["support_level"] == "first-class" and item["committed_run_count"] > 0
    )
    generated_host_count_with_evidence = sum(
        1 for item in host_coverage_list if item["support_level"] == "generated" and item["committed_run_count"] > 0
    )
    suite_coverage_count = sum(1 for item in suite_coverage_list if item["run_ids"])
    workflow_suite_coverage_count = sum(1 for item in suite_coverage_list if item["kind"] == "workflow" and item["run_ids"])
    strongest = strongest_evidence([item["benchmark_type"] for item in committed_runs])
    scorecard_count = len(list((repo_root / "benchmarks" / "results").glob("*-scorecard.json")))
    report_count = len(list((repo_root / "benchmarks" / "results").glob("*-report.md")))
    simulated_root = repo_root / "benchmarks" / "simulated"
    if simulated_root.exists():
        for manifest_path in sorted(simulated_root.glob("*/manifest.json")):
            manifest = read_json(manifest_path)
            evidence_class = manifest.get("evidence_class")
            simulated_bundles.append(
                {
                    "bundle_id": manifest["bundle_id"],
                    "evidence_class": evidence_class,
                    "tier": evidence_levels.get(evidence_class, {}).get("tier", "unknown"),
                    "counts_toward_maturity": evidence_levels.get(evidence_class, {}).get("counts_toward_maturity", False),
                    "hosts": manifest.get("hosts", []),
                    "suite_count": len(manifest.get("suite_refs", [])),
                    "scorecard": manifest.get("scorecard"),
                    "report": manifest.get("report"),
                    "report_zh": manifest.get("report_zh"),
                    "purpose_en": manifest.get("purpose_en", ""),
                    "purpose_zh": manifest.get("purpose_zh", ""),
                    "manifest_path": str(manifest_path.relative_to(repo_root)).replace("\\", "/"),
                }
            )

    summary = {
        "committed_run_count": len(committed_runs),
        "simulated_bundle_count": len(simulated_bundles),
        "suite_coverage_count": suite_coverage_count,
        "suite_total": len(suite_specs),
        "suite_coverage_rate": ratio(suite_coverage_count, len(suite_specs)),
        "workflow_suite_coverage_count": workflow_suite_coverage_count,
        "supported_host_count_with_evidence": supported_host_count_with_evidence,
        "supported_host_total": len(supported_hosts),
        "supported_host_coverage_rate": ratio(supported_host_count_with_evidence, len(supported_hosts)),
        "first_class_host_count_with_evidence": first_class_host_count_with_evidence,
        "generated_host_count_with_evidence": generated_host_count_with_evidence,
        "scorecard_count": scorecard_count,
        "report_count": report_count,
        "strongest_evidence_class": strongest,
    }
    maturity_levels, current_level = evaluate_maturity(summary)
    summary["current_maturity_level"] = current_level

    priorities = []
    if len(committed_runs) < 2:
        priorities.append(
            {
                "priority_en": "Add a second committed run for another implemented host such as `claude` or `copilot`.",
                "priority_zh": "给另一个已实现宿主（如 `claude` 或 `copilot`）补第 2 个已提交 run。",
            }
        )
    if workflow_suite_coverage_count < 1:
        priorities.append(
            {
                "priority_en": "Commit at least one workflow suite run, starting with `engineering-workflow`.",
                "priority_zh": "至少补 1 套 workflow suite 的已提交 run，优先从 `engineering-workflow` 开始。",
            }
        )
    if evidence_rank(strongest or "") < evidence_rank("semi-automated-host-run"):
        priorities.append(
            {
                "priority_en": "Promote one manual run to `semi-automated-host-run` so evidence is stronger than transcript review.",
                "priority_zh": "把至少 1 个手工 run 提升为 `semi-automated-host-run`，让证据强度超过 transcript review。",
            }
        )
    if generated_host_count_with_evidence < 1:
        priorities.append(
            {
                "priority_en": "Add one generated-host benchmark run for `cursor` or `gemini-cli` to prove portability.",
                "priority_zh": "给 `cursor` 或 `gemini-cli` 补 1 个 generated-host benchmark run，证明可迁移性。",
            }
        )

    return {
        "repo_version": version,
        "generated_at": GENERATED_AT,
        "summary": summary,
        "maturity_levels": maturity_levels,
        "committed_runs": committed_runs,
        "simulated_bundles": simulated_bundles,
        "host_coverage": host_coverage_list,
        "suite_coverage": suite_coverage_list,
        "next_priorities": priorities,
    }


def build_markdown(index: dict, chinese: bool = False) -> str:
    summary = index["summary"]
    lines: list[str] = []
    lines.append("# Benchmark Evidence" if not chinese else "# Benchmark 证据")
    lines.append("")
    lines.append("[简体中文](./BENCHMARK_EVIDENCE.zh-CN.md)" if not chinese else "[English](./BENCHMARK_EVIDENCE.md)")
    lines.append("")
    lines.append(f"- Repo version: `{index['repo_version']}`" if not chinese else f"- 仓库版本：`{index['repo_version']}`")
    lines.append(f"- Generated at: `{index['generated_at']}`" if not chinese else f"- 生成时间：`{index['generated_at']}`")
    lines.append(
        f"- Current maturity: `{summary['current_maturity_level']}`"
        if not chinese
        else f"- 当前成熟度：`{summary['current_maturity_level']}`"
    )
    lines.append(
        f"- Committed runs: `{summary['committed_run_count']}`"
        if not chinese
        else f"- 已提交 runs：`{summary['committed_run_count']}`"
    )
    lines.append(
        f"- Simulated bundles: `{summary['simulated_bundle_count']}`"
        if not chinese
        else f"- 模拟 bundles：`{summary['simulated_bundle_count']}`"
    )
    lines.append(
        f"- Suite coverage: `{summary['suite_coverage_count']}` / `{summary['suite_total']}` ({pct(summary['suite_coverage_rate'])})"
        if not chinese
        else f"- Suite 覆盖：`{summary['suite_coverage_count']}` / `{summary['suite_total']}`（{pct(summary['suite_coverage_rate'])}）"
    )
    lines.append(
        f"- Implemented hosts with evidence: `{summary['supported_host_count_with_evidence']}` / `{summary['supported_host_total']}` ({pct(summary['supported_host_coverage_rate'])})"
        if not chinese
        else f"- 有证据的已实现宿主：`{summary['supported_host_count_with_evidence']}` / `{summary['supported_host_total']}`（{pct(summary['supported_host_coverage_rate'])}）"
    )
    lines.append(
        f"- Strongest evidence class: `{summary['strongest_evidence_class'] or 'none'}`"
        if not chinese
        else f"- 最强证据等级：`{summary['strongest_evidence_class'] or 'none'}`"
    )

    lines.extend(["", "## Maturity ladder" if not chinese else "## 成熟度阶梯"])
    lines.extend(["| Level | Status | Requirements |", "|---|---|---|"] if not chinese else ["| 等级 | 状态 | 要求 |", "|---|---|---|"])
    for level_name in ("bronze", "silver", "gold"):
        items = index["maturity_levels"][level_name]
        passed = all(item["passed"] for item in items)
        requirement_text = "<br>".join(
            [f"{'✅' if item['passed'] else '⬜'} {item['requirement_en' if not chinese else 'requirement_zh']}" for item in items]
        )
        lines.append(f"| `{level_name}` | {'passed' if passed else 'pending'} | {requirement_text} |")

    lines.extend(["", "## Committed runs" if not chinese else "## 已提交 runs"])
    lines.extend(
        ["| Run | Host | Evidence class | Suites | Cases | Packs | Manifest |", "|---|---|---|---:|---:|---|---|"]
        if not chinese
        else ["| Run | 宿主 | 证据等级 | Suites | Cases | Packs | Manifest |", "|---|---|---|---:|---:|---|---|"]
    )
    for item in index["committed_runs"]:
        lines.append(
            f"| `{item['run_id']}` | `{item['host']}` | `{item['benchmark_type']}` | "
            f"{item['suite_count']} | {item['cases_total']} | "
            f"{', '.join(f'`{pack}`' for pack in item['packs_covered'])} | `{item['manifest_path']}` |"
        )

    if index["simulated_bundles"]:
        lines.extend(["", "## Simulated bundles" if not chinese else "## 模拟 bundles"])
        lines.extend(
            ["| Bundle | Evidence class | Hosts | Suites | Counts toward maturity | Manifest |", "|---|---|---|---:|---|---|"]
            if not chinese
            else ["| Bundle | 证据等级 | Hosts | Suites | 计入成熟度 | Manifest |", "|---|---|---|---:|---|---|"]
        )
        for item in index["simulated_bundles"]:
            host_text = ", ".join(f"`{host}`" for host in item["hosts"]) if item["hosts"] else "—"
            lines.append(
                f"| `{item['bundle_id']}` | `{item['evidence_class']}` | {host_text} | {item['suite_count']} | "
                f"{'yes' if item['counts_toward_maturity'] else 'no'} | `{item['manifest_path']}` |"
            )
        lines.extend(["", "## Simulated bundle artifacts" if not chinese else "## 模拟 bundle 资产"])
        for item in index["simulated_bundles"]:
            artifact_parts = [
                f"`{item['scorecard']}`",
                f"`{item['report']}`",
            ]
            if item.get("report_zh"):
                artifact_parts.append(f"`{item['report_zh']}`")
            if not chinese:
                lines.append(f"- `{item['bundle_id']}` artifacts: " + " · ".join(artifact_parts))
            else:
                lines.append(f"- `{item['bundle_id']}` 资产：" + " · ".join(artifact_parts))
        lines.extend(["", "## Simulated benchmark note" if not chinese else "## 模拟 benchmark 说明"])
        if not chinese:
            lines.append("- Simulated bundles improve documentation, report shape, and public product clarity, but do not advance bronze / silver / gold maturity.")
        else:
            lines.append("- 模拟 bundles 会提升文档、报告结构和公开产品面的完整度，但不会推进 bronze / silver / gold 成熟度。")

    lines.extend(["", "## Host coverage" if not chinese else "## 宿主覆盖"])
    lines.extend(
        ["| Host | Support | Runs | Suites | Cases | Highest evidence |", "|---|---|---:|---:|---:|---|"]
        if not chinese
        else ["| 宿主 | 支持级别 | Runs | Suites | Cases | 最高证据等级 |", "|---|---|---:|---:|---:|---|"]
    )
    for item in index["host_coverage"]:
        lines.append(
            f"| `{item['host']}` | `{item['support_level']}` | {item['committed_run_count']} | "
            f"{item['suite_count']} | {item['cases_total']} | `{item['highest_evidence_class'] or 'none'}` |"
        )

    lines.extend(["", "## Suite coverage" if not chinese else "## Suite 覆盖"])
    lines.extend(
        ["| Suite | Pack | Kind | Hosts | Evidence classes |", "|---|---|---|---|---|"]
        if not chinese
        else ["| Suite | Pack | Kind | Hosts | 证据等级 |", "|---|---|---|---|---|"]
    )
    for item in index["suite_coverage"]:
        host_text = ", ".join(f"`{host}`" for host in item["hosts"]) if item["hosts"] else "—"
        evidence_text = ", ".join(f"`{value}`" for value in item["evidence_classes"]) if item["evidence_classes"] else "—"
        lines.append(
            f"| `{item['suite_id']}` | `{item['pack']}` | `{item['kind']}` | {host_text} | {evidence_text} |"
        )

    lines.extend(["", "## Next evidence priorities" if not chinese else "## 下一步证据优先级"])
    for item in index["next_priorities"]:
        lines.append(f"- {item['priority_en' if not chinese else 'priority_zh']}")

    return "\n".join(lines).rstrip() + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description="Build a benchmark evidence index JSON and bilingual Markdown reports.")
    parser.add_argument("--json-output", required=True, help="Path to the generated JSON index.")
    parser.add_argument("--md-output", required=True, help="Path to the generated English Markdown report.")
    parser.add_argument("--md-zh-output", required=True, help="Path to the generated Chinese Markdown report.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    index = build_index(repo_root)

    json_output = Path(args.json_output)
    md_output = Path(args.md_output)
    md_zh_output = Path(args.md_zh_output)

    json_output.write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    md_output.write_text(build_markdown(index, chinese=False), encoding="utf-8")
    md_zh_output.write_text(build_markdown(index, chinese=True), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
