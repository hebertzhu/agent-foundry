from __future__ import annotations

import argparse
import json
from pathlib import Path


def pct(value: float | None) -> str:
    if value is None:
        return "n/a"
    return f"{value * 100:.1f}%"


def delta(value: float | None) -> str:
    if value is None:
        return "n/a"
    return f"{value:+.3f}"


def count(item: dict, key: str) -> str:
    if key not in item:
        return "—"
    return str(item.get(key, 0))


def main() -> int:
    parser = argparse.ArgumentParser(description="Build a Markdown benchmark report from a scorecard JSON file.")
    parser.add_argument("--input", required=True, help="Path to the scorecard JSON.")
    parser.add_argument("--output", required=True, help="Path to the generated Markdown report.")
    parser.add_argument("--language", choices=["en", "zh-CN"], default="en", help="Report language.")
    args = parser.parse_args()

    chinese = args.language == "zh-CN"
    scorecard = json.loads(Path(args.input).read_text(encoding="utf-8"))
    summary = scorecard.get("summary", {})
    suites = scorecard.get("suite_scores", [])
    packs = scorecard.get("pack_scores", [])
    hosts = scorecard.get("host_scores", [])

    lines = [
        "# Benchmark 报告" if chinese else "# Benchmark Report",
        "",
        f"- 仓库版本：`{scorecard.get('repo_version', 'unknown')}`" if chinese else f"- Repo version: `{scorecard.get('repo_version', 'unknown')}`",
        f"- 生成时间：`{scorecard.get('generated_at', 'unknown')}`" if chinese else f"- Generated at: `{scorecard.get('generated_at', 'unknown')}`",
        f"- 状态：`{scorecard.get('status', 'unknown')}`" if chinese else f"- Status: `{scorecard.get('status', 'unknown')}`",
        "",
        "## 摘要" if chinese else "## Summary",
        (
            f"- 通过 case：`{summary.get('cases_passed', 0)}` / `{summary.get('cases_total', 0)}`"
            if chinese
            else f"- Cases passed: `{summary.get('cases_passed', 0)}` / `{summary.get('cases_total', 0)}`"
        ),
        f"- 通过率：`{pct(summary.get('pass_rate', 0.0))}`" if chinese else f"- Pass rate: `{pct(summary.get('pass_rate', 0.0))}`",
    ]
    if "cases_failed" in summary:
        lines.append(f"- 失败 case：`{summary.get('cases_failed', 0)}`" if chinese else f"- Cases failed: `{summary.get('cases_failed', 0)}`")
    if "cases_partial" in summary:
        lines.append(f"- 部分通过 case：`{summary.get('cases_partial', 0)}`" if chinese else f"- Cases partial: `{summary.get('cases_partial', 0)}`")
    if "cases_not_run" in summary:
        lines.append(f"- 未运行 case：`{summary.get('cases_not_run', 0)}`" if chinese else f"- Cases not run: `{summary.get('cases_not_run', 0)}`")
    if "baseline_pass_rate" in summary:
        lines.append(f"- 基线通过率：`{pct(summary.get('baseline_pass_rate'))}`" if chinese else f"- Baseline pass rate: `{pct(summary.get('baseline_pass_rate'))}`")
    if "delta_vs_baseline" in summary:
        lines.append(f"- 相对基线变化：`{delta(summary.get('delta_vs_baseline'))}`" if chinese else f"- Delta vs baseline: `{delta(summary.get('delta_vs_baseline'))}`")
    if chinese and summary.get("note_zh"):
        lines.append(f"- 备注：{summary['note_zh']}")
    elif not chinese and summary.get("note_en"):
        lines.append(f"- Note: {summary['note_en']}")
    if summary.get("note_en"):
        if chinese:
            lines.append(f"- English note: {summary['note_en']}")
    if summary.get("note_zh"):
        if not chinese:
            lines.append(f"- 备注：{summary['note_zh']}")

    if packs:
        show_pack_host = any(item.get("host") for item in packs)
        if show_pack_host:
            lines.extend(
                [
                    "",
                    "## Pack 得分" if chinese else "## Pack scores",
                    (
                        "| Pack | 宿主 | 通过 | 失败 | 部分通过 | 通过率 | 基线通过率 | 相对基线变化 |"
                        if chinese
                        else "| Pack | Host | Passed | Failed | Partial | Pass rate | Baseline pass rate | Delta vs baseline |"
                    ),
                    "|---|---|---:|---:|---:|---:|---:|---:|",
                ]
            )
        else:
            lines.extend(
                [
                    "",
                    "## Pack 得分" if chinese else "## Pack scores",
                    (
                        "| Pack | 通过 | 失败 | 部分通过 | 通过率 | 基线通过率 | 相对基线变化 |"
                        if chinese
                        else "| Pack | Passed | Failed | Partial | Pass rate | Baseline pass rate | Delta vs baseline |"
                    ),
                    "|---|---:|---:|---:|---:|---:|---:|",
                ]
            )
        for item in sorted(packs, key=lambda value: (value["name"], value.get("host", ""))):
            if show_pack_host:
                lines.append(
                    "| "
                    f"`{item['name']}` | `{item.get('host', 'n/a')}` | "
                    f"{item['cases_passed']}/{item['cases_total']} | {count(item, 'cases_failed')} | {count(item, 'cases_partial')} | "
                    f"{pct(item.get('pass_rate'))} | {pct(item.get('baseline_pass_rate'))} | {delta(item.get('delta_vs_baseline'))} |"
                )
                continue
            lines.append(
                "| "
                f"`{item['name']}` | {item['cases_passed']}/{item['cases_total']} | {count(item, 'cases_failed')} | {count(item, 'cases_partial')} | "
                f"{pct(item.get('pass_rate'))} | {pct(item.get('baseline_pass_rate'))} | {delta(item.get('delta_vs_baseline'))} |"
            )

    if suites:
        show_suite_host = any(item.get("host") for item in suites)
        if show_suite_host:
            lines.extend(
                [
                    "",
                    "## Suite 得分" if chinese else "## Suite scores",
                    (
                        "| Suite | 宿主 | Pack | 类型 | 通过 | 失败 | 部分通过 | 通过率 | 基线通过率 | 相对基线变化 |"
                        if chinese
                        else "| Suite | Host | Pack | Kind | Passed | Failed | Partial | Pass rate | Baseline pass rate | Delta vs baseline |"
                    ),
                    "|---|---|---|---|---:|---:|---:|---:|---:|---:|",
                ]
            )
        else:
            lines.extend(
                [
                    "",
                    "## Suite 得分" if chinese else "## Suite scores",
                    (
                        "| Suite | Pack | 类型 | 通过 | 失败 | 部分通过 | 通过率 | 基线通过率 | 相对基线变化 |"
                        if chinese
                        else "| Suite | Pack | Kind | Passed | Failed | Partial | Pass rate | Baseline pass rate | Delta vs baseline |"
                    ),
                    "|---|---|---|---:|---:|---:|---:|---:|---:|",
                ]
            )
        for item in suites:
            if show_suite_host:
                lines.append(
                    "| "
                    f"`{item['id']}` | `{item.get('host', 'n/a')}` | `{item['pack']}` | `{item['kind']}` | "
                    f"{item['cases_passed']}/{item['cases_total']} | {count(item, 'cases_failed')} | {count(item, 'cases_partial')} | "
                    f"{pct(item.get('pass_rate'))} | {pct(item.get('baseline_pass_rate'))} | {delta(item.get('delta_vs_baseline'))} |"
                )
                continue
            lines.append(
                "| "
                f"`{item['id']}` | `{item['pack']}` | `{item['kind']}` | {item['cases_passed']}/{item['cases_total']} | "
                f"{count(item, 'cases_failed')} | {count(item, 'cases_partial')} | "
                f"{pct(item.get('pass_rate'))} | {pct(item.get('baseline_pass_rate'))} | {delta(item.get('delta_vs_baseline'))} |"
            )

    if hosts:
        has_benchmark_type = any(item.get("benchmark_type") for item in hosts)
        if has_benchmark_type:
            lines.extend(
                [
                    "",
                    "## 宿主适配状态" if chinese else "## Host adapter status",
                    (
                        "| 宿主 | 支持级别 | 状态 | Benchmark 类型 | 备注 |"
                        if chinese
                        else "| Host | Support level | Status | Benchmark type | Notes |"
                    ),
                    "|---|---|---|---|---|",
                ]
            )
        else:
            lines.extend(
                ["", "## 宿主适配状态", "| 宿主 | 支持级别 | 状态 | 备注 |", "|---|---|---|---|"]
                if chinese
                else ["", "## Host adapter status", "| Host | Support level | Status | Notes |", "|---|---|---|---|"]
            )
        for item in hosts:
            if has_benchmark_type:
                lines.append(
                    f"| `{item['host']}` | {item['support_level']} | {item['status']} | "
                    f"{item.get('benchmark_type', 'n/a')} | {item['notes']} |"
                )
                continue
            lines.append(f"| `{item['host']}` | {item['support_level']} | {item['status']} | {item['notes']} |")

    Path(args.output).write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
