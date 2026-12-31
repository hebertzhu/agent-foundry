# 06 · 复用候选与来源台账

[规划目录](README.md) · [调研](01-research.md)

**优先保留上游已经验证过的算法与适配器，避免搬入无关应用、账户系统或整套界面。** 下表是动工前核实过的候选。实际发行版以仓库中的文件头、依赖锁与许可证为准。

| 上游 | 检查的具体部分 | 计划使用与不能越过的边界 |
| --- | --- | --- |
| T3 Code [MIT](https://github.com/pingdotgg/t3code/blob/v0.1.18/LICENSE) | [搜索排序](https://github.com/pingdotgg/t3code/blob/v0.1.18/packages/shared/src/searchRanking.ts) · [旧编码](https://github.com/pingdotgg/t3code/blob/v0.1.18/packages/shared/src/legacyTextEncoding.ts) | 选无应用依赖的函数，服务文件与命令搜索、旧式表格文本。保留署名，不复制品牌 |
| Magpie [MIT](https://github.com/yetone/magpie/blob/v0.1.8106/LICENSE) | [快照日期](https://github.com/yetone/magpie/blob/v0.1.8106/internal/catalog/dated.go) · [价格预留](https://github.com/yetone/magpie/blob/v0.1.8106/internal/budget/hold_price.go) | 日期识别可从 Go 移植。搜索族名不能修改实际请求 ID，不能把族价格当成确切报价 |
| CC Switch [MIT](https://github.com/farion1231/cc-switch/blob/v4.0.66/LICENSE) | [供应商搜索别名](https://github.com/farion1231/cc-switch/blob/v4.0.66/src/config/presetSearchAliases.ts) · [Pi 模型目录](https://github.com/farion1231/cc-switch/blob/v4.0.66/src/config/piModelCatalog.ts) | 优先选中文别名，搜索不改变展示名。避免导入过时价格、推广链接或外部账户 |
| Orca [MIT](https://github.com/stablyai/orca/blob/v1.4.328/LICENSE) | [并发控制](https://github.com/stablyai/orca/blob/v1.4.328/src/shared/concurrency/map-with-concurrency.ts) | 复用有界并发及有序结果。Arcbolt 负责自己的状态、取消、重试和持久化 |
| Pi [MIT](https://github.com/earendil-works/pi/blob/v1.12.0/LICENSE) | [agent-core](https://github.com/earendil-works/pi/tree/v1.12.0/packages/agent) · [ai](https://github.com/earendil-works/pi/tree/v1.12.0/packages/ai) · [mcp](https://github.com/earendil-works/pi/tree/v1.12.0/packages/mcp) | 现有核心包与模型描述继续用。新协议先检验可打包性。外部服务条款仍独立适用 |
| Mira [产品文档](https://mira.pro/docs/concepts) | 成果旁讨论、交接、不同位置运行的界限 | 未确认对应产品有可复用授权的完整公开源码，独立实现通用交互 |
| [Hugging Face](https://huggingface.co/docs/inference-providers/index) | 公开模型目录，推理服务，任务材料 | 保留现有筛选。平台开放不代表每个模型和数据集都允许再分发 |
| [Agent Skills](https://agentskills.io/specification) · [ACP](https://github.com/agentclientprotocol/typescript-sdk) | 材料声明、已有代理协议 | 优先使用既有标准。项目中的声明不能自动授予工具权限 |

## 文件处理候选

[fflate](https://github.com/101arrowz/fflate) 处理压缩结构，[ExcelJS](https://github.com/exceljs/exceljs) 处理电子表格，[docx](https://github.com/dolanmiu/docx) 与 [PptxGenJS](https://github.com/gitbrent/PptxGenJS) 输出可编辑文件，[unpdf](https://github.com/unjs/unpdf) 或 [PDF.js](https://github.com/mozilla/pdf.js) 读取文字层。优先选可离线运行且能保留类型和出处的方案。构建时收录直接和被打入包中的间接依赖许可。受限设计素材的使用边界见[交互设计](03-design.md)。

## 采用流程

1. 锁定标签和文件路径，核对仓库许可证以及文件是否有单独声明。只取需要的纯函数，记录来源与修改，保留许可证全文。
2. 依赖优先通过带锁文件的包管理器引入。检查是否意外加载独立运行时、字体、遥测、安装脚本或网络请求。
3. 复核便携包和静态包中的来源与许可证。第三方的署名和条款不会因为本项目采用 MIT 而消失。
4. 发布记录区分直接复用、移植、调用用户安装的工具、通过 API 连接以及单纯的产品启发。
