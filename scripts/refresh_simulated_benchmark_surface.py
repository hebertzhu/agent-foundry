from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path


def run_step(command: list[str], cwd: Path, label: str) -> None:
    completed = subprocess.run(command, cwd=str(cwd), check=False, capture_output=True, text=True, encoding="utf-8")
    if completed.returncode != 0:
        details = completed.stderr.strip() or completed.stdout.strip() or f"{label} failed with exit code {completed.returncode}."
        raise RuntimeError(f"{label} failed: {details}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Refresh the simulated benchmark product surface: bundle manifest, report, evidence index, and doctors."
    )
    parser.add_argument("--bundle-id", default="example-scorecard-bundle", help="Simulated bundle id to refresh.")
    parser.add_argument(
        "--scorecard",
        default="benchmarks/results/example-scorecard.json",
        help="Scorecard JSON path relative to repo root or absolute path.",
    )
    parser.add_argument(
        "--report",
        default="benchmarks/results/example-report.md",
        help="Report Markdown output path relative to repo root or absolute path.",
    )
    parser.add_argument(
        "--report-zh",
        default="benchmarks/results/example-report.zh-CN.md",
        help="Chinese report Markdown output path relative to repo root or absolute path.",
    )
    parser.add_argument(
        "--json-output",
        default="benchmarks/results/evidence-index.json",
        help="Evidence index JSON output path relative to repo root or absolute path.",
    )
    parser.add_argument(
        "--md-output",
        default="docs/BENCHMARK_EVIDENCE.md",
        help="English evidence Markdown output path relative to repo root or absolute path.",
    )
    parser.add_argument(
        "--md-zh-output",
        default="docs/BENCHMARK_EVIDENCE.zh-CN.md",
        help="Chinese evidence Markdown output path relative to repo root or absolute path.",
    )
    parser.add_argument("--host", action="append", default=[], help="Supported host to include in the simulated bundle.")
    parser.add_argument("--suite", action="append", default=[], help="Suite id to include in the simulated bundle.")
    parser.add_argument("--pack", action="append", default=[], help="Pack name whose suites should be included.")
    parser.add_argument("--all-suites", action="store_true", help="Include all suites in the simulated bundle.")
    parser.add_argument("--skip-bundle", action="store_true", help="Skip regenerating the simulated bundle manifest.")
    parser.add_argument("--skip-report", action="store_true", help="Skip regenerating the benchmark report.")
    parser.add_argument("--skip-evidence", action="store_true", help="Skip regenerating the evidence index and docs.")
    parser.add_argument("--skip-doctors", action="store_true", help="Skip benchmark/release/workflow doctor validation.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    python_exe = sys.executable

    scorecard_path = Path(args.scorecard)
    if not scorecard_path.is_absolute():
        scorecard_path = repo_root / scorecard_path
    report_path = Path(args.report)
    if not report_path.is_absolute():
        report_path = repo_root / args.report
    report_zh_path = Path(args.report_zh)
    if not report_zh_path.is_absolute():
        report_zh_path = repo_root / args.report_zh
    json_output_path = Path(args.json_output)
    if not json_output_path.is_absolute():
        json_output_path = repo_root / args.json_output
    md_output_path = Path(args.md_output)
    if not md_output_path.is_absolute():
        md_output_path = repo_root / args.md_output
    md_zh_output_path = Path(args.md_zh_output)
    if not md_zh_output_path.is_absolute():
        md_zh_output_path = repo_root / args.md_zh_output

    if not args.skip_report:
        run_step(
            [
                python_exe,
                str(repo_root / "scripts" / "build_benchmark_report.py"),
                "--input",
                str(scorecard_path),
                "--output",
                str(report_path),
            ],
            cwd=repo_root,
            label="build_benchmark_report",
        )
        run_step(
            [
                python_exe,
                str(repo_root / "scripts" / "build_benchmark_report.py"),
                "--input",
                str(scorecard_path),
                "--output",
                str(report_zh_path),
                "--language",
                "zh-CN",
            ],
            cwd=repo_root,
            label="build_benchmark_report_zh",
        )

    if not args.skip_bundle:
        bundle_command = [
            python_exe,
            str(repo_root / "scripts" / "scaffold_simulated_bundle.py"),
            "--bundle-id",
            args.bundle_id,
            "--scorecard",
            str(scorecard_path),
            "--report",
            str(report_path),
            "--report-zh",
            str(report_zh_path),
            "--force",
        ]
        if args.all_suites or (not args.suite and not args.pack):
            bundle_command.append("--all-suites")
        for host_name in args.host:
            bundle_command.extend(["--host", host_name])
        for suite_id in args.suite:
            bundle_command.extend(["--suite", suite_id])
        for pack_name in args.pack:
            bundle_command.extend(["--pack", pack_name])
        run_step(bundle_command, cwd=repo_root, label="scaffold_simulated_bundle")

    if not args.skip_evidence:
        run_step(
            [
                python_exe,
                str(repo_root / "scripts" / "build_benchmark_evidence_report.py"),
                "--json-output",
                str(json_output_path),
                "--md-output",
                str(md_output_path),
                "--md-zh-output",
                str(md_zh_output_path),
            ],
            cwd=repo_root,
            label="build_benchmark_evidence_report",
        )

    if not args.skip_doctors:
        run_step([python_exe, str(repo_root / "scripts" / "benchmark_doctor.py")], cwd=repo_root, label="benchmark_doctor")
        run_step([python_exe, str(repo_root / "scripts" / "release_doctor.py")], cwd=repo_root, label="release_doctor")
        run_step([python_exe, str(repo_root / "scripts" / "workflow_glue_doctor.py")], cwd=repo_root, label="workflow_glue_doctor")

    print("# Simulated benchmark surface refreshed")
    print("")
    print(f"- Bundle: `{args.bundle_id}`")
    print(f"- Scorecard: `{scorecard_path}`")
    print(f"- Report: `{report_path}`")
    print(f"- Chinese report: `{report_zh_path}`")
    print(f"- Evidence index: `{json_output_path}`")
    print(f"- Evidence docs: `{md_output_path}` / `{md_zh_output_path}`")
    print(f"- Doctors run: `{'no' if args.skip_doctors else 'yes'}`")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
