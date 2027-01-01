# Why Arcbolt works this way

[English](../README.md) · [简体中文](../README.zh-CN.md) · [What ran](evidence.md)

## A second delivery on different inputs

The [v5 design record](product/5/) begins with the jobs people already do. A weekly report has to survive a renamed column. A quote can lose its source. A passing patch can miss a new constraint. The first result stays available while a new version is checked.

- **Reports** · [Local analysis](../studio/analysis.mjs) builds the group values, per-row reasons and a separate overall result. An [overview](../studio/overview.mjs) links those numbers to contributing rows. [Source replacement](../studio/versions.mjs) checks columns and conditions before reapplying a method. [Sharing](../studio/delivery.mjs) uses one snapshot for all files. Row and column choices apply to one export.
- **Evidence** · [Passage retrieval](../studio/evidence.mjs) keeps locations with the text. A local user can download a pinned English MiniLM model to reorder candidates. The user decides which quotes to keep. [Evaluation](product/5/13-retrieval.md) counts labeled passages in the top three.
- **Execution** · The [project overview](../web/project-board.mjs) compares separate tasks, usage and check output. [API slots](../src/request-queue.mjs) are shared across documents, coding, connection tests and model lists in the same process. One call at a time is the default. The [pause journal](../src/request-pauses.mjs) carries service waits across restarts. External tools have independent network access.

[Product requirements](product/5/03-product.md) · [Interaction](product/5/04-design.md) · [Architecture](product/5/05-architecture.md) · [Reuse and licensing](product/5/06-reuse.md)

## The shortest useful path

A visitor can open the [browser edition](https://hebertzhu.github.io/arcbolt/app/?lang=en), drop a workbook, check a total and export a file. That flow uses the same [analysis engine](../studio/analysis.mjs) as the local app. No account or model configuration stands in front of it.

The [document model](../studio/report.mjs) separates imported material, reversible cell corrections, calculated views, writing, AI drafts and review comments. A handoff preserves context. A client copy omits working notes. A template carries the method to a fresh input. These are three different sharing decisions.

In the local app, [workflows](../src/jobs.mjs) store steps and attempts separately. A reviewer can inspect the selected evidence, request a revision or resume unfinished work. [Planning](../studio/planning.mjs) can expose a table schema without its rows. [Citation and figure checks](../src/outcomes.mjs) can reject an unknown source or flag an unsupported quantity. The user remains responsible for whether a claim follows from the source.

## Why separate copies

Two answers can sound equally convincing and behave differently. The workbench gives each candidate the same starting files, keeps the check outside the conversation and lets a human choose the patch. In the [recorded camelcase task](../records/camelcase/), an unfinished edit made two additional checks fail. A reassuring message would not have exposed that regression.

## What carries over to the next attempt

A useful handoff starts with a reproducible failure. [Reproduce before fixing](product/4/25-reproduce.md) runs the original checks in the candidate. A passing original ends the task before a model is called. A nonzero exit gives the agent a short diagnostic. After editing, [case comparison](../src/checks.mjs) distinguishes a newly broken behavior from an old failure. A matching total alone can hide both a fix and a regression. A user can opt into higher reasoning on a supported DeepSeek connection only after failure.

[Worktree intake](../src/intake.mjs) keeps a source tree separate from the receiving project. It checks a common commit, lets the user choose tracked text changes and verifies the result in an independent copy. [Manual handoff](../src/brief.mjs) binds the reviewed destination, selection and current patch to the next request. Reopening a project can recover saved work. The operator decides which project notes to send again. No background service continuously reads other clients' sessions.

For [source arithmetic](product/4/23-two-formulas.md), a model identifies operands and operations. [The local calculator](../src/calculate.mjs) reads actual source values, evaluates allowed expressions and compares independent proposals. Same-number results can use different references. A person can inspect contributions and choose a different version. Both proposals can still be wrong. The [public-order trial](product/4/24-try.md) keeps formatting, numerical accuracy and citations separate.

### Which ACP?

The [client adapter](../src/acp.mjs) speaks [Agent Client Protocol](https://agentclientprotocol.com/get-started/introduction), the editor-to-agent protocol. The similarly named [Agent Communication Protocol](https://github.com/i-am-bee/acp) project joined A2A. Connecting an ACP coding agent here does not add A2A support. [Tool connections](../src/tools.mjs) are separate and require an explicit choice to run a tool.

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

Arcbolt 复用了 Pi、ACP SDK、CodeMirror 等成熟组件。T3 Code 的搜索排序与编码处理、Orca 的并发控制、CC Switch 的别名和 Magpie 的快照识别都保留了来源与许可。Magpie 和 CC Switch 通过已有代理接口接入，不会接管账号。[六个产品的实测](product/4/11-peer-results.md)逐条说明了哪些工作由哪一层完成。

实际接力保留了任务、代码、批注、检查和用户选中的项目经验。原版已经通过时，没有必要花掉一轮推理。失败后，同一个模型可以开启高推理再试。手动换人可以先预览交接内容。工作台没有常驻的跨产品会话监听，也不会自行把某个项目的经验转发到另一个项目。

这里连接的 ACP 指 [Agent Client Protocol](https://agentclientprotocol.com/get-started/introduction)，用于编辑器和编程代理之间的会话。另一个同名的 [Agent Communication Protocol](https://github.com/i-am-bee/acp) 项目已并入 A2A。当前版本没有实现 A2A 对等派工。
