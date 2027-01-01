import { tasks } from '../src/practice.mjs'
import { buildStudio, notices } from './studio.mjs'
// node scripts/pack.mjs [new directory] [optional official node.exe and its LICENSE]
import { build } from 'esbuild'
import { mkdir, copyFile, cp, readdir, readFile, writeFile, chmod } from 'node:fs/promises'
import { resolve, join, dirname, relative, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const root = fileURLToPath(new URL('..', import.meta.url))
const out = resolve(process.argv[2] || join(root, 'dist', 'Arcbolt'))
const [exe, notice] = process.argv.slice(3)
if (!!exe !== !!notice) throw Error('Provide both the official Windows Node executable and its license')
for (const dir of [
  'bin',
  'src',
  'web',
  'studio',
  'site',
  'scripts',
  'records',
  'licenses',
  'docs',
  '.github',
]) {
  const name = relative(join(root, dir), out)
  if (!isAbsolute(name) && !name.startsWith('..')) throw Error('Choose an output outside the source folders')
}
await mkdir(dirname(out), { recursive: true })
await mkdir(out)
const read = (path) => readFile(join(root, path), 'utf8')
const copy = (path) => copyFile(join(root, path), join(out, path))
const manifest = JSON.parse(await read('package.json'))
for (const dir of ['bin', 'web', 'licenses']) await cp(join(root, dir), join(out, dir), { recursive: true })
// Include replay inputs and upstream notices, not the development measurements.
for (const task of tasks) {
  const dir = join('records', task.id)
  await mkdir(join(out, dir), { recursive: true })
  for (const file of await readdir(join(root, dir))) {
    if (file === 'result.json' || file.endsWith('.patch') || file.endsWith('.txt'))
      await copy(join(dir, file))
  }
}
await mkdir(join(out, 'src'))
for (const file of await readdir(join(root, 'src')))
  if (file.endsWith('.mjs') && !['editor.mjs', 'runtime.mjs', 'rank-worker.mjs'].includes(file))
    await copy(join('src', file))
await copy('LICENSE')
await writeFile(join(out, 'Start.cmd'), (await read('Start.cmd')).replace(/\r?\n/g, '\r\n'))
await chmod(join(out, 'bin', 'arcbolt.mjs'), 0o755)
await writeFile(
  join(out, 'package.json'),
  JSON.stringify(
    {
      name: manifest.name,
      version: manifest.version,
      private: true,
      type: 'module',
      license: manifest.license,
      bin: manifest.bin,
      engines: manifest.engines,
      scripts: { start: manifest.scripts.start, doctor: manifest.scripts.doctor },
    },
    null,
    2,
  ) + '\n',
)
const packages = await buildStudio(join(out, 'web'), true)
for (const asset of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'])
  await copyFile(join(root, 'node_modules/onnxruntime-web/dist', asset), join(out, 'src', asset))
for (const entry of ['src/runtime.mjs', 'src/rank-worker.mjs', 'src/editor.mjs']) {
  const isNode = entry !== 'src/editor.mjs'
  const platform = isNode ? 'node' : 'browser'
  const result = await build({
    absWorkingDir: root,
    entryPoints: [entry],
    outfile: join(out, isNode ? entry : 'web/editor.mjs'),
    format: 'esm',
    platform,
    bundle: true,
    metafile: true,
    minify: true,
    legalComments: 'inline',
    target: isNode ? 'node22' : 'es2022',
    ...(isNode
      ? {
          banner: {
            js: "import {createRequire as makeRequire} from 'node:module'; const require=makeRequire(import.meta.url);",
          },
        }
      : {}),
  })
  for (const output of Object.values(result.metafile.outputs))
    for (const name of Object.keys(output.inputs)) {
      const match = name.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)
      if (match) packages.add(match[0])
    }
}
await writeFile(join(out, 'licenses', 'Bundled.txt'), await notices(packages))
if (exe) {
  await mkdir(join(out, 'runtime'))
  await copyFile(exe, join(out, 'runtime', 'node.exe'))
  await copyFile(notice, join(out, 'runtime', 'LICENSE.txt'))
  console.log(
    'Included Node.js SHA-256',
    createHash('sha256')
      .update(await readFile(exe))
      .digest('hex'),
  )
}
const how = exe
  ? 'On Windows x64, extract the entire archive and open Start.cmd. Node.js is included.'
  : 'Install Node.js 24 LTS, extract the archive, then run node bin/arcbolt.mjs.'
const howZh = exe
  ? 'Windows x64 请先解压整个文件夹，再双击 Start.cmd。已包含 Node.js。'
  : '安装 Node.js 24 LTS，解压整个文件夹，在此目录运行 node bin/arcbolt.mjs。'
const intro = `Arcbolt ${manifest.version}

${how}
Keep the terminal open and the printed link private. Press Ctrl+C to stop.
In Sales, choose Remove $900 refund. Open the report and check which row was filtered out. Export to Excel.
For documents, use For sharing for the selected results, For review for audit details, or Continue later to save the full work file including inputs. Keep work files private.
Use a new data folder to try an upgrade. Export work and back up the old folder first. Never open an upgraded folder with an older version.
You can use your own files offline. Git is only needed for code projects. No npm install is required.
Models & tools > Request limits controls built-in API calls across documents and code. One slot is the default. Choose a 15s gap or pause sending, then save. External CLIs and MCP control their own traffic.
Models & tools > Try my model compares two deliveries of one public order. Up to 3 calls, possibly billed.
In Code projects, choose Reproduce before fixing (--reproduce) to check the original before spending a turn.
Use --retry-high for optional high reasoning on failure with one official DeepSeek Chat profile.
Set --edit-only "src/**" to limit edits and --existing-only to keep the file list unchanged.
With --reproduce and one gateway profile, --check-early lets a passing check end round one early.
Only use it if the checks cover the entire task. A failed check sends a diagnostic excerpt to the same model.
AI is optional. Review what will be sent to the chosen provider before running.
Use only trusted code, tools and commands. A Git copy does not isolate programs from your computer.
Run ${exe ? '.\\runtime\\node.exe' : 'node'} bin/arcbolt.mjs doctor to see the data folder. Set ARCBOLT_HOME to choose another location.
Guide https://github.com/hebertzhu/arcbolt/blob/main/docs/guide.md

${howZh}
保持终端打开，勿分享本机地址，按 Ctrl+C 退出。
先选「订单核对」，扣除 900 元退款，打开周报，点「已筛除」核对原表。导出后在 Excel 里打开。
「交付版」用于分享选定内容，「内部复核」附检查明细，「工作交接」保存含输入材料的完整工作。交接文件请妥善保管。
升级前先导出工作并备份旧数据目录。可先用新目录试用。不要用旧版程序打开升级后的目录。
离线也能整理自己的材料。只有代码项目需要 Git。无需安装 npm 依赖。
在「模型与工具 → 请求上限」控制文档与代码共用的内置 API。默认单路，可以设置回复后等待 15 秒或暂停发送，保存后生效。外部命令行与 MCP 自行控制请求。
「模型与工具 → 用我的模型试跑」可对照同一笔公开订单的两种交付，最多调用三次，可能计费。
在代码项目中选择「先复现再修复」（--reproduce），原版通过就不调用代理。
单个 DeepSeek 官方 Chat 连接可勾选「失败后开启高推理」（--retry-high）。
可用 --edit-only "src/**" 限定修改范围，用 --existing-only 保持文件清单不变。
先复现且只选一个网关连接时，可选「提前验收，通过就停」（--check-early）。
仅在验收覆盖完整目标时使用。提前验收失败会把报错摘录发回同一模型。
AI 按需使用。执行前检查所选服务和发送范围。
只运行可信的项目、工具和命令。Git 副本不提供系统级隔离。
配置和成果在用户数据目录的 arcbolt 文件夹。运行 doctor 可查看位置，用 ARCBOLT_HOME 可另行指定。
中文指南 https://github.com/hebertzhu/arcbolt/blob/main/docs/guide.zh-CN.md
`
await writeFile(join(out, 'START-HERE.txt'), '\uFEFF' + intro.replace(/\r?\n/g, '\r\n'))
console.log('Built', out, 'with', packages.size, 'package notices')
