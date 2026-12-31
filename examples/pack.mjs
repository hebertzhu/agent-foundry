// Run after npm --prefix examples run build. The archive uses Node's built-in
// SQLite and serves only the compiled examples, never the source tree.
import { mkdir, copyFile, cp, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = fileURLToPath(new URL('.', import.meta.url))
const out = resolve(process.argv[2] || join(here, '../dist/Arcbolt-examples'))
await mkdir(out)
await cp(join(here, 'dist'), join(out, 'dist'), { recursive: true })
for (const folder of ['isles', 'supply']) await mkdir(join(out, folder))
for (const file of [
  'serve.mjs',
  'backend.mjs',
  'isles/model.mjs',
  'isles/state.mjs',
  'supply/model.mjs',
  'supply/state.mjs',
  'supply/goods.mjs',
]) {
  await copyFile(join(here, file), join(out, file))
}
await copyFile(join(here, '../LICENSE'), join(out, 'LICENSE'))
const help = `Arcbolt · 5 件独立作品

先完整解压。需要 Node.js 22.19 以上的版本，建议 24 LTS。在这个目录运行
node serve.mjs

打开终端显示的本机地址。无需安装依赖。用 Ctrl+C 停止。
本机的浏览器可以用不同的测试身份看同一个社区或同一批库存。
数据库默认保存在用户目录下 .arcbolt-examples/lab.sqlite。
可用 ARCBOLT_EXAMPLES_HOME 指定另一个目录。只用示例文件，不要输入隐私资料、支付信息或真实钱包。
「印记」默认就在浏览器运行，时间来自本机。首次获取的记录只在本标签页适用。
使用可选的 Anvil 适配器前请先读源码中的开发说明。

Extract all files and use Node.js 22.19 or newer. Run node serve.mjs from this folder.
Open the loopback URL printed in the terminal. Stop with Ctrl+C. No npm install.
Browsers on this machine can share demo posts and stock. The SQLite database lives in
~/.arcbolt-examples/lab.sqlite unless you set ARCBOLT_EXAMPLES_HOME.
Use only test data and ephemeral development accounts. No real payments or personal wallets.
Imprint uses a tab-scoped Ethereum test VM and a local clock by default.

Code and instructions / 可编辑源文件与操作说明
https://github.com/hebertzhu/arcbolt/tree/main/examples

Licenses and dependency sources / 依赖许可与源码地址
dist/LICENSES.txt
`
await writeFile(join(out, 'START-HERE.txt'), '\uFEFF' + help.replace(/\r?\n/g, '\r\n'))
console.log('Built Arcbolt examples in', out)
