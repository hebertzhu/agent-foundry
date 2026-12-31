# 五个可以亲手操作的项目

[打开作品集](https://hebertzhu.github.io/arcbolt/lab/?lang=zh) · [本机运行和源码](../../../examples/README.md) · [模型请求、检查结果与文件摘要](../../../records/4/examples.json) · [另有两款 UE 游戏](16-driftglass.md)

**哪些部分由模型完成？** 每个项目先确定接口和可验证的规则。模型通过 Arcbolt 在隔离副本里编写一个核心模块。项目维护方负责完整需求、独立验收、选择实现、界面、渲染、输入、数据库、资产和最终整合。不要把其中一段逻辑的成绩当作整站一键生成的成绩。

## 可以这样试

| 作品 | 亲手改变一个结果 | 交付模块和通过数 |
|---|---|---|
| [烬海](https://hebertzhu.github.io/arcbolt/lab/ember/?lang=zh) | 拖动船避开预警，冲刺穿过弹幕，每轮选择升级，在第五波迎战首领 | [碰撞、升级与战斗规则](../../../examples/ember/model.mjs) · Sol 26 |
| [VELA 01](https://hebertzhu.github.io/arcbolt/lab/radio/?lang=zh) | 转动调频旋钮，沿标注打开收音机，再换一种外壳颜色 | [相机、部件与状态](../../../examples/radio/model.mjs) · Sol 22 |
| [岛屿来信](https://hebertzhu.github.io/arcbolt/lab/isles/?lang=zh) | 写一条短帖，附图和图片描述，回复另一条内容，刷新看是否保留 | [发布、回复与互动](../../../examples/isles/model.mjs) · Sol 21 |
| [岸线装备](https://hebertzhu.github.io/arcbolt/lab/supply/?lang=zh) | 同一件商品选两种规格，检查运费和合计，提交测试订单，再取消看库存 | [库存、购物袋与结算](../../../examples/supply/model.mjs) · Flash 23 |
| [印记](https://hebertzhu.github.io/arcbolt/lab/stamp/?lang=zh) | 选一个测试文件，登记摘要，换一份文件核对，再选回原件 | [以太坊合约](../../../examples/stamp/ProofBook.sol) · Sol 16 |

### 前期试做与统一比较分开报告

先对每个模块试做、整合。下表是另外运行的一组并列测试，使用同样的任务、相同接口和独立检查，每个模型有两轮机会。所有任务要求都在 [tasks 数组](../../../records/4/examples.json)。Flash 是官方 DeepSeek Flash，Sol 是兼容网关自报的 gpt-6.2-sol。

| 模块 | Flash | Sol | 后续另行处理 |
|---|---|---|---|
| 社区 | 两轮失败 | 首轮通过 | Flash 副本交给 Sol 后通过 |
| 收音机 | 首轮通过 | 首轮通过 | 无 |
| 购物袋 | 第二轮通过 | 两轮失败 | Sol 副本交给 Flash 仍失败。人工指出跨 JS 执行环境的对象原型差异后，Flash 再次修订通过 |
| 印记 | 两轮失败 | 首轮通过 | Flash 副本交给 Sol 后通过 |
| 烬海 | 首轮通过 | 首轮通过 | 无 |

十份候选首轮 6 份通过，两轮内 7 份通过。允许换模型后 9 份通过，最后 1 份需要人工诊断。五个**交付模块**选自前期单项通过的候选，经过整合和格式整理，再次验收 108 项通过。记录中 `selected` 分别保留选定候选与交付文件的 SHA-256。`matrix`、`relay` 和 `manualDiagnosis` 不能互换相加为模型独立通过数。检查的数量和难度不同，不按断言数评选模型。

### 为什么光看单元检查不够

- 烬海的早期版本已通过规则检查，仍偶尔会原地不动就获胜。调整后 3 个画幅的 240 局静止模拟均未通关。真实 Chrome 用脚本控制，60 Hz 模式的一局约 68 秒、45 次击杀。另验了触控模拟、失败、重开和暂停。没有经过真人长期平衡测试。
- 收音机有 412 个 Blender 对象、17 种材质与 7 组部件。检查导出的几何体、部件顺序、真实浏览器 WebGL 和静态替代图。可编辑资产见[制作脚本](../../../examples/art/objects.py)和[发行附件](https://github.com/hebertzhu/arcbolt/releases/tag/v4.0.0)。
- 社区和商店分别检查发布、刷新、重复提交、库存变化和本机多浏览器共用数据。公开演示仅保留在当前浏览器。本机版使用 SQLite，只有演示身份，没有公开用户系统、支付或发货。
- 印记默认在浏览器内的 EthereumJS VM 运行。另用本机 Anvil 开发链执行部署、登记、回执和重复提交检查。钱包交互使用测试账户与模拟接口。无主网交易、真实资产或权属认证。
