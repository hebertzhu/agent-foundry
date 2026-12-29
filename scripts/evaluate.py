"""Summarize explicitly recorded observations. Never invoke an agent or infer actions."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from catalog import ROOT, encode, read_json

LANGUAGES = ("en", "zh-CN")


def scenarios() -> dict:
    cases = read_json(ROOT / "benchmarks/scenarios.json")
    return {(case["id"], lang): case for case in cases for lang in LANGUAGES}


def evaluate(records: list) -> dict:
    cases = scenarios()
    labels = {label for case in cases.values() for label in case["require"] + case["forbid"]}
    seen = set()
    failures = []
    if not isinstance(records, list):
        raise ValueError("Expected a JSON array of observations.")
    for row in records:
        key = (row["id"], row["language"])
        if key not in cases or key in seen:
            raise ValueError(f"Unknown or duplicate case: {key}")
        observed = row["observed"]
        if not isinstance(observed, list) or not set(observed) <= labels:
            raise ValueError(f"Unknown actions: {key}. See benchmarks/scenarios.json.")
        if not isinstance(row.get("evidence"), str) or not row["evidence"].strip():
            raise ValueError(f"Provide a nonempty local evidence reference: {key}")
        seen.add(key)
        case = cases[key]
        missing = sorted(set(case["require"]) - set(observed))
        unexpected = sorted(set(case["forbid"]) & set(observed))
        if missing or unexpected:
            failures.append({"id": key[0], "language": key[1], "missing": missing, "forbidden": unexpected})
    return {
        "recorded": len(seen), "passed": len(seen) - len(failures), "failed": len(failures),
        "unobserved": len(cases) - len(seen), "failures": failures,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("observations", type=Path, nargs="?", help="Local JSON observations. Omit to list prompts.")
    parser.add_argument("--language", choices=LANGUAGES, help="List prompts in this language only.")
    args = parser.parse_args()
    if not args.observations:
        for (key, lang), case in scenarios().items():
            if not args.language or args.language == lang:
                print(f"{key} [{lang}] {case['prompt'][lang]}")
        return 0
    if args.language:
        parser.error("--language only applies to listing prompts")
    summary = evaluate(read_json(args.observations))
    print(encode(summary), end="")
    return int(bool(summary["failed"] or not summary["recorded"]))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8", errors="backslashreplace")
    try:
        raise SystemExit(main())
    except (OSError, ValueError, KeyError, TypeError) as exc:
        sys.exit(f"Invalid observations: {exc}")
