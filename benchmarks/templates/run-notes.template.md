# Benchmark Run Notes

- Run id: `{{run_id}}`
- Host: `{{host}}`
- Support level: `{{support_level}}`
- Benchmark type: `{{benchmark_type}}`
- Status: `{{status}}`

## Purpose

Use this file to capture how the run was performed and what still needs human review before moving anything into `benchmarks/runs/`.

## Included suites

{{suite_list}}

## Environment snapshot

- Host version: `[fill-in]`
- Repo version: `{{repo_version}}`
- Skill / pack version note: `[fill-in]`
- Date: `[fill-in]`

## Execution method

- How the prompts were run: `[fill-in]`
- Whether any automation was used: `[fill-in]`
- What remained manual: `[fill-in]`

## Review checklist

- [ ] Every suite result file was filled using real host output.
- [ ] `not-run` placeholders were replaced where the run actually happened.
- [ ] `baseline_result` was recorded honestly or left as `unknown` when unavailable.
- [ ] Notes explain any ambiguity, manual judgment, or host limitation.
- [ ] The run is ready to move from `benchmarks/drafts/` into `benchmarks/runs/`.

## Findings

- Strengths: `[fill-in]`
- Weaknesses: `[fill-in]`
- Regressions or surprises: `[fill-in]`

## Integrity note

Do not move this run into `benchmarks/runs/` until the result files reflect real execution evidence.
