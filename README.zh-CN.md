# Agent Foundry

用可复用 skills、workflow glue、install packs 和 benchmarks，构建更强的 agents。

面向 AI IDE 与 CLI 的跨宿主、可 benchmark 的 skill system。

![Hosts](https://img.shields.io/badge/hosts-cross--host-black)
![Benchmarks](https://img.shields.io/badge/benchmarks-evidence--driven-blue)
![Docs](https://img.shields.io/badge/docs-bilingual-green)
![Status](https://img.shields.io/badge/status-public--ready-success)

[English](./README.md) · [安装](./docs/INSTALL.zh-CN.md) · [支持矩阵](./docs/SUPPORT_MATRIX.zh-CN.md) · [Benchmark 证据](./docs/BENCHMARK_EVIDENCE.zh-CN.md)

Agent Foundry 不是“再多一点 prompts”的合集，而是把零散 prompt、一次性 workflow 和宿主适配，整理成一套可公开复用的系统。

它的目标是让 Agent 能力更容易做到：

- 更容易触发
- 更容易复用
- 更容易安装
- 更容易评估
- 更容易持续升级

## 从这里开始

- [先安装一个 pack](./docs/INSTALL.zh-CN.md)
- [先看支持矩阵](./docs/SUPPORT_MATRIX.zh-CN.md)
- [先看 benchmark 证据](./docs/BENCHMARK_EVIDENCE.zh-CN.md)
- [维护 agent harness](./docs/AGENT_HARNESS.zh-CN.md)

## 为什么做这个

很多公开 skill 合集停留在“更多 prompts”。

Agent Foundry 更强调一整套系统能力：

- **Reusable skills**：能力可复用
- **Workflow glue**：任务能串起来
- **Install packs**：按宿主安装
- **Benchmark evidence**：质量可量化
- **Upgradeable structure**：可以长期维护和迭代

## 现在可以直接用什么

当前已实现的宿主：

- **First-class 安装宿主**：`Codex`、`Claude Code`、`GitHub Copilot`
- **Generated 适配宿主**：`Cursor`、`Gemini CLI`

当前公开产品面：

- `skills/`
- `packs/`
- `workflows/`
- `benchmarks/`
- `docs/`

公开 agent harness 模型见 [`docs/AGENT_HARNESS.zh-CN.md`](./docs/AGENT_HARNESS.zh-CN.md)。当你要把根指令、skills、hooks、tool 配置、custom agents 或本地 workflow 习惯转换成可移植公开资产时，优先按这里收口。

当前 public-ready packs 包括：

- `engineering-workflow`
- `product-design`
- `context-systems`
- `release-quality`
- `platform-apps`
- `backend-ai-apps`
- `docs-data-core`
- `docs-media`
- `automation-and-testing`
- `deploy-ops`
- `knowledge-ops`
- `security-quality`
- `skill-authoring`

## 这适合谁

- 想做可复用 agent workflows 的开发者
- 需要管理多宿主 agent 配置的团队
- 希望把 skill 质量做成可量化资产的人
- 在意安装、升级与维护安全性的维护者

## 这不是什么

- 不是私有 prompt 倾倒仓
- 不是只针对单一宿主的技巧堆
- 不是把 planned adapters 说成已实现
- 不是没有证据文件支撑的 benchmark 故事

它**不会**同步你的个人习惯、私有项目风格、个人 prompt 或项目隐私。

## 仓库结构

```text
agent-foundry/
├── skills/                 # 可公开复用的核心 skills
├── packs/                  # 可安装 pack 清单
├── catalog/                # 全量抽象能力与宿主信息
├── benchmarks/             # routing / workflow 证据集
├── workflows/              # 可复用的仓库级 workflow glue 资产
├── docs/                   # 中英文产品文档
└── scripts/                # 安装、维护、benchmark 工具
```

## 支持模型

- **First-class 安装宿主**：Codex、Claude Code、GitHub Copilot coding agent / CLI
- **Generated 适配宿主**：Cursor、Gemini CLI

计划中的宿主：

- Windsurf
- JetBrains + Copilot agent workflows
- Cline / Roo Code 风格系统

详见 [`docs/SUPPORT_MATRIX.zh-CN.md`](./docs/SUPPORT_MATRIX.zh-CN.md)。

## 为什么这个方向值得做

市面上很多合集各有强项：

- 有的 prompt 很强
- 有的工程 workflow 很强
- 有的覆盖面很广
- 有的安装很方便

但很少有项目能同时做好：

- 可复用抽象
- benchmark 证据
- 升级安全
- 多宿主迁移
- 中英双语公开文档

Agent Foundry 的目标，就是把这几件事一起补齐。

## 版本与发布

- 仓库版本写在 `VERSION`
- 稳定 pack 版本记录在 `release/release-manifest.json`
- 发布历史写在 `CHANGELOG.md`，简体中文镜像见 `CHANGELOG.zh-CN.md`
- 发布前校验由 `scripts/release_doctor.py` 负责

## 快速开始

### 给 Codex 安装工程 workflow pack

```bash
python scripts/install_pack.py --host codex --pack engineering-workflow --target /path/to/project
```

### 给 Claude Code 导出 workflow glue

```bash
python scripts/install_pack.py --host claude --pack engineering-workflow --target /path/to/project --include-workflows
```

### 给 Codex 导出 workflow glue

```bash
python scripts/install_pack.py --host codex --pack engineering-workflow --target /path/to/project --include-workflows
```

### 给 Cursor 导出 workflow glue

```bash
python scripts/install_pack.py --host cursor --pack engineering-workflow --target /path/to/project --include-workflows
```

### 给 Gemini CLI 导出 workflow glue

```bash
python scripts/install_pack.py --host gemini-cli --pack engineering-workflow --target /path/to/project --include-workflows
```

### 生成 benchmark 报告

```bash
python scripts/build_benchmark_report.py --input benchmarks/results/example-scorecard.json --output benchmarks/results/example-report.md
python scripts/build_benchmark_report.py --input benchmarks/results/example-scorecard.json --output benchmarks/results/example-report.zh-CN.md --language zh-CN
```

### 一键刷新 simulated benchmark 产品面

```bash
python scripts/refresh_simulated_benchmark_surface.py
```

### 校验 benchmark 资产并聚合一个样例 run

```bash
python scripts/benchmark_doctor.py
python scripts/aggregate_benchmark_runs.py --manifest benchmarks/runs/sample-manual-codex/manifest.json --output benchmarks/results/sample-manual-codex-scorecard.json
python scripts/build_benchmark_evidence_report.py --json-output benchmarks/results/evidence-index.json --md-output docs/BENCHMARK_EVIDENCE.md --md-zh-output docs/BENCHMARK_EVIDENCE.zh-CN.md
```

### 搭下一个真实宿主 run 的骨架

```bash
python scripts/scaffold_benchmark_run.py --run-id <next-run-id> --host <host> --suite core-routing-bilingual --suite engineering-workflow
```

### 做发布就绪检查

```bash
python scripts/release_doctor.py
```

### 生成 workflow glue 证据页

```bash
python scripts/workflow_glue_doctor.py
python scripts/build_workflow_glue_evidence_report.py
```

### 维护可移植 agent harness 资产

```bash
python scripts/install_pack.py --list-workflows
python scripts/workflow_glue_doctor.py
```

### 搭下一条真实 workflow session 草稿

```bash
python scripts/scaffold_workflow_session_run.py --run-id <next-run-id> --host <host> --workflow <workflow-id>
python scripts/draft_workflow_session_doctor.py --draft-dir workflows/drafts/<next-run-id>
```

### 回滚一次成功安装

```bash
python scripts/rollback_install.py --target /path/to/project --host codex --pack engineering-workflow
```

### 跑维护诊断

```bash
python scripts/maintenance_doctor.py --changed-skill planning-with-files --changed-skill using-git-worktrees
```

## 公开证据模型

这个仓库把 benchmark 证据当成产品能力的一部分，而不是可有可无的附件。

每次关键改动，最好都回答 4 个问题：

- routing 命中有没有提升？
- 误触发有没有下降？
- 中英双语样例是否仍一致？
- 各宿主适配是否仍成立？

## 社区方向

我们希望 Agent Foundry 做到：越多人使用，越可复用；越多次迭代，越可量化。

这意味着：

- 贡献必须提升可测质量
- packs 必须保持可复用
- 宿主适配必须明确标注支持级别
- 私有上下文绝不能泄漏进公开资产

## 参考生态

这个仓库吸收了当前公开生态里一些成熟做法：

- [obra/superpowers](https://github.com/obra/superpowers)
- [anthropics/skills](https://github.com/anthropics/skills)
- [GitHub Copilot Agent Skills docs](https://docs.github.com/en/copilot/concepts/agents/about-agent-skills)
- [Cursor Rules docs](https://docs.cursor.com/en/context/rules)
- [OpenAI Codex CLI getting started](https://help.openai.com/en/articles/11096431-openai-codex-ci-getting-started)
- [google-gemini/gemini-cli](https://github.com/google-gemini/gemini-cli)

## 下一步

- 扩大 public-ready skills 覆盖
- 增加 benchmark 数据集
- 补强生成式宿主 adapter
- 发布可复用的 release scorecards
- 把社区反馈持续转成可量化提升
