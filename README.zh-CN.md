<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/zh/"><img src=".github/cover-zh.jpg" width="100%" alt="Arcbolt 5 · 报表能复算，代码能验收"></a>
</p>
<p align="center">
  <a href="https://hebertzhu.github.io/arcbolt/zh/#channels"><strong>动手改一笔订单</strong></a>　·　
  <a href="https://hebertzhu.github.io/arcbolt/zh/watch/refund/">看 28 秒操作</a>　·　
  <a href="https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-windows-x64.zip"><strong>下载 Windows 版</strong></a>　·　
  <a href="docs/guide.zh-CN.md">指南</a>　·　
  <a href="README.md">English</a>
</p>

# Arcbolt 电弧

**一份周报，下周换张表就能再做。** Arcbolt 是一款开源、本地优先的 AI 工作台。点数字看原表，点引文找出处，点一条失败记录看代码改了什么。保存第一版，换材料或追加要求，确认变化后再交付。

[网页版](https://hebertzhu.github.io/arcbolt/app/?lang=zh)免注册，处理文件不需要密钥。接入自己的模型和 Git 项目请用[本机版](#快速开始)。

## 五笔订单，为什么实收少了 900 元？

[打开这张表](https://hebertzhu.github.io/arcbolt/zh/#channels)，扣掉第 002 笔退款。合计从 1,640 元变成 **740 元**，线上 400 元，门店 340 元。把第一笔从 220 改成 280，两个渠道就打平了。下载 Excel，核对你刚改过的数字。

[![打开可编辑周报，查看两条渠道的实收、订单数和占比](site/assets/reports-zh.webp)](https://hebertzhu.github.io/arcbolt/app/?lang=zh&example=channels)

下周，表头换了位置，“退款”改叫“已退款”。打开旧报告，换入新表，核对列名和没有匹配的条件。旧稿还在。交给客户时，可以只附上筛掉的订单号，复核用的原表和笔记自己留着。[试用两周的材料](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-tryout.zip) · [交付与复核](docs/product/5/18-delivery.md)

## 选一件手头的工作

| 你想做什么 | 试一试 |
| --- | --- |
| [例会后催进度](https://hebertzhu.github.io/arcbolt/zh/#minutes) | 把已经更新的预算勾掉，提醒里只留下未完成和待认领的事项。下载草稿，自己决定何时发。 |
| [核对两份访谈](https://hebertzhu.github.io/arcbolt/zh/#voices) | 对照双方原话，选用引文，写下判断。换掉一份访谈后，重新核对哪些话还有依据。 |
| [研究 344 条企鹅观测](https://hebertzhu.github.io/arcbolt/app/?lang=zh&example=nature) | 按物种比较体重中位数与样本标准差，查看哪两条缺少体重。 |
| [复算采购预算](https://hebertzhu.github.io/arcbolt/zh/#try) | 拆开看数量和单价的影响。把报价从 45 改成 48，增量从 1,420 元变为 1,768 元。 |
| [修复重复候补](https://hebertzhu.github.io/arcbolt/zh/#code) | 比较两份可下载的程序，找出哪一份能通过全部检查。网页演示使用预写代码。 |

**交付给不同的人。** 一次打包可编辑的 Word、Excel、PowerPoint 和 Markdown。跟进稿可另存为文本。内部复核版可以带上依据和修正。要继续编辑，保存 `.arcbolt.json` 交接文件，其中包含已导入的材料。

## 代码通过了测试，再加一个条件呢？

分页功能修好了，却为取 20 项复制了整个百万项列表。给两个候选加上同一条内存检查，DeepSeek Flash 的初稿没通过。把报错和新要求交回原副本，复验峰值从 **8,000,280 降到 416 字节**。同题本机 Codex 最初就是 224 字节。[检查命令、范围与限制](docs/product/5/21-coding-results.md)

[![并排查看 Git 副本的验收结果、内存峰值和改动](site/assets/projects-zh.webp)](docs/product/5/21-coding-results.md)

- **代码项目**　连接 Codex、Claude Code、Pi、ACP 或兼容 API。先复现，再在独立 Git 副本里修改。保护测试文件，审阅差异，决定采用、接手或撤回。[操作指南](docs/guide.zh-CN.md#进入代码项目)
- **模型与工具**　支持 DeepSeek、Hugging Face 路由、Magpie 与 CC Switch 网关和手动确认的 MCP 调用。一个工作台的内置 API 默认逐条发送，可设回复后等待 15 秒，也能暂停。外部 CLI 和 MCP 自行控制流量。[请求上限](docs/guide.zh-CN.md#控制模型请求)
- **想看实际作品**　[玩五个浏览器项目](https://hebertzhu.github.io/arcbolt/lab/?lang=zh) · [看 UE 5.9 游戏实录](https://hebertzhu.github.io/arcbolt/zh/watch/code/) · [打开源码](examples/)。游戏的两个玩法模块由模型编写，场景、集成和验收由维护者完成。

## 工作台帮了多少忙？

| 实际任务 | 结果与代价 |
| --- | --- |
| [96 道查表题](docs/product/5/17-table-results.md) | Flash 直答 58 题正确，校验后 65 题正确。多做对 21 题，丢掉原本正确的 14 题，多用 19 次请求。 |
| [92 张收据](docs/product/5/16-cord-results.md) | 共同响应的 456 个字段里，Flash 从 414 到 427，第三方服务从 430 到 432。 |
| [831 道英文论文题](docs/product/5/13-retrieval.md) | 前三段找到标注证据的题数从 4.0 的 99 提到 423。启用可选本机排序后为 455。只测定位，未测答案。 |

四路都收到回复的 70 道查表题里，Flash 辅助后答对 47 题，第三方直答为 60。网关实际型号未经独立确认，调用预算也不同。现有结果支持按任务选择工具，无法据此给模型或平台排名。

[逐题记录与局限](docs/evidence.md) · [工具实测](docs/product/4/11-peer-results.md) · [需求、设计与架构](docs/product/5/) · [用自己的材料做两轮](docs/product/5/26-tryout.md)

## 快速开始

| 版本 | 打开方式 |
| --- | --- |
| [在线](https://hebertzhu.github.io/arcbolt/app/?lang=zh) · [离线包](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-demo.zip) | 浏览器直接使用，或解压打开 `Arcbolt.html`。换设备前导出交接文件。 |
| [Windows x64](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-windows-x64.zip) | 完整解压，双击 `Start.cmd`。已包含 Node.js，使用时保持终端打开。 |
| [通用包](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-portable.zip) | 准备 Node.js 24，解压后运行 `node bin/arcbolt.mjs`。无需 npm 安装。 |

从源码启动需要 Git 和 Node.js 22.19 或更高版本，推荐 24。

```sh
git clone https://github.com/hebertzhu/arcbolt.git
cd arcbolt
npm ci --ignore-scripts
npm start
```

主要在 Windows x64 和 Chrome 实测。模型可能计费，发送前请核对接收方和材料。独立 Git 副本不隔离本机进程，请只运行可信项目和命令。[数据与权限](docs/guide.zh-CN.md#数据与权限)

[下载与校验值](https://github.com/hebertzhu/arcbolt/releases/tag/v5.0.0) · [海报、短片与可编辑源文件](https://hebertzhu.github.io/arcbolt/zh/press/) · [反馈](https://github.com/hebertzhu/arcbolt/issues) · [MIT](LICENSE) · [第三方声明](licenses/)
