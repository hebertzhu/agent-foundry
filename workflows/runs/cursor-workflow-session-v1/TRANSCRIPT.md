# Cursor Workflow Session Transcript

[English](./TRANSCRIPT.md) · [简体中文说明见下](#简体中文说明)

## Session summary

- Run id: `cursor-workflow-session-v1`
- Host: `cursor`
- Workflow: `release-evidence-check`
- Evidence type: `semi-automated-host-run`
- Workspace: repository root `<repo-root>`
- Public transcript note: local absolute paths were sanitized to `<repo-root>`.
- Observed host runtime: `Cursor Agent CLI 2026.03.25-933d5a6` inside WSL Ubuntu
- Observed session id: `053c878a-ec2d-436f-b227-c1c0c8209651`

## Commands observed

1. Export the workflow-specific Cursor rule:

   ```powershell
   python scripts/install_pack.py --host cursor --target <repo-root> --workflow release-evidence-check --force
   ```

2. Run the live Cursor Agent CLI session from WSL in the repository root:

   ```bash
   cd <repo-root>
   /root/.local/bin/agent -p --output-format stream-json --model auto --trust -f "<release-evidence-check prompt>"
   ```

3. Inside the live Cursor Agent session, observe these actions:

   ```text
   read .cursor/rules/agent-foundry-workflow-release-evidence-check.mdc
   read .codex/skills/agent-foundry-workflow-release-evidence-check/SKILL.md
   pwd && ls
   python scripts/release_doctor.py
   python scripts/benchmark_doctor.py
   python scripts/install_pack.py --host codex --pack engineering-workflow --target . --dry-run
   python scripts/install_pack.py --host cursor --pack product-design --target . --dry-run
   python scripts/install_pack.py --host gemini-cli --pack skill-authoring --target . --dry-run
   ```

## Observed result snapshot

- The Cursor Agent session initialized with `apiKeySource=login`, model `Auto`, and cwd `<repo-root>`.
- The agent explicitly stated that it would use the generated `release-evidence-check` workflow guidance before running commands.
- `release_doctor.py` returned `ok`.
- `benchmark_doctor.py` returned `ok`.
- The `codex + engineering-workflow` dry-run returned a JSON payload with `dry_run: true`.
- The `cursor + product-design` dry-run returned a JSON payload with `dry_run: true`.
- The `gemini-cli + skill-authoring` dry-run returned a JSON payload with `dry_run: true`.
- The final Cursor Agent summary explicitly stated that benchmark reports were **not** refreshed in the same change set.

## Observed outputs

- Generated workflow rule:
  - `.cursor/rules/agent-foundry-workflow-release-evidence-check.mdc`
- Dry-run receipt paths reported by the live session:
  - `.agent-foundry/receipts/codex-engineering-workflow.json`
  - `.agent-foundry/receipts/cursor-product-design.json`
  - `.agent-foundry/receipts/gemini-cli-skill-authoring.json`

## Boundaries

- This run proves that a real Cursor Agent CLI session can load the generated Cursor workflow rule and execute the `release-evidence-check` loop against the public repository state.
- This run does not prove that benchmark reports were rebuilt in the same session.
- This run also does not claim that the dry-run receipt paths were materially written, because the exported install actions were explicitly observed in `dry_run` mode.

## 简体中文说明

- 这次记录对应真实的 Cursor Agent CLI 会话，而不是模拟样例。
- 实际观察到的链路是：导出 `release-evidence-check` 的 Cursor workflow rule → 在 WSL Ubuntu 中启动真实 Cursor Agent → 读取生成的 Cursor rule 与 Codex workflow skill → 运行 `release_doctor.py`、`benchmark_doctor.py` 与三组 `install_pack.py --dry-run`。
- 这次 run 能证明当前公开仓的 `release-evidence-check` workflow 已经有一条真实的 Cursor 宿主执行证据。
- 这次 run 没有在同一会话里刷新 benchmark report，也不能把 dry-run 的 receipt 路径描述成实际写入成果。
