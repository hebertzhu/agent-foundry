from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from collections import Counter
from pathlib import Path


VALID_RESULT_VALUES = {"passed", "failed", "partial", "not-run", "unknown"}


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def ratio(numerator: int, denominator: int) -> float:
    if denominator == 0:
        return 0.0
    return round(numerator / denominator, 3)


def delta(passed: int, baseline_passed: int, total: int) -> float | None:
    if total == 0:
        return None
    return round((passed - baseline_passed) / total, 3)


def resolve_path(base: Path, maybe_relative: str) -> Path:
    path = Path(maybe_relative)
    if path.is_absolute():
        return path
    return (base / path).resolve()


def summarize_cases(entries: list[dict]) -> dict:
    counts = Counter(entry.get("result") for entry in entries)
    invalid_results = sorted({result for result in counts if result not in VALID_RESULT_VALUES})
    if invalid_results:
        raise ValueError(f"Unsupported result values: {', '.join(invalid_results)}")

    baseline_values = [entry.get("baseline_result") for entry in entries if entry.get("baseline_result") not in (None, "", "unknown")]
    invalid_baseline = sorted({result for result in baseline_values if result not in VALID_RESULT_VALUES})
    if invalid_baseline:
        raise ValueError(f"Unsupported baseline result values: {', '.join(invalid_baseline)}")

    baseline_passed = sum(1 for entry in entries if entry.get("baseline_result") == "passed")
    baseline_available = len(baseline_values) == len(entries)

    return {
        "cases_passed": counts.get("passed", 0),
        "cases_failed": counts.get("failed", 0),
        "cases_partial": counts.get("partial", 0),
        "cases_not_run": counts.get("not-run", 0),
        "baseline_cases_passed": baseline_passed if baseline_available else None,
    }


