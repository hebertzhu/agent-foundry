from __future__ import annotations

import argparse
import json
import os
from datetime import datetime, timezone
from pathlib import Path


SUPPORTED_HOST_LEVELS = {"first-class", "generated"}
DEFAULT_CLAIMS_EN = [
    "Shows the benchmark scorecard schema and report layout.",
    "Validates pack and suite aggregation shape.",
    "Demonstrates the public benchmark documentation flow.",
]
DEFAULT_CLAIMS_ZH = [
    "展示 benchmark scorecard 的 schema 与报告版式。",
    "校验 pack 与 suite 聚合结构。",
    "演示公开 benchmark 文档链路。",
]
DEFAULT_NON_CLAIMS_EN = [
    "Does not prove real host behavior.",
    "Does not count toward evidence maturity.",
    "Does not replace manual or automated host runs.",
]
DEFAULT_NON_CLAIMS_ZH = [
    "不证明真实宿主行为。",
    "不计入证据成熟度。",
    "不能替代 manual 或 automated host runs。",
]


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, payload: dict) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def iso_utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def resolve_output_dir(repo_root: Path, output_root: str | None, bundle_id: str) -> Path:
    if output_root:
        root = Path(output_root)
        if not root.is_absolute():
            root = (Path.cwd() / root).resolve()
        return root / bundle_id
    return repo_root / "benchmarks" / "simulated" / bundle_id


def collect_selected_suites(repo_root: Path, suite_ids: list[str], packs: list[str], all_suites: bool) -> list[dict]:
    all_suite_specs = [read_json(path) for path in sorted((repo_root / "benchmarks" / "cases").glob("*.json"))]
    suite_map = {item["id"]: item for item in all_suite_specs}
    selected: list[dict] = []
    seen: set[str] = set()

    if all_suites or (not suite_ids and not packs):
        return all_suite_specs

    for suite_id in suite_ids:
        if suite_id not in suite_map:
            raise ValueError(f"Unknown suite `{suite_id}`.")
        if suite_id not in seen:
            selected.append(suite_map[suite_id])
            seen.add(suite_id)

    for pack in packs:
        matched = [item for item in all_suite_specs if item.get("pack") == pack]
        if not matched:
            raise ValueError(f"No suites found for pack `{pack}`.")
        for suite in matched:
            if suite["id"] not in seen:
                selected.append(suite)
                seen.add(suite["id"])

    if not selected:
        raise ValueError("Select at least one suite with `--suite`, `--pack`, or `--all-suites`.")

    return selected


def collect_hosts(repo_root: Path, explicit_hosts: list[str]) -> list[str]:
    host_specs = read_json(repo_root / "catalog" / "hosts.json")["hosts"]
    host_map = {item["name"]: item for item in host_specs}
    if explicit_hosts:
        hosts = []
        seen: set[str] = set()
        for host_name in explicit_hosts:
            if host_name not in host_map:
                raise ValueError(f"Unknown host `{host_name}`.")
            if host_map[host_name].get("level") not in SUPPORTED_HOST_LEVELS:
                raise ValueError(f"Host `{host_name}` is not a supported public benchmark host.")
            if host_name not in seen:
                hosts.append(host_name)
                seen.add(host_name)
        return hosts

    return [item["name"] for item in host_specs if item.get("level") in SUPPORTED_HOST_LEVELS]


def default_purpose(scorecard: Path, report: Path) -> tuple[str, str]:
    scorecard_name = scorecard.name
    report_name = report.name
    return (
        "Public simulated benchmark bundle for validating scorecard/report shape and showing the benchmark product surface before real host output is available. "
        f"Primary assets: `{scorecard_name}` and `{report_name}`.",
        "在暂时没有真实宿主输出时，用于校验 scorecard / report 结构并展示 benchmark 产品面的公开模拟包。"
        f"核心资产：`{scorecard_name}` 与 `{report_name}`。",
    )


def relative_ref(base_dir: Path, target_path: Path) -> str:
    return Path(os.path.relpath(target_path, start=base_dir)).as_posix()


