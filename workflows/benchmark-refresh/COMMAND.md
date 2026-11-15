# Benchmark Refresh

[简体中文](./COMMAND.zh-CN.md)

Use only for an explicit benchmark or evidence-refresh request. Do not start this workflow as a side effect of editing a skill or workflow.

Choose the requested suite and run manifests. Distinguish measured runs, manual records, simulated examples, and unexecuted drafts. Aggregate only the selected real input and generate only the requested reports. Available helpers are `scripts/aggregate_benchmark_runs.py`, `scripts/build_benchmark_report.py`, and `scripts/build_benchmark_evidence_report.py`.

Do not turn an expected result into an observed result, rewrite old transcripts, or carry old scores forward as proof of a revised workflow. A new workflow needs its own evaluation before making performance claims.

Report the input runs, output files, checks actually performed, and coverage gaps. Keep raw private transcripts and configuration out of public evidence.
