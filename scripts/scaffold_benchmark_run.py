from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path


VALID_BENCHMARK_TYPES = {
    "illustrative-example",
    "manual-transcript-review",
    "semi-automated-host-run",
    "automated-adapter-run",
}


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, payload: dict) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def resolve_output_root(repo_root: Path, output_root: str | None, run_id: str) -> Path:
    if output_root:
        root = Path(output_root)
        if not root.is_absolute():
            root = (Path.cwd() / root).resolve()
        return root / run_id
    return repo_root / "benchmarks" / "drafts" / run_id


def collect_selected_suites(repo_root: Path, suite_ids: list[str], packs: list[str]) -> list[dict]:
    all_suites = [read_json(path) for path in sorted((repo_root / "benchmarks" / "cases").glob("*.json"))]
    suite_map = {item["id"]: item for item in all_suites}
    selected: list[dict] = []
    seen: set[str] = set()

    for suite_id in suite_ids:
        if suite_id not in suite_map:
            raise ValueError(f"Unknown suite `{suite_id}`.")
        if suite_id not in seen:
            selected.append(suite_map[suite_id])
            seen.add(suite_id)

    for pack in packs:
        matched = [item for item in all_suites if item.get("pack") == pack]
        if not matched:
            raise ValueError(f"No suites found for pack `{pack}`.")
        for suite in matched:
            if suite["id"] not in seen:
                selected.append(suite)
                seen.add(suite["id"])

    if not selected:
        raise ValueError("Select at least one suite with `--suite` or `--pack`.")

    return selected


def build_case_result(case: dict, kind: str) -> dict:
    if kind == "workflow":
        return {
            "case_id": case["id"],
            "result": "not-run",
            "baseline_result": "unknown",
            "observed_sequence": [],
            "notes_en": "Fill this after running the host. Expected sequence: " + " -> ".join(case.get("expected_sequence", [])),
            "notes_zh": "宿主运行后再填写。预期序列：" + " -> ".join(case.get("expected_sequence", [])),
        }

    return {
        "case_id": case["id"],
        "result": "not-run",
        "baseline_result": "unknown",
        "observed_skill": None,
        "observed_pack": None,
        "notes_en": "Fill this after running the host. Expected skill: " + str(case.get("expected_skill")),
        "notes_zh": "宿主运行后再填写。预期 skill：" + str(case.get("expected_skill")),
    }


def build_run_notes(template_text: str, *, run_id: str, host: str, support_level: str, benchmark_type: str, status: str, repo_version: str, suites: list[dict]) -> str:
    suite_lines = []
    for suite in suites:
        suite_lines.append(
            f"- `{suite['id']}` · `{suite['kind']}` · `{suite['pack']}` · {len(suite['cases'])} cases"
        )
    replacements = {
        "{{run_id}}": run_id,
        "{{host}}": host,
        "{{support_level}}": support_level,
        "{{benchmark_type}}": benchmark_type,
        "{{status}}": status,
        "{{repo_version}}": repo_version,
        "{{suite_list}}": "\n".join(suite_lines),
    }
    result = template_text
    for old, new in replacements.items():
        result = result.replace(old, new)
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description="Scaffold a benchmark run draft for a host and selected suites.")
    parser.add_argument("--run-id", required=True, help="Draft run id, for example `claude-manual-routing-demo`.")
    parser.add_argument("--host", required=True, help="Host name from `catalog/hosts.json`.")
    parser.add_argument("--suite", action="append", default=[], help="Suite id to include. Can be repeated.")
    parser.add_argument("--pack", action="append", default=[], help="Include all suites for a pack. Can be repeated.")
    parser.add_argument(
        "--benchmark-type",
        default="manual-transcript-review",
        choices=sorted(VALID_BENCHMARK_TYPES),
        help="Evidence class for the draft.",
    )
    parser.add_argument("--status", default="draft-prep", help="Draft status label written into the manifest.")
    parser.add_argument("--support-level", help="Override support level. Defaults to host metadata.")
    parser.add_argument("--output-root", help="Directory where drafts should be created. Defaults to `benchmarks/drafts/`.")
    parser.add_argument("--notes-en", help="Override English manifest note.")
    parser.add_argument("--notes-zh", help="Override Chinese manifest note.")
    parser.add_argument("--force", action="store_true", help="Overwrite an existing draft directory.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    repo_version = (repo_root / "VERSION").read_text(encoding="utf-8").strip()
    host_map = {item["name"]: item for item in read_json(repo_root / "catalog" / "hosts.json")["hosts"]}
    if args.host not in host_map:
        raise ValueError(f"Unknown host `{args.host}`.")

    selected_suites = collect_selected_suites(repo_root, args.suite, args.pack)
    output_dir = resolve_output_root(repo_root, args.output_root, args.run_id)
    if output_dir.exists() and any(output_dir.iterdir()) and not args.force:
        raise ValueError(f"Draft directory `{output_dir}` already exists. Use `--force` to overwrite it.")
    output_dir.mkdir(parents=True, exist_ok=True)

    host_meta = host_map[args.host]
    support_level = args.support_level or host_meta.get("level", "unknown")
    notes_en = args.notes_en or f"Draft scaffold for a {args.host} benchmark run. Replace with real evidence before committing."
    notes_zh = args.notes_zh or f"{args.host} benchmark run 的草稿骨架。提交前请替换成真实证据。"

    manifest = {
        "run_id": args.run_id,
        "repo_version": repo_version,
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "status": args.status,
        "benchmark_type": args.benchmark_type,
        "host": args.host,
        "support_level": support_level,
        "notes_en": notes_en,
        "notes_zh": notes_zh,
        "suite_results": [],
    }

    for suite in selected_suites:
        file_name = f"{suite['id']}.json"
        manifest["suite_results"].append({"suite_id": suite["id"], "file": file_name})
        suite_result = {
            "suite_id": suite["id"],
            "status": args.status,
            "cases": [build_case_result(case, suite["kind"]) for case in suite["cases"]],
        }
        write_json(output_dir / file_name, suite_result)

    write_json(output_dir / "manifest.json", manifest)

    template_text = (repo_root / "benchmarks" / "templates" / "run-notes.template.md").read_text(encoding="utf-8")
    notes_text = build_run_notes(
        template_text,
        run_id=args.run_id,
        host=args.host,
        support_level=support_level,
        benchmark_type=args.benchmark_type,
        status=args.status,
        repo_version=repo_version,
        suites=selected_suites,
    )
    (output_dir / "RUN_NOTES.md").write_text(notes_text, encoding="utf-8")

    print(str(output_dir))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
