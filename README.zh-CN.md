<p align="center">
  <a href="https://hebertzhu.github.io/agent-foundry/zh/"><img src=".github/cover.jpg" width="100%" alt="Agent Foundry — 改什么，保留什么，怎么验。"></a>
</p>

<p align="center"><strong>让 AI 改代码，给它一个要修的例子，再给一个不能改坏的例子。</strong></p>

<p align="center">
  <a href="https://hebertzhu.github.io/agent-foundry/zh/"><strong>在线试试 ↗</strong></a>　·　<a href="README.md">English</a>　·　<a href="skills/agent-foundry/SKILL.md">查看技能</a>　·　<a href="https://github.com/hebertzhu/agent-foundry/tree/gh-pages">演示源码</a>　·　<a href="LICENSE">MIT 许可</a>
</p>

## 这行修复，你会合并吗？

报表把数字 0 显示成了横杠。只换一个运算符，0 就回来了。

```diff
- const label = v => String(v || "—")
+ const label = v => String(v ?? "—")
```

| 输入 | 原来 | 修复后 | 应该显示 |
| :--- | :--- | :--- | :--- |
| `0` | `"—"` | `"0"` | `"0"` ✓ |
| `""` | `"—"` | `""` | `"—"` ✗ |

<details>
<summary><strong>展开看两种输入都能通过的改法</strong></summary>

`??` 会保留空字符串，报表却需要把空字符串显示成横杠。单独处理数字 0，就能保留其他输入的原有行为。

```js
const label = v => v === 0 ? "0" : String(v || "—")
```

在浏览器里[运行三种写法](https://hebertzhu.github.io/agent-foundry/zh/?case=zero#demo)，也可以换成[根路径](https://hebertzhu.github.io/agent-foundry/zh/?case=path#demo)或[字面搜索](https://hebertzhu.github.io/agent-foundry/zh/?case=search#demo)。

</details>

## 复制这三行就能用

发给你常用的编程 Agent，无需安装。

```text
改什么：报表里的数字 0 要显示为「0」。
保留什么：空字符串仍然显示为「—」。
怎么验：改前改后分别跑这两个输入，贴出实际结果。
```

安装技能后可以直接说「修好报表里消失的 0」。技能会从项目测试和现有用法中，找出一个容易被误伤的例子。只想评审时，说「找出这个补丁的反例，不改文件」。

## 安装一个技能

在目标项目下，选择你使用的工具。以下命令通过 npx 运行 [Skills CLI](https://github.com/vercel-labs/skills)，需要 Node.js 22.20+。

**Codex** · 用 `$agent-foundry` 调用

```sh
npx skills@1.13.1 add hebertzhu/agent-foundry -a codex --copy
```

**Claude Code** · 用 `/agent-foundry` 调用

```sh
npx skills@1.13.1 add hebertzhu/agent-foundry -a claude-code --copy
```

也可以只复制 [SKILL.md](skills/agent-foundry/SKILL.md)。Codex 放在 `.agents/skills/agent-foundry/`，Claude Code 放在 `.claude/skills/agent-foundry/`。技能本身没有运行时依赖。

---

**从 0.x 升级？** [旧版技能包和安装器](https://github.com/hebertzhu/agent-foundry/tree/2371fc8492f6b8de86480c895f6f4176dafc88b1)保留在 Git 历史中。替换已有的 `agent-foundry` 文件夹前，请先备份自己的改动。[查看版本说明](https://github.com/hebertzhu/agent-foundry/releases/latest)