def aggregate_group(items: list[dict]) -> dict:
    total = sum(item["cases_total"] for item in items)
    passed = sum(item["cases_passed"] for item in items)
    failed = sum(item.get("cases_failed", 0) for item in items)
    partial = sum(item.get("cases_partial", 0) for item in items)
    not_run = sum(item.get("cases_not_run", 0) for item in items)
    baseline_complete = all(item.get("baseline_cases_passed") is not None for item in items)
    baseline_passed = sum(item.get("baseline_cases_passed", 0) or 0 for item in items) if baseline_complete else None

    return {
        "cases_total": total,
        "cases_passed": passed,
        "cases_failed": failed,
        "cases_partial": partial,
        "cases_not_run": not_run,
        "pass_rate": ratio(passed, total),
        "baseline_cases_passed": baseline_passed,
        "baseline_pass_rate": ratio(baseline_passed, total) if baseline_passed is not None else None,
        "delta_vs_baseline": delta(passed, baseline_passed, total) if baseline_passed is not None else None,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Aggregate benchmark run manifests into a scorecard JSON file.")
    parser.add_argument(
        "--manifest",
        action="append",
        required=True,
        help="Path to a benchmark run manifest JSON. Can be repeated to aggregate multiple hosts.",
    )
    parser.add_argument("--output", required=True, help="Path to the aggregated scorecard JSON.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    suite_specs = {item["id"]: item for item in [read_json(path) for path in sorted((repo_root / "benchmarks" / "cases").glob("*.json"))]}
    hosts = {item["name"]: item for item in read_json(repo_root / "catalog" / "hosts.json")["hosts"]}

    suite_scores: list[dict] = []
    host_scores_by_host: dict[str, dict] = {}
    manifest_statuses: set[str] = set()
    repo_versions: set[str] = set()
    benchmark_types: set[str] = set()

    for manifest_arg in args.manifest:
        manifest_path = resolve_path(Path.cwd(), manifest_arg)
        manifest = read_json(manifest_path)
        manifest_dir = manifest_path.parent
        manifest_statuses.add(manifest.get("status", "manual-run"))
        repo_versions.add(manifest.get("repo_version", "unknown"))
        benchmark_types.add(manifest.get("benchmark_type", "manual-run"))

        host_name = manifest.get("host")
        if host_name not in hosts:
            raise ValueError(f"Unknown host `{host_name}` in {manifest_path}")

        host_meta = hosts[host_name]
        host_scores_by_host[host_name] = {
            "host": host_name,
            "support_level": manifest.get("support_level", host_meta["level"]),
            "status": manifest.get("status", "manual-run"),
            "benchmark_type": manifest.get("benchmark_type", "manual-run"),
            "notes": manifest.get("notes_en", host_meta["notes_en"]),
        }

        seen_suite_ids: set[str] = set()
        for suite_ref in manifest.get("suite_results", []):
            suite_id = suite_ref["suite_id"]
            if suite_id in seen_suite_ids:
                raise ValueError(f"Duplicate suite `{suite_id}` in {manifest_path}")
            seen_suite_ids.add(suite_id)
            if suite_id not in suite_specs:
                raise ValueError(f"Unknown suite `{suite_id}` in {manifest_path}")

            suite_spec = suite_specs[suite_id]
            suite_result_path = resolve_path(manifest_dir, suite_ref["file"])
            suite_result = read_json(suite_result_path)
            if suite_result.get("suite_id") != suite_id:
                raise ValueError(f"Suite result file {suite_result_path} does not match suite `{suite_id}`")

            spec_case_ids = {case["id"] for case in suite_spec["cases"]}
            result_case_ids = {case.get("case_id") for case in suite_result.get("cases", [])}
            if spec_case_ids != result_case_ids:
                missing = spec_case_ids - result_case_ids
                unexpected = result_case_ids - spec_case_ids
                details = []
                if missing:
                    details.append(f"missing {sorted(missing)}")
                if unexpected:
                    details.append(f"unexpected {sorted(unexpected)}")
                raise ValueError(f"Case mismatch for {suite_result_path}: {', '.join(details)}")

            counts = summarize_cases(suite_result["cases"])
            total = len(suite_spec["cases"])
            suite_host = suite_result.get("host", host_name)
            suite_scores.append(
                {
                    "id": suite_id,
                    "title": suite_spec["title_en"],
                    "pack": suite_spec["pack"],
                    "kind": suite_spec["kind"],
                    "host": suite_host,
                    "status": suite_result.get("status", manifest.get("status", "manual-run")),
                    "cases_total": total,
                    "cases_passed": counts["cases_passed"],
                    "cases_failed": counts["cases_failed"],
                    "cases_partial": counts["cases_partial"],
                    "cases_not_run": counts["cases_not_run"],
                    "baseline_cases_passed": counts["baseline_cases_passed"],
                    "pass_rate": ratio(counts["cases_passed"], total),
                    "baseline_pass_rate": ratio(counts["baseline_cases_passed"], total)
                    if counts["baseline_cases_passed"] is not None
                    else None,
                    "delta_vs_baseline": delta(counts["cases_passed"], counts["baseline_cases_passed"], total)
                    if counts["baseline_cases_passed"] is not None
                    else None,
                }
            )

    pack_groups: dict[tuple[str, str], list[dict]] = {}
    for suite in suite_scores:
        if suite["pack"] == "multi-pack":
            continue
        key = (suite["pack"], suite["host"])
        pack_groups.setdefault(key, []).append(suite)

    pack_scores = []
    for (pack_name, host_name), items in sorted(pack_groups.items()):
        pack_scores.append(
            {
                "name": pack_name,
                "host": host_name,
                **aggregate_group(items),
                "status": items[0]["status"],
            }
        )

    suite_scores = sorted(suite_scores, key=lambda item: (item["host"], item["id"]))
    summary = aggregate_group(suite_scores)
    status = manifest_statuses.pop() if len(manifest_statuses) == 1 else "aggregated-run"
    benchmark_type = benchmark_types.pop() if len(benchmark_types) == 1 else "mixed"
    repo_version = repo_versions.pop() if len(repo_versions) == 1 else "mixed"

    scorecard = {
        "repo_version": repo_version,
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "status": status,
        "benchmark_type": benchmark_type,
        "summary": {
            **summary,
            "note_en": f"Aggregated from {len(args.manifest)} benchmark manifest(s).",
            "note_zh": f"由 {len(args.manifest)} 个 benchmark manifest 聚合生成。",
        },
        "pack_scores": pack_scores,
        "host_scores": list(host_scores_by_host.values()),
        "suite_scores": suite_scores,
    }

    output_path = resolve_path(Path.cwd(), args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(scorecard, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
