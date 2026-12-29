<p align="center">
  <a href="https://hebertzhu.github.io/agent-foundry/"><img src=".github/cover.jpg" width="100%" alt="Agent Foundry — Change. Keep. Prove."></a>
</p>

<p align="center"><strong>Give your coding agent one case to fix and one to protect.</strong></p>

<p align="center">
  <a href="https://hebertzhu.github.io/agent-foundry/"><strong>Try it live ↗</strong></a>　·　<a href="README.zh-CN.md">简体中文</a>　·　<a href="skills/agent-foundry/SKILL.md">Read the skill</a>　·　<a href="https://github.com/hebertzhu/agent-foundry/tree/gh-pages">Demo source</a>　·　<a href="LICENSE">MIT</a>
</p>

## Would you merge this fix?

A report shows a dash instead of zero. This one-line patch brings zero back.

```diff
- const label = v => String(v || "—")
+ const label = v => String(v ?? "—")
```

| Input | Before | Patch | Expected |
| :--- | :--- | :--- | :--- |
| `0` | `"—"` | `"0"` | `"0"` ✓ |
| `""` | `"—"` | `""` | `"—"` ✗ |

<details>
<summary><strong>See a fix that passes both cases</strong></summary>

`??` keeps an empty string. Here the report needs a dash for empty cells, so give numeric zero its own branch.

```js
const label = v => v === 0 ? "0" : String(v || "—")
```

[Run all three versions](https://hebertzhu.github.io/agent-foundry/?case=zero#demo) in your browser. Try the [root path](https://hebertzhu.github.io/agent-foundry/?case=path#demo) or [literal search](https://hebertzhu.github.io/agent-foundry/?case=search#demo) next.

</details>

## Try it in one message

Paste this into any coding agent. No install required.

```text
Change: Show numeric zero as "0" in the report.
Keep: Empty strings must still display as "—".
Prove: Run both inputs before and after. Show the actual outputs.
```

With the skill installed, “Fix the missing zero” is enough to get started. The agent looks for a second case in your tests and existing usage. For a review, try “Find a counterexample to this patch. Leave files untouched.”

## Install the skill

Run one command in your project. The [Skills CLI](https://github.com/vercel-labs/skills) requires Node.js 22.20+.

**Codex** · invoke with `$agent-foundry`

```sh
npx skills@1.13.1 add hebertzhu/agent-foundry -a codex --copy
```

**Claude Code** · invoke with `/agent-foundry`

```sh
npx skills@1.13.1 add hebertzhu/agent-foundry -a claude-code --copy
```

Prefer a manual copy? Put [SKILL.md](skills/agent-foundry/SKILL.md) in `.agents/skills/agent-foundry/` for Codex or `.claude/skills/agent-foundry/` for Claude Code. The skill has no runtime dependencies.

---

**Coming from 0.x?** The [old packs and installer](https://github.com/hebertzhu/agent-foundry/tree/2371fc8492f6b8de86480c895f6f4176dafc88b1) stay in Git history. Back up local edits before replacing an existing `agent-foundry` folder. [Release notes](https://github.com/hebertzhu/agent-foundry/releases/latest)
