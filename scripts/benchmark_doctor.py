from __future__ import annotations

import argparse
import json
from pathlib import Path


VALID_SUITE_KINDS = {"routing", "workflow"}
VALID_LANGUAGES = {"en", "zh-CN"}
VALID_RESULT_VALUES = {"passed", "failed", "partial", "not-run", "unknown"}
REQUIRED_TEMPLATE_PATHS = [
    "benchmarks/templates/run-result.template.json",
    "benchmarks/templates/suite-run-manifest.template.json",
    "benchmarks/templates/run-notes.template.md",
    "benchmarks/templates/simulated-bundle-manifest.template.json",
]
REQUIRED_GENERATED_PATHS = [
    "benchmarks/results/evidence-index.json",
    "docs/BENCHMARK_EVIDENCE.md",
    "docs/BENCHMARK_EVIDENCE.zh-CN.md",
]


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def iter_strings(value: object):
    if isinstance(value, dict):
        for nested in value.values():
            yield from iter_strings(nested)
    elif isinstance(value, list):
        for nested in value:
            yield from iter_strings(nested)
    elif isinstance(value, str):
        yield value


def has_placeholder_text(value: object) -> bool:
    return any("????" in item or "\ufffd" in item for item in iter_strings(value))


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate benchmark assets, run manifests, and comparison rubric.")
    parser.add_argument("--json", action="store_true", help="Print machine-readable JSON.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    repo_version = read_text(repo_root / "VERSION").strip()
    packs = {item["name"] for item in read_json(repo_root / "catalog" / "packs.json")["packs"]}
    skills = {item["name"] for item in read_json(repo_root / "catalog" / "skills-catalog.json")["skills"]}
    hosts = {item["name"]: item for item in read_json(repo_root / "catalog" / "hosts.json")["hosts"]}
    supported_hosts = {name for name, item in hosts.items() if item.get("level") in {"first-class", "generated"}}
    evidence_levels = {
        item["id"]: item for item in read_json(repo_root / "benchmarks" / "evidence-levels.json")["levels"]
    }

    issues: list[str] = []
    placeholder_assets: list[str] = []
    language_counts = {"en": 0, "zh-CN": 0}
    suite_specs: dict[str, dict] = {}
    suite_case_count = 0
    simulated_bundle_count = 0

    for path in sorted((repo_root / "benchmarks" / "cases").glob("*.json")):
        suite = read_json(path)
        suite_id = suite.get("id")
        if not suite_id:
            issues.append(f"{path.relative_to(repo_root)}: missing `id`.")
            continue
        if suite_id in suite_specs:
            issues.append(f"{path.relative_to(repo_root)}: duplicate suite id `{suite_id}`.")
            continue
        suite_specs[suite_id] = suite

        if suite.get("kind") not in VALID_SUITE_KINDS:
            issues.append(f"{path.relative_to(repo_root)}: unsupported kind `{suite.get('kind')}`.")
        if not suite.get("title_en") or not suite.get("title_zh"):
            issues.append(f"{path.relative_to(repo_root)}: missing bilingual titles.")
        pack_name = suite.get("pack")
        if pack_name != "multi-pack" and pack_name not in packs:
            issues.append(f"{path.relative_to(repo_root)}: unknown pack `{pack_name}`.")

        cases = suite.get("cases")
        if not isinstance(cases, list) or not cases:
            issues.append(f"{path.relative_to(repo_root)}: missing cases.")
            continue

        seen_case_ids: set[str] = set()
        for case in cases:
            case_id = case.get("id")
            if not case_id:
                issues.append(f"{path.relative_to(repo_root)}: case missing `id`.")
                continue
            if case_id in seen_case_ids:
                issues.append(f"{path.relative_to(repo_root)}: duplicate case id `{case_id}`.")
            seen_case_ids.add(case_id)
            suite_case_count += 1

            language = case.get("language")
            if language not in VALID_LANGUAGES:
                issues.append(f"{path.relative_to(repo_root)}: case `{case_id}` uses invalid language `{language}`.")
            else:
                language_counts[language] += 1

            if not case.get("prompt"):
                issues.append(f"{path.relative_to(repo_root)}: case `{case_id}` has empty prompt.")

            if suite.get("kind") == "routing":
                expected_skill = case.get("expected_skill")
                if expected_skill not in skills:
                    issues.append(
                        f"{path.relative_to(repo_root)}: case `{case_id}` references unknown skill `{expected_skill}`."
                    )
                expected_pack = case.get("expected_pack")
                if expected_pack and expected_pack not in packs:
                    issues.append(
                        f"{path.relative_to(repo_root)}: case `{case_id}` references unknown expected pack `{expected_pack}`."
                    )

            if suite.get("kind") == "workflow":
                expected_sequence = case.get("expected_sequence")
                if not isinstance(expected_sequence, list) or not expected_sequence:
                    issues.append(f"{path.relative_to(repo_root)}: case `{case_id}` has empty expected sequence.")
                else:
                    for skill_name in expected_sequence:
                        if skill_name not in skills:
                            issues.append(
                                f"{path.relative_to(repo_root)}: case `{case_id}` references unknown skill `{skill_name}`."
                            )

        if has_placeholder_text(suite):
            placeholder_assets.append(str(path.relative_to(repo_root)))

    missing_templates = [path for path in REQUIRED_TEMPLATE_PATHS if not (repo_root / path).exists()]
    missing_generated_assets = [path for path in REQUIRED_GENERATED_PATHS if not (repo_root / path).exists()]

    run_manifest_count = 0
    run_suite_result_count = 0
    runs_root = repo_root / "benchmarks" / "runs"
    if runs_root.exists():
        for manifest_path in sorted(runs_root.glob("*/manifest.json")):
            run_manifest_count += 1
            manifest = read_json(manifest_path)
            host_name = manifest.get("host")
            if host_name not in hosts:
                issues.append(f"{manifest_path.relative_to(repo_root)}: unknown host `{host_name}`.")
            benchmark_type = manifest.get("benchmark_type")
            if benchmark_type not in evidence_levels:
                issues.append(f"{manifest_path.relative_to(repo_root)}: unknown benchmark_type `{benchmark_type}`.")

            suite_results = manifest.get("suite_results")
            if not isinstance(suite_results, list) or not suite_results:
                issues.append(f"{manifest_path.relative_to(repo_root)}: missing suite results.")
                continue

            seen_suite_ids: set[str] = set()
            for item in suite_results:
                suite_id = item.get("suite_id")
                file_name = item.get("file")
                if not suite_id or not file_name:
                    issues.append(f"{manifest_path.relative_to(repo_root)}: suite result entry missing suite_id or file.")
                    continue
                if suite_id in seen_suite_ids:
                    issues.append(f"{manifest_path.relative_to(repo_root)}: duplicate suite reference `{suite_id}`.")
                seen_suite_ids.add(suite_id)

                if suite_id not in suite_specs:
                    issues.append(f"{manifest_path.relative_to(repo_root)}: unknown suite `{suite_id}`.")
                    continue

                result_path = manifest_path.parent / file_name
                if not result_path.exists():
                    issues.append(
                        f"{manifest_path.relative_to(repo_root)}: referenced suite result file missing `{file_name}`."
                    )
                    continue

                run_suite_result_count += 1
                suite_result = read_json(result_path)
                if suite_result.get("suite_id") != suite_id:
                    issues.append(
                        f"{result_path.relative_to(repo_root)}: suite_id mismatch, expected `{suite_id}`."
                    )

                expected_case_ids = {case["id"] for case in suite_specs[suite_id]["cases"]}
                actual_case_ids = {case.get("case_id") for case in suite_result.get("cases", [])}
                if expected_case_ids != actual_case_ids:
                    missing = sorted(expected_case_ids - actual_case_ids)
                    unexpected = sorted(actual_case_ids - expected_case_ids)
                    if missing:
                        issues.append(
                            f"{result_path.relative_to(repo_root)}: missing case results for {', '.join(f'`{item}`' for item in missing)}."
                        )
                    if unexpected:
                        issues.append(
                            f"{result_path.relative_to(repo_root)}: unexpected case ids {', '.join(f'`{item}`' for item in unexpected)}."
                        )

                for case_result in suite_result.get("cases", []):
                    case_id = case_result.get("case_id", "unknown")
                    result = case_result.get("result")
                    baseline_result = case_result.get("baseline_result")
                    if result not in VALID_RESULT_VALUES:
                        issues.append(
                            f"{result_path.relative_to(repo_root)}: case `{case_id}` has invalid result `{result}`."
                        )
                    if baseline_result is not None and baseline_result not in VALID_RESULT_VALUES:
                        issues.append(
                            f"{result_path.relative_to(repo_root)}: case `{case_id}` has invalid baseline result `{baseline_result}`."
                        )

                if has_placeholder_text(suite_result):
                    placeholder_assets.append(str(result_path.relative_to(repo_root)))

            if has_placeholder_text(manifest):
                placeholder_assets.append(str(manifest_path.relative_to(repo_root)))

    simulated_root = repo_root / "benchmarks" / "simulated"
    if simulated_root.exists():
        for manifest_path in sorted(simulated_root.glob("*/manifest.json")):
            simulated_bundle_count += 1
            manifest = read_json(manifest_path)
            evidence_class = manifest.get("evidence_class")
            if evidence_class not in evidence_levels:
                issues.append(f"{manifest_path.relative_to(repo_root)}: unknown evidence_class `{evidence_class}`.")
                continue
            if evidence_levels[evidence_class].get("counts_toward_maturity"):
                issues.append(
                    f"{manifest_path.relative_to(repo_root)}: simulated bundles must use a non-counting evidence class."
                )
            if manifest.get("kind") != "simulated-benchmark-bundle":
                issues.append(f"{manifest_path.relative_to(repo_root)}: kind must be `simulated-benchmark-bundle`.")
            if not manifest.get("purpose_en") or not manifest.get("purpose_zh"):
                issues.append(f"{manifest_path.relative_to(repo_root)}: missing bilingual purpose.")
            if not isinstance(manifest.get("claims_en"), list) or not isinstance(manifest.get("claims_zh"), list):
                issues.append(f"{manifest_path.relative_to(repo_root)}: missing claims list.")
            if not isinstance(manifest.get("non_claims_en"), list) or not isinstance(manifest.get("non_claims_zh"), list):
                issues.append(f"{manifest_path.relative_to(repo_root)}: missing non-claims list.")

            bundle_hosts = manifest.get("hosts")
            if not isinstance(bundle_hosts, list) or not bundle_hosts:
                issues.append(f"{manifest_path.relative_to(repo_root)}: missing hosts.")
                bundle_hosts = []
            elif len(bundle_hosts) != len(set(bundle_hosts)):
                issues.append(f"{manifest_path.relative_to(repo_root)}: duplicate hosts are not allowed.")
            for host_name in bundle_hosts:
                if host_name not in supported_hosts:
                    issues.append(
                        f"{manifest_path.relative_to(repo_root)}: host `{host_name}` is not a supported public benchmark host."
                    )

            suite_refs = manifest.get("suite_refs")
            if not isinstance(suite_refs, list) or not suite_refs:
                issues.append(f"{manifest_path.relative_to(repo_root)}: missing suite_refs.")
                suite_refs = []
            else:
                if len(suite_refs) != len(set(suite_refs)):
                    issues.append(f"{manifest_path.relative_to(repo_root)}: duplicate suite_refs are not allowed.")
                for suite_id in suite_refs:
                    if suite_id not in suite_specs:
                        issues.append(f"{manifest_path.relative_to(repo_root)}: unknown suite_ref `{suite_id}`.")

            scorecard_path: Path | None = None
            report_path: Path | None = None
            report_zh_path: Path | None = None
            for key in ("scorecard", "report", "report_zh"):
                ref = manifest.get(key)
                if key == "report_zh" and not ref:
                    continue
                if not ref:
                    issues.append(f"{manifest_path.relative_to(repo_root)}: missing `{key}` reference.")
                    continue
                ref_path = (manifest_path.parent / ref).resolve()
                if not ref_path.exists():
                    issues.append(
                        f"{manifest_path.relative_to(repo_root)}: referenced `{key}` file missing `{ref}`."
                    )
                    continue
                if key == "scorecard":
                    scorecard_path = ref_path
                elif key == "report":
                    report_path = ref_path
                else:
                    report_zh_path = ref_path

            if scorecard_path is not None:
                scorecard = read_json(scorecard_path)
                if scorecard.get("repo_version") != repo_version:
                    issues.append(
                        f"{manifest_path.relative_to(repo_root)}: scorecard repo_version should equal `{repo_version}`."
                    )
                if scorecard.get("status") != evidence_class:
                    issues.append(
                        f"{manifest_path.relative_to(repo_root)}: scorecard status should equal evidence_class `{evidence_class}`."
                    )

                scorecard_suite_ids = {item.get("id") for item in scorecard.get("suite_scores", []) if item.get("id")}
                if set(suite_refs) != scorecard_suite_ids:
                    issues.append(
                        f"{manifest_path.relative_to(repo_root)}: suite_refs must match scorecard suite ids exactly."
                    )

                scorecard_host_ids = {item.get("host") for item in scorecard.get("host_scores", []) if item.get("host")}
                if set(bundle_hosts) != scorecard_host_ids:
                    issues.append(
                        f"{manifest_path.relative_to(repo_root)}: hosts must match scorecard host ids exactly."
                    )

                suite_total_from_scores = sum(item.get("cases_total", 0) for item in scorecard.get("suite_scores", []))
                if scorecard.get("summary", {}).get("cases_total") != suite_total_from_scores:
                    issues.append(
                        f"{manifest_path.relative_to(repo_root)}: scorecard summary cases_total must equal suite_scores total `{suite_total_from_scores}`."
                    )

            if report_path is not None:
                report_text = read_text(report_path)
                if not report_text.startswith("# Benchmark Report"):
                    issues.append(
                        f"{manifest_path.relative_to(repo_root)}: report must start with `# Benchmark Report`."
                    )
            if report_zh_path is not None:
                report_zh_text = read_text(report_zh_path)
                if not report_zh_text.startswith("# Benchmark 报告"):
                    issues.append(
                        f"{manifest_path.relative_to(repo_root)}: Chinese report must start with `# Benchmark 报告`."
                    )

            if has_placeholder_text(manifest):
                placeholder_assets.append(str(manifest_path.relative_to(repo_root)))

    comparison_criteria_count = 0
    comparison_weight_total = 0
    rubric_path = repo_root / "benchmarks" / "comparison" / "product-rubric.json"
    if rubric_path.exists():
        rubric = read_json(rubric_path)
        axes = rubric.get("axes", [])
        comparison_criteria_count = len(axes)
        comparison_weight_total = sum(item.get("weight", 0) for item in axes)
        if comparison_weight_total != 100:
            issues.append(
                f"{rubric_path.relative_to(repo_root)}: axis weights must total 100, got `{comparison_weight_total}`."
            )
        if has_placeholder_text(rubric):
            placeholder_assets.append(str(rubric_path.relative_to(repo_root)))
    else:
        issues.append("benchmarks/comparison/product-rubric.json: missing comparison rubric.")

    example_scorecard_path = repo_root / "benchmarks" / "results" / "example-scorecard.json"
    if example_scorecard_path.exists():
        example_scorecard = read_json(example_scorecard_path)
        suite_scores = example_scorecard.get("suite_scores", [])
        suite_total = sum(item.get("cases_total", 0) for item in suite_scores)
        suite_passed = sum(item.get("cases_passed", 0) for item in suite_scores)
        summary = example_scorecard.get("summary", {})
        if summary.get("cases_total") != suite_total:
            issues.append(
                f"{example_scorecard_path.relative_to(repo_root)}: summary cases_total should equal suite total `{suite_total}`."
            )
        if summary.get("cases_passed") != suite_passed:
            issues.append(
                f"{example_scorecard_path.relative_to(repo_root)}: summary cases_passed should equal suite passed `{suite_passed}`."
            )
        if has_placeholder_text(example_scorecard):
            placeholder_assets.append(str(example_scorecard_path.relative_to(repo_root)))

    evidence_index_path = repo_root / "benchmarks" / "results" / "evidence-index.json"
    if evidence_index_path.exists():
        evidence_index = read_json(evidence_index_path)
        summary = evidence_index.get("summary", {})
        if summary.get("committed_run_count") != run_manifest_count:
            issues.append(
                f"{evidence_index_path.relative_to(repo_root)}: committed_run_count should equal run manifest count `{run_manifest_count}`."
            )
        if summary.get("suite_coverage_count") != sum(1 for item in evidence_index.get("suite_coverage", []) if item.get("run_ids")):
            issues.append(
                f"{evidence_index_path.relative_to(repo_root)}: suite_coverage_count does not match suite_coverage payload."
            )
        supported_hosts = {
            item["name"] for item in read_json(repo_root / "catalog" / "hosts.json")["hosts"] if item.get("level") in {"first-class", "generated"}
        }
        actual_host_count = sum(
            1 for item in evidence_index.get("host_coverage", []) if item.get("host") in supported_hosts and item.get("committed_run_count", 0) > 0
        )
        if summary.get("supported_host_count_with_evidence") != actual_host_count:
            issues.append(
                f"{evidence_index_path.relative_to(repo_root)}: supported_host_count_with_evidence should equal `{actual_host_count}`."
            )
        if has_placeholder_text(evidence_index):
            placeholder_assets.append(str(evidence_index_path.relative_to(repo_root)))

    payload = {
        "benchmark_suite_count": len(suite_specs),
        "benchmark_case_count": suite_case_count,
        "language_counts": language_counts,
        "run_manifest_count": run_manifest_count,
        "run_suite_result_count": run_suite_result_count,
        "simulated_bundle_count": simulated_bundle_count,
        "comparison_criteria_count": comparison_criteria_count,
        "comparison_weight_total": comparison_weight_total,
        "missing_templates": missing_templates,
        "missing_generated_assets": missing_generated_assets,
        "placeholder_assets": sorted(set(placeholder_assets)),
        "issues": issues,
        "status": "ok" if not issues and not missing_templates and not missing_generated_assets and not placeholder_assets else "needs-fix",
    }

    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0

    lines = [
        "# Benchmark Doctor",
        "",
        f"- Suites: `{payload['benchmark_suite_count']}`",
        f"- Cases: `{payload['benchmark_case_count']}`",
        f"- Languages: `en={language_counts['en']}`, `zh-CN={language_counts['zh-CN']}`",
        f"- Run manifests: `{payload['run_manifest_count']}`",
        f"- Suite result files: `{payload['run_suite_result_count']}`",
        f"- Simulated bundles: `{payload['simulated_bundle_count']}`",
        f"- Comparison rubric axes: `{payload['comparison_criteria_count']}`",
        f"- Comparison rubric total weight: `{payload['comparison_weight_total']}`",
        f"- Status: `{payload['status']}`",
    ]
    if missing_templates:
        lines.extend(["", "## Missing templates"])
        lines.extend([f"- `{item}`" for item in missing_templates])
    if missing_generated_assets:
        lines.extend(["", "## Missing generated benchmark evidence assets"])
        lines.extend([f"- `{item}`" for item in missing_generated_assets])
    if payload["placeholder_assets"]:
        lines.extend(["", "## Placeholder or corrupted text detected"])
        lines.extend([f"- `{item}`" for item in payload["placeholder_assets"]])
    if issues:
        lines.extend(["", "## Issues"])
        lines.extend([f"- {item}" for item in issues])

    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
