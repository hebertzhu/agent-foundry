# Why Arcbolt works this way

[English](../README.md) · [简体中文](../README.zh-CN.md) · [What ran](evidence.md)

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
| [Hugging Face · Inference Providers](https://huggingface.co/docs/inference-providers/en/index) and [SWE-bench Verified](https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified) | Discover tool-capable routes by price, speed or context. Reproduce two real issues with pinned tests. |

## What is running

- **Agent execution** uses the installed [Codex](https://github.com/openai/codex), Claude Code and [Pi](https://github.com/earendil-works/pi) CLIs, the [Agent Client Protocol SDK](https://github.com/agentclientprotocol/typescript-sdk), or Pi's agent core and OpenAI-compatible streaming adapter. No proprietary desktop client is redistributed.
- **Gateway integration** connects to [Magpie](https://github.com/yetone/magpie) or [CC Switch](https://github.com/farion1231/cc-switch) when the user has enabled a compatible proxy. It neither manages subscriptions nor imports login data.
- **Git** makes independent shallow copies. They take more disk space than linked worktrees but share no writable Git index, refs or configured origin with the original checkout. A temporary index captures new files, staged work and local commits relative to the initial revision.
- **Verification** records a patch digest before and after the user's command. A successful process that changes the patch requires another review. In the public exercises an extra checkout receives only the implementation patch and the pinned checks.
- **Interface** uses a local HTTP server, small browser modules, CodeMirror, [Lucide](https://lucide.dev/) icons and bundled fonts. The [static tour](../site/) runs the [same example functions](../web/tickets.mjs) as the offline exercise. It cannot see or control the local workbench.

## Scope

Arcbolt does not aim to replicate every feature of [T3 Code](https://github.com/pingdotgg/t3code) or [Orca](https://github.com/stablyai/orca). There is no cloud runner, shared remote workspace, full IDE extension marketplace, subscription switcher or unattended merge. A change that passes a weak check can still be wrong. Review the diff and choose tests that cover what matters.

## Design notes in Chinese

把项目、需求、验收和最终决定留在同一个地方，模型只负责其中一段。代理没完成时，下一位拿到的是当前文件和失败摘要。候选之间分别保存改动，用户可以看完证据再决定是否采用。项目级配置、排队追加、逐轮补丁、内置编辑器和有条件撤回，都源自上表里的具体使用场景。

Arcbolt 复用了 Pi、ACP SDK、CodeMirror 等成熟组件。对 T3 Code 和 Orca 吸收的是交互与项目组织经验。Magpie 和 CC Switch 通过已有代理接口接入，不会接管账号。公开实测采用小样本，不能说明它在每个场景下都领先其他平台。
