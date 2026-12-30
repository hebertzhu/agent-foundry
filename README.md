<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/"><img src=".github/cover.jpg" width="100%" alt="Arcbolt — One task. Multiple agents. Keep the patch that passes."></a>
</p>
<p align="center">
  <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a>
</p>
<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/#try"><strong>Try it in your browser</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/hebertzhu/arcbolt/releases/latest/download/Arcbolt-windows-x64.zip"><strong>Download for Windows</strong></a> &nbsp;·&nbsp;
  <a href="#quick-start">Run from source</a> &nbsp;·&nbsp;
  <a href="docs/evidence.md">Inspect the evidence</a>
</p>

# Arcbolt

**A local workbench for coding agents.** Give up to four agents the same task in separate Git copies. Run your checks on each patch, compare the changes side by side, and choose what goes back into your project.

If an agent runs out of requests or misses a case, the next one can continue with its files and the failed checks. No need to paste a transcript into a new chat.

<details>
<summary><strong>Try a review on GitHub · Lin returns a ticket. Which patch would you keep?</strong></summary>

![Lin holds seat A12. Mia joined the waitlist twice, followed by Noah.](.github/ticket.svg)

**The rules** · Give the ticket to the first fan in line. Nobody can queue twice. Only release the seat if nobody is waiting. Expand a patch to see what happens.

<details>
<summary>A · Release the seat and keep the waitlist</summary>

**Failed.** Lin returned the ticket, but seat A12 is empty. Mia was first in line and still has no ticket.

</details>

<details>
<summary>B · Give Mia the ticket and remove the first entry</summary>

**Almost.** Mia gets A12, but the waitlist still reads `Mia → Noah`. She could take the next ticket too.

</details>

<details>
<summary>Reveal the fix and the check results</summary>

**Deduplicate in arrival order before assigning the ticket.** Mia gets A12 and only Noah stays in line. All three checks pass.

```diff
- const [next, ...rest] = queue
+ const [next, ...rest] = new Set(queue)
```

These are the recorded outcomes of the scripted example. [Inspect the functions and checks](web/tickets.mjs) · [Download the demo to apply and undo](https://github.com/hebertzhu/arcbolt/releases/download/v2.0.0/Arcbolt-demo.zip)

</details>
</details>

[![Arcbolt local workbench, showing two alternatives for a ticket return and the checks that separated them](site/assets/desk.webp)](https://hebertzhu.github.io/arcbolt/#workspace)

## Quick start

**Try it without installing anything.** Extract the [offline demo](https://github.com/hebertzhu/arcbolt/releases/download/v2.0.0/Arcbolt-demo.zip) and open `Arcbolt-en.html`. Try two scripted ticket fixes, check the results and undo. No Git or model key required.

**Windows x64** · Install [Git](https://git-scm.com/downloads), extract the [portable build](https://github.com/hebertzhu/arcbolt/releases/latest/download/Arcbolt-windows-x64.zip) and open **Start.cmd**. Node.js is included. Keep the terminal open while you work.

**From source** · Use Git and Node.js 22.19+ (24 recommended).

```sh
git clone https://github.com/hebertzhu/arcbolt.git
cd arcbolt
npm ci --ignore-scripts
npm start
```

1. **Try it offline.** Click **Run a guided example**. Two scripted solutions handle a returned concert ticket. Check why one leaves a fan stranded, apply the fix to the example, then undo it.
2. **Recheck a real bug.** Open **Public tasks → Recheck** on the first issue. Arcbolt downloads a pinned project and runs the upstream checks locally. No model account needed.
3. **Use your project.** Add a trusted Git folder. Choose setup and verification commands, select agents and start. One option is an installed, authenticated Codex CLI. [Connect another model →](docs/guide.md#agents)

## What happens when an agent stops?

On a real [camelcase regression](https://github.com/sindresorhus/camelcase/commit/c02f56b1557506103280d96496b1ff8f96803f8c), the original code changed `用户Id` to `用户id`. We capped DeepSeek Flash at five requests and then **manually** handed the unfinished copy to Codex.

| Version tested | Checks passed | Inspect |
| --- | ---: | --- |
| Original commit | 34 / 35 | [Source](https://github.com/sindresorhus/camelcase/tree/6b271bd43045a6c6f71e815bb7bf24f964767c46) |
| DeepSeek Flash at the cap | 32 / 35 | [Partial patch](records/camelcase/before-handoff.patch) |
| Codex after handoff | 35 / 35 | [Final patch](records/camelcase/after-handoff.patch) |
| Codex from scratch | 35 / 35 | [Independent patch](records/camelcase/codex.patch) |

The intermediate patch introduced two additional failures. Seeing those failures is why Arcbolt runs the checks itself. [Replay the handoff](https://hebertzhu.github.io/arcbolt/#evidence) or run `node bin/arcbolt.mjs replay camelcase` with the workbench closed.

Six independent Codex runs on selected public problems produced **486 passing checks and 20 skips** on Windows. Two problems came from SWE-bench Verified. This small, local evaluation does not measure relative model quality or establish a leaderboard score. [Protocols, failures and limits](docs/evidence.md)

## Inside the workbench

| When you want to… | What to do |
| --- | --- |
| Work across projects | Keep per-project settings, draft tasks from public GitHub issues, or attach selected project skills. |
| Compare approaches | Start with a plan or run up to four profiles. Inspect their patches and test output together. |
| Get unstuck | Queue a follow-up, set a fallback agent, continue the same copy or fork an earlier patch. |
| Finish by hand | Edit in CodeMirror, run checks again, then export, apply or undo the verified patch. |
| Choose a provider | Connect Codex, Claude Code, Pi CLI, ACP, DeepSeek or an OpenAI-compatible endpoint. Browse live tool routes on Hugging Face. |

[Agent setup and CLI](docs/guide.md) · [How the design evolved](docs/design.md) · [Releases](https://github.com/hebertzhu/arcbolt/releases) · [Report a problem](https://github.com/hebertzhu/arcbolt/issues)

**Trust boundary.** Arcbolt serves its UI on loopback. Agents and check commands can execute code on your machine. Git copies separate changes but do not isolate processes. Remote models can receive your prompt and source code and may charge for usage. Use trusted projects and review every patch. [Details](docs/guide.md#trust-and-data)

MIT · [Third-party notices](licenses/) · [Original v1 skill](https://github.com/hebertzhu/arcbolt/tree/v1.0.0)
