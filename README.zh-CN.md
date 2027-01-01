<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/zh/"><img src=".github/cover-zh.jpg" width="100%" alt="Arcbolt 4 · AI 做完了。做对了吗？"></a>
</p>
<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/zh/#try"><strong>在线试一次</strong></a>　·　
  <a href="https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-windows-x64.zip"><strong>下载 Windows 版</strong></a>　·　
  <a href="https://hebertzhu.github.io/arcbolt/zh/watch/code/"><strong>看 32 秒游戏实录</strong></a>　·　
  <a href="docs/guide.zh-CN.md">指南</a>　·　
  <a href="README.md">English</a>
</p>

# Arcbolt

**让 AI 做事，让结果经得起检查。** 在一个本机工作台里切换模型、核对原文、复算金额、验收代码。卡住时能从失败的那一步继续，原文件和未采用的方案各自保留。

[网页版](https://hebertzhu.github.io/arcbolt/app/?lang=zh)不用注册或填密钥。接入模型、调用工具和操作 Git 项目请用[本机版](#快速开始)。

## 飞行游戏过了 24 项测试，还差哪两项？

玩家按下加速，正好在同一帧捡到道具。两件事该先处理哪个？DeepSeek Flash 交来的飞行逻辑第一次漏了两个边界情况。Arcbolt 把失败信息送回原副本，第二轮 **26 项全过**。守塔玩法第一轮通过 28 项。

[![三条执行路线和两轮检查。点击查看游戏实录](site/assets/desk-zh.webp)](https://hebertzhu.github.io/arcbolt/zh/watch/code/)

[![Driftglass 实机画面。穿越日落下的 48 道光环](examples/ue/sunrail.webp)](https://hebertzhu.github.io/arcbolt/zh/watch/code/)

模型负责两个玩法模块。维护者负责场景、集成、验收和打包。[UE 5.9 源码](examples/ue/) · [实机记录](docs/product/4/16-driftglass.md) · [直接玩五件浏览器作品](https://hebertzhu.github.io/arcbolt/lab/?lang=zh)

## 同一个模型，加上工具能差多少？

**先自己试。** 在[报价演示](https://hebertzhu.github.io/arcbolt/zh/#try)里把单价从 45 调到 48。预算增量会从 1,420 元变成 1,768 元。点开门店明细，查是哪几家变了，再导出 Excel。

[![两张门店名单和一封供应商邮件。查看 95 套变成 116 套的原因](site/assets/budget-zh.webp)](https://hebertzhu.github.io/arcbolt/zh/#try)

**再试你的模型。** 本机版进入「模型与工具 → 用我的模型试跑」。同一笔公开订单，先看模型自己算的交付，再看它拿到本机计算和格式要求后的交付。七个数、格式、引用、调用次数和耗时都能核对。[看历史实测](https://hebertzhu.github.io/arcbolt/zh/#runs) · [试跑说明](docs/product/4/24-try.md)

**[DeepSeek 能追上吗？](https://hebertzhu.github.io/arcbolt/zh/#compare)** 切换四组真实任务，看同题得失、调用和耗时，也可保存带二维码的对照图。61 张表上高推理 Flash 的两份算式比本机 Codex 同流程多对 1 题。换成 [96 张表](docs/product/4/22-independent.md)，Flash 独立试算答对 84 题，合并复核后只对 82 题。

| 实测任务 | 观察到的结果 |
|---|---|
| [24 笔新订单](docs/product/4/15-results.md) | Flash 关推理时，辅助后 24 笔都能直接入表。高推理直答和本机模板也全部合格。固定规则交给模板即可。 |
| [61 张财报表格](docs/product/4/23-two-formulas.md) | 高推理 Flash 直问答对 46 题，两份算式独立复算后答对 52 题。仍有 6 题双方一致却失分。 |
| [160 道原文问答](docs/product/4/19-cross-read.md) | 高推理 Flash 从 119 提升到 129。同样独立读两遍，第三方网关请求的 Astra 答对 140 题。 |
| [5 个代码仓库](docs/product/4/20-repairs.md) | 高推理 Flash、本机 Codex、网关 Astra 各完成 5 个修复，每条路线 428 项通过、20 项跳过。 |
| [7 道 Sphinx 新题](https://hebertzhu.github.io/arcbolt/zh/#repairs) | Flash 普通关推理通过 2 题，先复现再按需升档通过 6 题，始终高推理也通过 6 题。唯一一次升档没有救回失分。本机 Codex 和网关 Astra 各通过 7 题。[方法与限制](docs/product/4/26-sphinx.md) |
| [11 道 xarray 新题](https://hebertzhu.github.io/arcbolt/zh/?issue=300#repairs) | Flash 关推理直接修好 9 道，先复现后通过 10 道，其中 2 份补丁留下了临时文件。本机 Codex 和第三方网关各通过 11 道。[四种 Flash 都没修好的问题](https://hebertzhu.github.io/arcbolt/zh/?issue=317#repairs) · [逐题记录](docs/product/4/27-xarray.md) |

调用预算不同。网关的底层型号无法独立确认。结果仅限这些题目。[数据与独立复算](records/4/) · [实测范围与失败记录](docs/evidence.md)

## 放进自己的工作流

- **开发**　最多四个代理从同一提交分别开工。可[先复现，失败后再开高推理](docs/product/4/25-reproduce.md)，或[接手其他工具的工作树](docs/product/4/11-peer-results.md)。可勾选「只改已有文件」。验收覆盖整个目标时，还可让单一网关[提前验收](docs/product/4/28-early-check.md)。看差异、写批注、换人接力。通过验收再决定是否采用，也能撤回。
- **办公与研究**　跨表对账、筛选、补列、提取原文字段。让模型列式，本机取数计算。保留异议和版本，导出可编辑的 Excel、Word 或 PowerPoint。[真实文件](docs/product/4/13-deliverables.md)
- **连接**　沿用 Codex、Claude Code、Pi、ACP 或自己的兼容 API。支持 DeepSeek、Hugging Face 路由、Magpie 和 CC Switch 网关，以及手动确认的 MCP 工具调用。[连接指南](docs/guide.zh-CN.md#模型与工具)

## 快速开始

| 版本 | 打开方式 |
|---|---|
| [在线](https://hebertzhu.github.io/arcbolt/app/?lang=zh) · [离线包](https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-demo.zip) | 直接用浏览器，或解压打开 `Arcbolt.html`。换设备前导出交接文件。 |
| [Windows x64](https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-windows-x64.zip) | 完整解压，双击 `Start.cmd`。已包含 Node.js，使用时保持终端打开。 |
| [通用包](https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-portable.zip) | 准备 Node.js 24，解压后运行 `node bin/arcbolt.mjs`。无需 npm 安装。 |

从源码启动需要 Git 和 Node.js 22.19 以上版本，推荐 24。

```sh
git clone https://github.com/hebertzhu/arcbolt.git
cd arcbolt
npm ci --ignore-scripts
npm start
```

主要在 Windows x64 和 Chrome 实测。模型可能计费。运行前核对接收方与材料。独立 Git 副本不隔离本机进程，请只运行可信项目和命令。[数据与权限](docs/guide.zh-CN.md#数据与权限)

[下载与校验值](https://github.com/hebertzhu/arcbolt/releases/tag/v4.0.0) · [海报、短片与源文件](https://hebertzhu.github.io/arcbolt/zh/press/) · [设计与取舍](docs/product/4/) · [反馈问题](https://github.com/hebertzhu/arcbolt/issues) · [MIT](LICENSE) · [第三方声明](licenses/)
