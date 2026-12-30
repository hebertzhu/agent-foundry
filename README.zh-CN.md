<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/zh/"><img src=".github/cover.jpg" width="100%" alt="Arcbolt 电弧 · 多个 AI，各做一版。验收通过，再选用。"></a>
</p>
<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>
<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/zh/#try"><strong>在线体验</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/hebertzhu/arcbolt/releases/latest/download/Arcbolt-windows-x64.zip"><strong>下载 Windows 版</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/hebertzhu/arcbolt/releases/latest/download/Arcbolt-cn.mp4">23 秒短片</a> &nbsp;·&nbsp;
  <a href="docs/evidence.md">公开实测记录</a>
</p>

# Arcbolt 电弧

**把一个编程任务交给多个 AI，各做一版。** Arcbolt 从同一次 Git 提交创建最多四份独立副本，按你指定的标准逐份验收。你可以并排看代码和测试结果，决定把哪一版写回项目。

请求用完了，或者漏修了一处？换个模型接手已有的改动和报错，省去来回复制对话的麻烦。

<details>
<summary><strong>在 GitHub 试一题 · 小林退了票，你会采用哪份代码？</strong></summary>

![小林持有 A12 的票。小米候补了两次，阿诺排在后面。](.github/ticket-zh.svg)

**规则**　第一位候补拿到票，每人只能排一次，没人候补才把座位放回票池。点开方案看结果。

<details>
<summary>A　释放座位，保留原候补名单</summary>

**没通过。** 小林退了票，A12 却空着。小米明明排第一，还是没拿到票。

</details>

<details>
<summary>B　给排在第一位的小米一张票，删除队首记录</summary>

**还差一步。** 小米已经拿到票，候补名单却是 `小米 → 阿诺`。下一次退票，她还能再领一张。

</details>

<details>
<summary>查看修复和验收结果</summary>

**先按入队顺序去重，再把票给队首。** 小米拿到 A12，只有阿诺继续候补。三条规则全部通过。

```diff
- const [next, ...rest] = queue
+ const [next, ...rest] = new Set(queue)
```

这是预设示例的结果。[查看实际函数和验收条件](web/tickets.mjs) · [下载演示，亲手采用再撤回](https://github.com/hebertzhu/arcbolt/releases/download/v2.0.0/Arcbolt-demo.zip)

</details>
</details>

[![本地工作台实拍。两份方案处理同一张退票，右侧显示每轮验收结果](site/assets/desk-zh.webp)](https://hebertzhu.github.io/arcbolt/zh/#workspace)

## 快速开始

**只想体验一下？** [下载离线演示](https://github.com/hebertzhu/arcbolt/releases/download/v2.0.0/Arcbolt-demo.zip)，完整解压后双击 `Arcbolt.html`。用预设代码试一次退票、候补和撤回，无需安装 Git 或配置密钥。

**Windows x64** · 装好 [Git](https://git-scm.com/downloads)，解压[便携版](https://github.com/hebertzhu/arcbolt/releases/latest/download/Arcbolt-windows-x64.zip)，双击 **Start.cmd**。已包含 Node.js，使用时保持终端打开。

**从源码启动** · 需要 Git 和 Node.js 22.19 以上版本，推荐使用 24。

```sh
git clone https://github.com/hebertzhu/arcbolt.git
cd arcbolt
npm ci --ignore-scripts
npm start
```

1. **先离线试用。** 点击「运行免密钥示例」。有人退了一张演唱会门票，排第一的小米却候补了两次。对比两份预设代码，看看谁拿到票，再试试采用和撤回。
2. **复验一个真实问题。** 打开「公开实战题」，点第一题的「复验」。工作台联网下载指定版本，在本机重新跑上游检查，无需模型账号。
3. **用自己的项目。** 添加可信的 Git 目录，设置准备命令和验收命令，选择执行代理。可直接使用已安装并登录的 Codex CLI，也可[接入其他模型](docs/guide.zh-CN.md#代理与模型)。

## 一个模型没修好，下一个能接着做吗？

[camelcase 的这次回归](https://github.com/sindresorhus/camelcase/commit/c02f56b1557506103280d96496b1ff8f96803f8c)会把 `用户Id` 变成 `用户id`。我们给 DeepSeek Flash 设置了五次请求上限。它用完额度后，**手动让 Codex 接手同一份副本**。

| 复验版本 | 通过项数 | 查看代码 |
| --- | ---: | --- |
| 原始版本 | 34 / 35 | [原始提交](https://github.com/sindresorhus/camelcase/tree/6b271bd43045a6c6f71e815bb7bf24f964767c46) |
| DeepSeek Flash 中断时 | 32 / 35 | [未完成补丁](records/camelcase/before-handoff.patch) |
| Codex 接手后 | 35 / 35 | [接力补丁](records/camelcase/after-handoff.patch) |
| Codex 独立从头做 | 35 / 35 | [独立补丁](records/camelcase/codex.patch) |

中途改动又引入了两个失败项。**验收能把这种退步暴露出来。** 可以[在线查看两次接力记录](https://hebertzhu.github.io/arcbolt/zh/#evidence)，或关掉工作台后运行 `node bin/arcbolt.mjs replay camelcase`，亲自复验这四份代码。

另外，Codex 在 Windows 上独立完成六道公开选题，所选检查共 **486 项通过，20 项跳过**。其中两道来自 SWE-bench Verified。样本有限，不能据此给模型排名或推算完整榜单分数。[方法、失败记录和限制](docs/evidence.md)

## 工作台里能做什么

| 想做的事 | 在 Arcbolt 里怎么做 |
| --- | --- |
| 同时维护多个项目 | 按项目保存设置，从公开 GitHub Issue 起草任务，选择项目已提交的技能。 |
| 同题比较 | 先让代理制定计划，或让最多四个配置独立试做，按文件并排看改动。 |
| 中途换人 | 运行中追加要求，设置失败后的备用代理，或从某一轮的历史补丁重新开始。 |
| 手动收尾 | 在 CodeMirror 里修改副本，重新验收，导出补丁，采用或撤回。 |
| 自选模型 | 支持 Codex、Claude Code、Pi CLI、ACP、DeepSeek 和 OpenAI 兼容接口，可筛选 Hugging Face 工具调用路由。 |

[中文指南与命令行](docs/guide.zh-CN.md) · [设计取舍与社区反馈](docs/design.md) · [版本发布](https://github.com/hebertzhu/arcbolt/releases) · [反馈问题](https://github.com/hebertzhu/arcbolt/issues)

**使用边界**　界面仅在本机提供服务。Git 副本分开保存改动，无法提供系统级沙盒。代理和验收命令能运行本机代码，外部模型可能收到你的需求和源码，也可能产生费用。只打开可信项目，采用前请审阅补丁。[数据与权限说明](docs/guide.zh-CN.md#数据与权限)

MIT · [第三方许可](licenses/) · [原 v1 技能](https://github.com/hebertzhu/arcbolt/tree/v1.0.0)
