# 项目支持范围

[English](SUPPORT_MATRIX.md) · [安装说明](INSTALL.zh-CN.md)

Agent Foundry 导出完整的 [Agent Skills](https://agentskills.io/specification) 目录。工作流也采用技能格式，负责项目级任务。每个目录保留大小写准确的 `SKILL.md`，随附脚本、素材、参考资料和界面元数据一起复制。导出器不安装客户端本身。

| 客户端与官方参考 | `--host` | 项目内输出 |
|---|---|---|
| [Codex](https://developers.openai.com/codex/skills/) | `codex` | `.agents/skills/<name>/` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `claude` | `.claude/skills/<name>/` |
| [GitHub Copilot](https://docs.github.com/en/copilot/concepts/customizations/agent-skills) | `copilot` | `.github/skills/<name>/` |
| [Cursor 项目目录](https://cursor.com/docs/context/skills) | `cursor` | `.cursor/skills/<name>/` |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | `gemini-cli` | `.gemini/skills/<name>/` |

## 测试可以证明什么

- **项目导出。** [集成测试](../tests/test_install.py)覆盖全部包与目标组合，比较目录内容、恢复旧文件、检查文件名大小写，并实际运行复制出的 Notebook 工具。持续集成还会模拟写入失败。
- **客户端发现。** 需要兼容版本的客户端识别项目目录。部分客户端会读取多个路径，同一项目里无需向每个位置重复复制相同技能。插件与个人技能也可能重名。
- **实际运行。** 仓库测试不会启动五个客户端、核验账号权益或衡量模型效果。专项脚本可能另需浏览器、编辑器、Node、SDK、系统权限或已授权的 API 调用。运行前先看对应说明。
- **手动使用。** 其他客户端可按[项目约定](../examples/codex/AGENTS.zh-CN.md)自行适配。表外客户端没有自动导出实现。

## 在真实客户端验证

用临时项目打开选中的技能。记录客户端版本、实际目录、入口是否可见、显式选择能否加载随附资料。分别试一个匹配的请求和一个停止位置不同的相近请求，核对实际文件和操作。如何区分预期与观察见[行为检查](BENCHMARKS.zh-CN.md)。
