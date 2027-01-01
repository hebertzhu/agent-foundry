# Five working apps · 五件能打开的作品

[中文作品集](https://hebertzhu.github.io/arcbolt/lab/?lang=zh) · [Live showcase](https://hebertzhu.github.io/arcbolt/lab/?lang=en) · [Build log](../docs/product/4/12-examples.md) · [两种 UE 玩法](ue/README.md) · [Excel 月度计划](retail/README.md)

Arcbolt ran coding agents against five separate module contracts. The maintainers selected passing candidates and integrated them with the interfaces, art, rendering, device input, storage and browser checks. The [record](../records/4/examples.json) distinguishes first attempts, retries, handoffs and a manual diagnosis. Each finished app works without an Arcbolt server or model key.

| Try it · 在线入口 | What to do · 动手试 | Selected module · 交付模块 |
|---|---|---|
| [Ember Sea](https://hebertzhu.github.io/arcbolt/lab/ember/?lang=en) · [烬海](https://hebertzhu.github.io/arcbolt/lab/ember/?lang=zh) | Steer, dash through the warning lines, equip upgrades and survive five waves. 拖动或按方向键掌舵，冲刺穿过弹幕，迎战首领 | [Combat and upgrades](ember/model.mjs) |
| [VELA 01](https://hebertzhu.github.io/arcbolt/lab/radio/?lang=en) · [拆开收音机](https://hebertzhu.github.io/arcbolt/lab/radio/?lang=zh) | Rotate, tune and separate the parts. 换外壳、拧旋钮、点标注看内部结构 | [Camera and parts](radio/model.mjs) · [Blender source](art/objects.py) |
| [Island Post](https://hebertzhu.github.io/arcbolt/lab/isles/?lang=en) · [岛屿来信](https://hebertzhu.github.io/arcbolt/lab/isles/?lang=zh) | Save a draft, add an image description, reply and refresh. 切换图文和短帖，刷新后继续上次的草稿 | [Social state](isles/model.mjs) |
| [Shoreline](https://hebertzhu.github.io/arcbolt/lab/supply/?lang=en) · [岸线装备](https://hebertzhu.github.io/arcbolt/lab/supply/?lang=zh) | Compare variants, check shipping and cancel a test order. 比较型号，核对运费，取消测试订单后查看库存 | [Stock and pricing](supply/model.mjs) |
| [Imprint](https://hebertzhu.github.io/arcbolt/lab/stamp/?lang=en) · [印记](https://hebertzhu.github.io/arcbolt/lab/stamp/?lang=zh) | Register a test file digest and check another file against the receipt. 换一份文件再核对，观察回执是否匹配 | [Solidity contract](stamp/ProofBook.sol) |

## Run locally · 本机运行

From the repository root, with Node.js 22.19 or newer. 在仓库根目录运行，然后打开终端显示的回环地址。结束时按 Ctrl+C。

```sh
npm ci --prefix examples --ignore-scripts
npm --prefix examples start
```

The [portable build](https://github.com/hebertzhu/arcbolt/releases/tag/v5.0.0) needs only Node. Extract it and run `node serve.mjs`. To build your own copy, run `npm --prefix examples run pack:portable` and choose an unused output directory with `-- path/to/new-folder`. For a static site, `npm --prefix examples run build` writes `examples/dist`. Serve it over HTTP. The browser handles module loading and WebGL.

公开版在浏览器里保存帖子和购物状态。本机版用 SQLite 在同机的浏览器之间共享演示数据，默认为 `~/.arcbolt-examples/lab.sqlite`。启动前可用 `ARCBOLT_EXAMPLES_HOME` 指定目录，用 `ARCBOLT_EXAMPLES_PORT` 指定端口。身份仅供练习。不要填写个人资料、支付信息或使用有真实资产的账户。没有发货、收款或公共用户服务。

## Anvil · 可选的以太坊开发链

Imprint uses a fresh in-tab EthereumJS VM and a local clock by default. The local server also allows testing the contract with Anvil. Use a separate development wallet profile with disposable accounts. The app checks the chain, client and deployed bytecode and requests confirmation for each zero-value write. A record is a digest on a test chain. It conveys no ownership rights.

1. 默认浏览器模式无需钱包，在允许标签页存储时，刷新会重放本页记录。关闭页面前可先导出测试回执。需要复验本机链时，在独立终端启动 `anvil --host 127.0.0.1 --chain-id 31337`。只用临时开发账户，切勿把开发密钥用于公链。
2. 在已安装示例依赖的仓库根目录运行 `npm --prefix examples run deploy:anvil`。默认端口 8545，可在命令末尾加 `-- 你的端口号`。记录输出的合约地址。
3. 在 `127.0.0.1` 本机作品集打开「印记」。仅在测试钱包中手动连接同一本机链，选择开发账户，填入合约地址。选择测试文件，核对并确认登记。切换账户或网络后需要重新连接。
4. 换文件、重复提交或拒绝授权，检查界面反馈。停止节点后，未另行保存的链状态会丢失。实测范围见[交付说明](../docs/product/4/12-examples.md)。
