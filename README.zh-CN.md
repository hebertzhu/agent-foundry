<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/zh/"><img src=".github/cover-zh.jpg" width="100%" alt="Arcbolt 电弧 · 在本机做报告、核对数据、验收代码"></a>
</p>
<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>
<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/app/?lang=zh"><strong>打开网页版</strong></a> &nbsp;·&nbsp;
  <a href="https://hebertzhu.github.io/arcbolt/zh/#try"><strong>试做周报</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-windows-x64.zip"><strong>下载 Windows 版</strong></a> &nbsp;·&nbsp;
  <a href="https://hebertzhu.github.io/arcbolt/zh/watch/">看 28 秒短片</a> &nbsp;·&nbsp;
  <a href="docs/guide.zh-CN.md">使用指南</a>
</p>

# Arcbolt 电弧

**一个可以自己核对结果的 AI 工作台。** 把表格、纪要和文档做成能继续修改的报告，点图查看原始行。需要改代码时，让几个代理分别动手，用同一组测试选出可用的改动。

网页版打开就能用，处理文件无需账号或密钥。本机版增加了模型协作、工具调用和 Git 项目。

## 补上一笔漏报的销售额，第一名会变吗？

[打开门店周报](https://hebertzhu.github.io/arcbolt/zh/#try)。华东以 44,800 元暂居第一，华北的车站店还没交数字。

1. 填 **18,000**，两个区域打平。改成 **19,800**，华北以 **46,600** 元反超。
2. 点华北，看是哪四家店贡献了销售额。打开这份周报，原来的空白和补报记录都在。
3. 点「导出」。拿走可编辑的 Excel、Word 或 PowerPoint，下周换一份表还能复用做法。

[![门店周报实机界面，左侧选择成果，中间按区域汇总，右侧可核对原始记录](site/assets/report-zh.webp)](https://hebertzhu.github.io/arcbolt/app/?lang=zh&example=revenue)

| 还可以直接试 | 你能拿到什么 |
| --- | --- |
| [整理一场会议](https://hebertzhu.github.io/arcbolt/app/?lang=zh&example=launch) | 对照原话确认待办、负责人和日期 |
| [分析 344 条企鹅观测](https://hebertzhu.github.io/arcbolt/app/?lang=zh&example=nature) | 找到两个缺失值，按物种计算有效体重均值 |
| [对照两份访谈](https://hebertzhu.github.io/arcbolt/app/?lang=zh&example=interview) | 从不同材料选取依据，整理成一份决策简报 |
| [审阅退票代码](https://hebertzhu.github.io/arcbolt/zh/#tickets) | 看懂重复候补为什么会让同一人再拿一张票，试着采用和撤回修复 |

企鹅来自 [Palmer Station 公开观测](docs/product/datasets.md)。其余为虚构练习，退票示例用预设代码。[带自己的文件试用 →](https://hebertzhu.github.io/arcbolt/app/?lang=zh)

## 本机版能多做什么

**让模型分工，自己决定采用什么。** 选一个模型拟方案，另一个找遗漏，也可以让多位代理分头分析。执行前看清会发到哪里，整合前可暂停审阅。下图的财务分析只把需求、列名和类型发给模型，金额由本机计算。

[![微软公开财务表的双模型实测，查看每一步的输入范围与结果](site/assets/agent-review-zh.webp)](docs/evidence.md#finance)

**让代理改代码，保留最后决定权。** 最多四个方案从同一提交开始，各用一个独立 Git 副本。查看差异、搜文件、逐行批注。中途失败可带着文件和失败摘要换模型继续。手动编辑后要重新验收，采用后可有条件撤回。

[![本机代码项目，比较退票示例中两份改动的验收结果](site/assets/desk-zh.webp)](https://hebertzhu.github.io/arcbolt/zh/watch/code/)

- **接入已有工具**　Codex、Claude Code、Pi、ACP，或通过 Magpie、CC Switch 连接现有网关。支持 Chat Completions、Responses、Messages 和手动确认的 MCP 工具。[接入说明](docs/guide.zh-CN.md#模型与工具)
- **从需求走到验收**　把报告里的要求转为代码任务草稿，完成后把验收摘要带回报告。模型草稿与成品分开保存。

## 快速开始

| 版本 | 打开方式 |
| --- | --- |
| [浏览器](https://hebertzhu.github.io/arcbolt/app/?lang=zh) · [离线包](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-demo.zip) | 直接打开，或完整解压后打开 `Arcbolt.html`。换设备前导出交接文件 |
| [Windows x64](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-windows-x64.zip) | 完整解压后双击 `Start.cmd`，保持终端开启。已含 Node.js |
| [通用包](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-portable.zip) | 自备 Node.js 24，在解压目录运行 `node bin/arcbolt.mjs`，无需 npm 安装 |

日常做报告无需 Git。使用代码项目时安装 [Git](https://git-scm.com/downloads)。从源码启动需要 Git 和 Node.js 22.19 以上，推荐 24。

```sh
git clone https://github.com/hebertzhu/arcbolt.git
cd arcbolt
npm ci --ignore-scripts
npm start
```

## 别只看截图

| 公开任务 | 实际结果 |
| --- | --- |
| [GDPval 工时分析](docs/evidence.md#hours) | 从 15,918 行汇总 44,258.685 小时，导出五页演示文稿，含四张可编辑饼图 |
| [微软财务样表](docs/evidence.md#finance) | 排除 93 行停售产品后，加拿大利润排第二，德国第三 |
| [多表工作簿](docs/evidence.md#worksheets) | 从三张表中找到地震记录，按震级统计 1,000 条观测，4.5 级出现最多，共 107 次 |
| [生态与问卷](docs/evidence.md#penguins) | 核对企鹅有效体重、野外调查空白组和咖啡投票分母 |
| [8 道开源代码题](docs/evidence.md#code) | 原版共 15 项失败。每题取一份独立 Codex 修复，共 530 项通过，20 项跳过 |

[下载交付样例与复核材料](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-evidence.zip) · [复算表格](docs/product/datasets.md) · [本机复验补丁](docs/guide.zh-CN.md#复验开源问题) · [失败与恢复](docs/evidence.md#live-model-handoff)

实测环境为 Windows x64 和 Chrome。这里选取了部分公开任务，未进行官方基准评分或同条件竞品排名。浏览器端读取文字 PDF，扫描件需先识别。远程模型可能收到选中的内容并产生费用，外部代理和命令能使用本机权限。请只运行可信项目，分享前查看[数据与权限](docs/guide.zh-CN.md#数据与权限)。

[设计与取舍](docs/product/07-delivery.md) · [版本与校验和](https://github.com/hebertzhu/arcbolt/releases) · [推广素材](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-press-kit.zip) · [反馈](https://github.com/hebertzhu/arcbolt/issues) · [MIT](LICENSE) · [第三方许可](licenses/)
