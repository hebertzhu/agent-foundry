# GitHub Copilot Workflow Session Transcript

[English](./TRANSCRIPT.md) · [简体中文说明见下](#简体中文说明)

## Session summary

- Run id: `copilot-workflow-session-v1`
- Host: `copilot`
- Workflow: `release-evidence-check`
- Evidence type: `manual-transcript-review`
- Workspace: repository root `<repo-root>`
- Public transcript note: local absolute paths were sanitized to `<repo-root>`.
- Observed export time: `2026-03-26T19:16:02Z`
- Observed host request time: `2026-03-26T19:16:14Z`

## Commands observed

1. Export the workflow-specific GitHub Copilot agent profile:

   ```powershell
   python scripts/install_pack.py --host copilot --target <repo-root> --workflow release-evidence-check --force
   ```

2. Read the generated agent profile:

   ```powershell
   Get-Content .github\agents\agent-foundry-release-evidence-check.agent.md
   ```

3. Attempt a live Copilot CLI request against the generated workflow asset:

   ```powershell
   copilot -p "Read .github/agents/agent-foundry-release-evidence-check.agent.md and reply with the first recommended script only." --add-dir <repo-root> --allow-all-paths --output-format json
   ```

## Observed host output

```text
{"type":"session.warning","data":{"warningType":"policy","message":"Third-party MCP servers are disabled by your organization's Copilot policy. Only built-in servers are available."}}
{"type":"session.mcp_server_status_changed","data":{"serverName":"github-mcp-server","status":"connected"}}
Error: Access denied by policy settings
```

## Observed result snapshot

- Workflow agent profile export succeeded.
- The live Copilot CLI request reached the host and returned a policy warning plus an `Access denied by policy settings` error.
- The workflow itself did **not** execute inside Copilot because the request was blocked before model output.

## Observed outputs

- Generated workflow agent profile:
  - `.github/agents/agent-foundry-release-evidence-check.agent.md`
- Export receipt:
  - `.agent-foundry/receipts/copilot-ad-hoc-export.json`

## Boundaries

- This run proves that the public repository can generate a Copilot workflow agent profile and that a real Copilot CLI request was attempted from this machine.
- This run also proves that the current GitHub Copilot policy on this account or organization blocks the live request, so this should be counted as **real blocked evidence**, not a successful workflow execution.

## 简体中文说明

- 这次记录对应真实的 GitHub Copilot CLI 会话，而不是模拟样例。
- 实际观察到的链路是：导出 `release-evidence-check` 的 Copilot workflow agent profile → 读取生成文件 → 发起 live Copilot CLI 请求。
- 真实宿主输出显示：请求到达了 Copilot CLI，但在真正执行 workflow 前被组织策略拦截。
- 所以这条证据是“真实阻塞证据”，不是“成功执行证据”。