def main() -> int:
    parser = argparse.ArgumentParser(description="Scaffold a simulated benchmark bundle manifest.")
    parser.add_argument("--bundle-id", required=True, help="Bundle id, for example `example-scorecard-bundle`.")
    parser.add_argument("--host", action="append", default=[], help="Supported host to include. Can be repeated.")
    parser.add_argument("--suite", action="append", default=[], help="Suite id to include. Can be repeated.")
    parser.add_argument("--pack", action="append", default=[], help="Include all suites for a pack. Can be repeated.")
    parser.add_argument("--all-suites", action="store_true", help="Include every suite in `benchmarks/cases/`.")
    parser.add_argument(
        "--scorecard",
        default="benchmarks/results/example-scorecard.json",
        help="Scorecard file path relative to the repo root or absolute path.",
    )
    parser.add_argument(
        "--report",
        default="benchmarks/results/example-report.md",
        help="Report file path relative to the repo root or absolute path.",
    )
    parser.add_argument(
        "--report-zh",
        help="Optional Chinese report file path relative to the repo root or absolute path.",
    )
    parser.add_argument("--output-root", help="Directory where the simulated bundle should be created.")
    parser.add_argument("--purpose-en", help="Override English purpose text.")
    parser.add_argument("--purpose-zh", help="Override Chinese purpose text.")
    parser.add_argument("--force", action="store_true", help="Overwrite an existing bundle directory.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    output_dir = resolve_output_dir(repo_root, args.output_root, args.bundle_id)
    if output_dir.exists() and any(output_dir.iterdir()) and not args.force:
        raise ValueError(f"Bundle directory `{output_dir}` already exists. Use `--force` to overwrite it.")
    output_dir.mkdir(parents=True, exist_ok=True)

    scorecard_path = Path(args.scorecard)
    if not scorecard_path.is_absolute():
        scorecard_path = (repo_root / scorecard_path).resolve()
    report_path = Path(args.report)
    if not report_path.is_absolute():
        report_path = (repo_root / report_path).resolve()
    report_zh_path: Path | None = None
    if args.report_zh:
        report_zh_path = Path(args.report_zh)
        if not report_zh_path.is_absolute():
            report_zh_path = (repo_root / report_zh_path).resolve()

    if not scorecard_path.exists():
        raise ValueError(f"Scorecard file not found: `{scorecard_path}`.")
    if not report_path.exists():
        raise ValueError(f"Report file not found: `{report_path}`.")
    if report_zh_path is not None and not report_zh_path.exists():
        raise ValueError(f"Chinese report file not found: `{report_zh_path}`.")

    selected_suites = collect_selected_suites(repo_root, args.suite, args.pack, args.all_suites)
    selected_hosts = collect_hosts(repo_root, args.host)
    purpose_en, purpose_zh = default_purpose(scorecard_path, report_path)

    manifest = {
        "bundle_id": args.bundle_id,
        "generated_at": iso_utc_now(),
        "status": "illustrative-example",
        "evidence_class": "illustrative-example",
        "kind": "simulated-benchmark-bundle",
        "counts_toward_maturity": False,
        "hosts": selected_hosts,
        "suite_refs": [suite["id"] for suite in selected_suites],
        "scorecard": relative_ref(output_dir, scorecard_path),
        "report": relative_ref(output_dir, report_path),
        "purpose_en": args.purpose_en or purpose_en,
        "purpose_zh": args.purpose_zh or purpose_zh,
        "claims_en": DEFAULT_CLAIMS_EN,
        "claims_zh": DEFAULT_CLAIMS_ZH,
        "non_claims_en": DEFAULT_NON_CLAIMS_EN,
        "non_claims_zh": DEFAULT_NON_CLAIMS_ZH,
    }
    if report_zh_path is not None:
        manifest["report_zh"] = relative_ref(output_dir, report_zh_path)

    write_json(output_dir / "manifest.json", manifest)
    print(str(output_dir))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
