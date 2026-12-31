# Why Arcbolt works this way

[English](../README.md) · [简体中文](../README.zh-CN.md) · [What ran](evidence.md)

## The shortest useful path

A visitor can open the [browser edition](https://hebertzhu.github.io/arcbolt/app/?lang=en), drop a workbook, check a total and export a file. That flow uses the same [analysis engine](../studio/analysis.mjs) as the local app. No account or model configuration stands in front of it.

The [document model](../studio/report.mjs) separates imported material, reversible cell corrections, calculated views, writing, AI drafts and review comments. A handoff preserves context. A client copy omits working notes. A template carries the method to a fresh input. These are three different sharing decisions.

In the local app, [workflows](../src/jobs.mjs) store steps and attempts separately. A reviewer can inspect the selected evidence, request a revision or resume unfinished work. [Planning](../studio/planning.mjs) can expose a table schema without its rows. [Citation and figure checks](../src/outcomes.mjs) can reject an unknown source or flag an unsupported quantity. The user remains responsible for whether a claim follows from the source.

## Why separate copies

Two answers can sound equally convincing and behave differently. The workbench gives each candidate the same starting files, keeps the check outside the conversation and lets a human choose the patch. In the [recorded camelcase task](../records/camelcase/), an unfinished edit made two additional checks fail. A reassuring message would not have exposed that regression.

## What we borrowed

These public discussions informed the design. Some requests have since been resolved upstream. They are examples of workflows people care about, not measurements of current product quality.

| Starting point | Decision in Arcbolt |
| --- | --- |
| [T3 Code · missing progress](https://github.com/pingdotgg/t3code/issues/27443) and [queued follow-ups](https://github.com/pingdotgg/t3code/issues/231) | Create a task before work begins. Show its state and recent tools, and let the user queue a follow-up without interrupting edits. |
| [Orca · project-specific choices](https://github.com/stablyai/orca/issues/23227) and [embedded editing](https://github.com/stablyai/orca/issues/7754) | Remember the last agent selection for each project. Review files with [CodeMirror](https://codemirror.net/). Editing a candidate invalidates its last verification. |
| [CC Switch · CLI support requests](https://github.com/farion1231/cc-switch/issues/1855) | Let users connect an existing local proxy and add named profiles. Keep Arcbolt settings independent of other clients' global configuration. |
| [Magpie · long command arguments](https://github.com/yetone/magpie/issues/4978) | Send prompts over stdin, limit handoff context and support the local gateway. Arcbolt cannot control how downstream tools launch their own subprocesses. |
| [Pi · connection reliability](https://github.com/earendil-works/pi/issues/4945) | Use Pi's agent loop and provider descriptors. Preserve changes from interrupted attempts and optionally assign another agent. |
| [Codex · undo](https://github.com/openai/codex/issues/9203) | Keep one reversible application per candidate. Check the commit, staging area and changed file fingerprints before reversing it. |
| [Mira · work alongside others](https://mira.pro/docs/team-guides/work-side-by-side) | Tie comments to the work and move it between people with an explicit file. There is no shared host or live coediting. |
| [Hugging Face · Inference Providers](https://huggingface.co/docs/inference-providers/en/index) and [SWE-bench Verified](https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified) | Discover tool-capable routes by price, speed or context. Reproduce two real issues with pinned tests. |

## What we reuse

We adapted small MIT-licensed modules from T3 Code ([ranking](../studio/ranking.mjs) and [encoding](../studio/encoding.mjs)), Orca ([bounded concurrency](../src/concurrency.mjs)), CC Switch ([provider aliases](../studio/aliases.mjs)) and Magpie ([dated model names](../studio/presets.mjs)). See the [source ledger](product/06-sources.md) and [licenses](../licenses/). We use the Pi, ACP, CodeMirror, document and chart libraries via locked dependencies. The [build](../scripts/studio.mjs) collects the notices for the modules that actually ship.

## What is running

- **Agent execution** uses the installed [Codex](https://github.com/openai/codex), Claude Code and [Pi](https://github.com/earendil-works/pi) CLIs, the [Agent Client Protocol SDK](https://github.com/agentclientprotocol/typescript-sdk), or Pi's agent core and OpenAI-compatible streaming adapter. No proprietary desktop client is redistributed.
- **Gateway integration** connects to [Magpie](https://github.com/yetone/magpie) or [CC Switch](https://github.com/farion1231/cc-switch) when the user has enabled a compatible proxy. It neither manages subscriptions nor imports login data.
- **Git** makes independent shallow copies. They take more disk space than linked worktrees but share no writable Git index, refs or configured origin with the original checkout. A temporary index captures new files, staged work and local commits relative to the initial revision.
- **Verification** records a patch digest before and after the user's command. A successful process that changes the patch requires another review. In the public exercises an extra checkout receives only the implementation patch and the pinned checks.
- **Interface** uses a local HTTP server, small browser modules, CodeMirror, [Lucide](https://lucide.dev/) icons and bundled fonts. The [static site](../site/) includes the report workspace and the [same ticket functions](../web/tickets.mjs) as the local exercise. The browser build disallows network connections from the report page and cannot control the local workbench.

## Scope

Arcbolt does not aim to replicate every feature of [T3 Code](https://github.com/pingdotgg/t3code) or [Orca](https://github.com/stablyai/orca). There is no cloud runner, shared remote workspace, full IDE extension marketplace, subscription switcher or unattended merge. A change that passes a weak check can still be wrong. Review the diff and choose tests that cover what matters.

## Design notes in Chinese

把项目、需求、验收和最终决定留在同一个地方，模型只负责其中一段。代理没完成时，下一位拿到的是当前文件和失败摘要。候选之间分别保存改动，用户可以看完证据再决定是否采用。项目级配置、排队追加、逐轮补丁、内置编辑器和有条件撤回，都源自上表里的具体使用场景。

Arcbolt 复用了 Pi、ACP SDK、CodeMirror 等成熟组件。T3 Code 的搜索排序与编码处理、Orca 的并发控制、CC Switch 的别名和 Magpie 的快照识别都保留了来源与许可。Magpie 和 CC Switch 通过已有代理接口接入，不会接管账号。[本版交付对照](product/07-delivery.md)列出已验证的范围和未做的比较。
