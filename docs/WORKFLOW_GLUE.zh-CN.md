# 工作流

[English](./WORKFLOW_GLUE.md)

默认入口是[新时代 Agent Foundry 工作流](../workflows/new-era/COMMAND.zh-CN.md)，定义任务行为，不强制串行命令链。旧维护 ID 为导出兼容保留，但已移除宽泛的自动门禁链。

| 工作流 | 使用时机 |
|---|---|
| `new-era` | 按需要选择能力的日常实现。 |
| `agent-harness-maintenance` | 更新可复用的公开指令、工具和工作流资产。 |
| `skill-pack-maintenance` | 同步受影响的 skill、pack 和目录条目。 |
| `release-evidence-check` | 明确验收、审查、测试、交付或必需检查。 |
| `benchmark-refresh` | 明确评测或证据刷新。 |

双语源路径见 `catalog/workflows.json`。安装或导出不等于启动工作流，实际执行由当前用户要求和适用项目规则决定。

## 导出

```bash
python scripts/install_pack.py --host codex --target /path/to/project --workflow new-era
```

导出器可生成 Codex skills、Claude Code 项目命令、GitHub Copilot agent profiles、Cursor rules 或 Gemini CLI context。生成资产是提示或指令，不证明原生执行或强制约束。路径与限制见[安装说明](./INSTALL.zh-CN.md)和[支持矩阵](./SUPPORT_MATRIX.zh-CN.md)。

## 可选检查

用户明确要求验收时，先读工具作用域，再选择相关工具。`workflow_glue_doctor.py` 包含导出 dry-run，`release_doctor.py` 评估更广的发布资产，两者都不是自动修改步骤。GitHub 验证改为手动触发，只检查一个选定范围，不重新生成报告。

旧[工作流证据](./WORKFLOW_GLUE_EVIDENCE.zh-CN.md)记录上一版，不证明新执行约定或修改后的触发条件。历史结果与新评测请求分别处理。
