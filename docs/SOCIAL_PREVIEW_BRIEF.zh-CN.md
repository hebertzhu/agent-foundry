# GitHub Social Preview 封面 Brief

[English](./SOCIAL_PREVIEW_BRIEF.md)

## 目标

做一张 GitHub Social Preview 封面图，让 `Agent Foundry` 一眼传达出：

- 可信
- 可复用
- 跨宿主
- 可衡量

这张图需要在小尺寸下依然清楚，并且和 `README.md` 的公开产品叙事保持一致。

## 推荐方向

建议走 **工业化系统感**，不要做成吵闹的 “AI 霓虹海报”。

这个仓库最强的地方，不是“看起来很 AI”，而是它像一个：

- 产品化的 skill system
- 可复用的 workflow foundation
- 带 benchmark 证据意识的工程资产

所以封面更适合做成 **有品味的软件基础设施感**，而不是抽象概念图。

## 主推荐文案

### 眉标

`Cross-host · Installable · Benchmarkable`

### 主标题

`Agent Foundry`

### 副标题

`Build better agents with reusable skills, workflow glue, install packs, and benchmarks.`

### 证明型标签

- `Reusable skills`
- `Workflow glue`
- `Install packs`
- `Benchmarks`

## 可替换文案组

如果你想强调别的侧重点，可以用下面这些备选。

### 方案 A — 产品名优先

- 标题：`Agent Foundry`
- 副标题：`A cross-host, benchmarkable skill system for AI IDEs and CLIs.`

### 方案 B — 结果感优先

- 标题：`Build better agents`
- 副标题：`Reusable skills, workflow glue, install packs, and benchmarks for AI IDEs and CLIs.`

### 方案 C — 证据感优先

- 标题：`Benchmarkable agent workflows`
- 副标题：`Reusable skills and installable packs for AI IDEs and CLIs.`

## 推荐构图

画布：

- `1280 × 640`
- 所有关键内容放进 `96px` 安全边距内

建议采用 **60 / 40 分栏**：

- 左侧 `60%`：品牌与价值表达
- 右侧 `40%`：系统模块 / 结构化证明

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ 眉标                                                                         │
│ Agent Foundry                     ┌──────────────┐   ┌──────────────┐        │
│ 副标题                            │   Skills     │──▶│ Workflows    │        │
│                                   └──────────────┘   └──────────────┘        │
│ [Reusable skills] [Workflow glue] ┌──────────────┐   ┌──────────────┐        │
│ [Install packs]   [Benchmarks]    │    Packs     │──▶│ Benchmarks   │        │
│                                   └──────────────┘   └──────────────┘        │
└──────────────────────────────────────────────────────────────────────────────┘
```

## 视觉系统

### 背景

- 深石墨 / 深夜蓝渐变
- 可以带一点轻微网格感、蓝图感
- 不要做很重的粒子流、噪点云

建议配色：

- 背景：`#0B1020` 到 `#111827`
- 主文字：`#F8FAFC`
- 次文字：`#94A3B8`
- 强调色 1：`#F59E0B`
- 强调色 2：`#38BDF8`

### 字体层级

- 标题大而稳
- 副标题紧凑、高对比
- 标签和模块卡片必须短、可扫读
- 总字数尽量少

### 视觉母题

推荐用 **模块卡片 + 连接线**。

这会比随机 AI 图更贴近产品本身，因为它直接传达了：

- 可复用的积木
- workflow glue
- pack 化安装
- benchmarkable structure

## 不建议做的

- 一上来堆很多宿主 logo
- 文案太长
- 满屏发光的 AI 海报风
- 和产品无关的伪 3D 机械
- 很小很密、根本看不清的 benchmark 细节

如果你想带一点 host 感，建议先用文字标签，不要先用第三方 logo：

- `Codex`
- `Copilot`
- `Cursor`
- `Gemini CLI`

首个公开版本里，优先用文字 chip，而不是第三方品牌图形。

## 导出检查清单

- 按 `1280 × 640` 导出
- 在 GitHub 卡片缩略尺寸下检查可读性
- 标题和副标题必须都在左侧安全区内
- 即使被社交平台轻微居中裁切，也不能伤到核心信息
- 文件体积尽量轻

## 已附带的源文件

仓内已附一个起步源文件：

- `docs/assets/social-preview-template.svg`

建议流程：

1. 用 Figma、Illustrator 或浏览器打开 SVG
2. 按需要微调颜色或字体
3. 导出 PNG
4. 上传到 GitHub 仓库的 social preview 设置里
