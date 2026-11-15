# Acceptance and Release Evidence

[简体中文](./COMMAND.zh-CN.md)

Use only when the user requests testing, review, acceptance, delivery, or release readiness, or when an applicable project requirement calls for it. An ordinary edit or commit request does not by itself start this workflow.

Identify the intended claim and affected surface. Run required project checks and the smallest relevant additional checks. A workflow catalog change, an installer change, and a runtime integration need different evidence; do not make them all run the same repository-wide chain.

Available tools include `scripts/release_doctor.py`, `scripts/benchmark_doctor.py`, and `scripts/workflow_glue_doctor.py`. Read their scope before selecting one: some invoke other checks or export dry-runs. Use install/export dry-runs only when installation behavior is part of the acceptance request. Generate reports only when requested, using actual run data.

Report exact checks and outcomes, skipped checks and limitations. Old, simulated, or manual evidence must retain its original scope. Acceptance does not authorize commit, push, merge, deployment, or publication unless included in the user's authorization.
