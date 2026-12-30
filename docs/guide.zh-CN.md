# Arcbolt 使用指南

[返回首页](../README.zh-CN.md) · [English](guide.md) · [在线体验](https://hebertzhu.github.io/arcbolt/zh/#try)

## 第一次打开

**Windows x64**　安装 [Git](https://git-scm.com/downloads)，解压 [Arcbolt](https://github.com/hebertzhu/arcbolt/releases/latest/download/Arcbolt-windows-x64.zip) 后双击 `Start.cmd`。不要在压缩包里直接运行。无需另外安装 Node.js。

**其他系统**　安装 Git 和 Node.js 24，在[通用包](https://github.com/hebertzhu/arcbolt/releases/latest/download/Arcbolt-portable.zip)目录运行 `node bin/arcbolt.mjs`。也可以按[源码启动步骤](../README.zh-CN.md#快速开始)安装依赖。当前实测平台为 Windows。

浏览器会打开一个只监听本机的工作台。保持终端打开，按 Ctrl+C 退出。如果没有自动打开，请复制终端里的完整网址。这个网址含本机访问令牌，不要公开或截图分享。

## 从一个能看懂的例子开始

点「运行免密钥示例」。小林退票，小米排在第一位，但名单里小米出现了两次。方案 A 只释放座位，方案 B 第一轮让小米拿到票，却忘了把她从候补名单里移除。点右侧「验收」查看失败原因。第二轮修复后，打开「差异」检查代码，再点「采用方案」。确认小米拿到票，候补里只剩阿诺。点「撤回改动」即可恢复。

两版代码是预设的。本机示例真的会创建 Git 副本并运行 Node 检查。网页体验只运行浏览器内的同一组 JavaScript 函数。两者都不会调用收费模型。

如果要在断网环境中展示，可直接解压[离线演示](https://github.com/hebertzhu/arcbolt/releases/download/v2.0.0/Arcbolt-demo.zip)并打开 `Arcbolt.html`。自行构建时，在当前主分支源码目录中运行 `npm ci --ignore-scripts` 和 `npm run site:offline`，保留整个 `dist/Arcbolt-demo` 目录。下载链接和上游问题等外链仍需联网。

## 复验开源问题

1. 打开「公开实战题」。先试第一题「中文后面的英文大写丢了」，只需要 Git 和 Node.js。
2. 点「复验」并确认运行可信的上游代码。Arcbolt 会下载固定版本和已校验的测试，分开检查原版及已保存的模型补丁。复验不产生模型费用。
3. 点右上角「对比方案」，切换左右两份改动。原版和未完成的补丁出现红色是预期结果。依赖缺失也会导致红色，请核对输出。
4. 想让自己的代理独立解决，选「自己做」。导入后会先打开任务草稿。Python 题需预先准备[对应环境](evidence.md#python-environments)。

## 用自己的仓库

| 步骤 | 操作 |
| --- | --- |
| 添加 | 点击「添加 Git 项目」。用文件夹按钮选择项目，或粘贴绝对路径。项目至少有一次提交。点「检查」，按需采用建议命令。 |
| 准备 | 每个新副本单独运行准备命令，例如 `npm ci --ignore-scripts`。依赖、未跟踪文件和本地修改不会从原项目复制。 |
| 验收 | 每行一条命令，例如 `npm test` 和 `npm run build`。验证应可重复、会退出，失败时应返回非零退出码。留空时可审阅和导出，不能直接采用。 |
| 保护 | 每行一个相对路径匹配规则，例如 `tests/**` 或 `**/*.test.ts`。代理改到匹配文件会导致验收失败。 |
| 分配 | 填写任务目标，选一至四个配置。可先制定计划。工作台默认并发两个，可在「代理与模型」中改为一至四个。 |
| 接力 | 在「重试与限制」里选备用代理，设置至少两轮。也可在运行时「追加要求」，或结束后点「继续或接力」。 |
| 审阅 | 对比两个候选，从「差异」定位改动。打开「浏览副本文件」可在空闲、未采用的普通执行副本中编辑。保存后必须重新验收。 |
| 采用 | 只有校验通过的同一份补丁才能写回，要求原项目提交未变且工作区干净。写回后不自动暂存、提交或推送。 |

### 示例任务

```text
修复候补队列重复报名。退票后把座位给第一位候补，
移除所有相同报名记录，其他人的顺序不变。
队列为空时释放座位。只改实现，保留现有测试。
```

可从公开 GitHub Issue 导入标题和正文，先核对内容再开始。导入不带 GitHub 登录凭据。遇到限流可直接粘贴需求。项目技能支持 `skills/<名称>/SKILL.md` 和 `.agents/skills`、`.claude/skills`、`.pi/skills` 下同样的布局。只读取已提交文件，一次最多三份。

准备与验收命令不通过交互式 shell 解析，不能直接使用管道、重定向、`&&` 或变量展开。复杂流程可写成仓库中已审阅的脚本。带空格的路径可加双引号，也可填 JSON 参数数组，例如 `["node","scripts/check app.mjs"]`。请把编译产物和缓存加入项目自己的忽略规则。验收时补丁内容发生变化会被拦截。

## 代理与模型

进入左下角「代理与模型」。检测到 CLI 表示能在启动时的 PATH 中找到可执行文件，登录状态由对应 CLI 管理。点击复制图标可创建指定模型的变体。不同代理可能各自计费。

| 接入 | 如何配置 |
| --- | --- |
| Codex | 先在终端确认 `codex exec --help` 能运行。实测 0.180.0，使用临时会话，计划模式为只读，执行模式为 workspace-write。旧版本可能缺少命令行选项。 |
| Claude Code | 安装并登录 `claude`。通过流式 JSON 运行，计划模式用 plan，执行模式用 acceptEdits。 |
| Pi CLI | 使用已安装的 `pi`，允许文件工具。内置 Pi SDK 的网关配置不要求另装 Pi CLI。 |
| ACP | 新建配置，选择 Agent Client Protocol，填可信启动命令。代理需要自己具备文件操作能力。只接受单次授权，计划阶段拒绝工具授权。 |
| DeepSeek | 启动前在当前进程提供 `DEEPSEEK_API_KEY`。新建 DeepSeek 配置，选择受支持的模型，如 `deepseek-flash`。可调推理强度、请求次数和输出上限。 |
| Hugging Face | 「浏览 Hugging Face」只查询公开目录。按上下文、输入价格或吞吐量选路由。实际调用前设置 `HF_TOKEN`，核对供应商的费用和数据政策。 |
| Magpie | 先启用本机网关。预设为 `http://127.0.0.1:3425/v1`，以本机实际端口为准。可拉取可用的模型或路由组。 |
| CC Switch | 在客户端开启本地代理，核对 `http://127.0.0.1:15721/v1`、端口和目标路由。必须支持 Chat Completions 流式工具调用。 |
| 其他兼容网关 | 本机可用 HTTP，远程必须用 HTTPS。只填写环境变量名称，如 `ARCBOLT_KEY_TEAM`。免密本机网关可留空。 |

### 在 PowerShell 7 中仅为本次启动提供密钥

以下示例适合没有提前设置该变量的终端。进入解压目录，交互输入，关闭工作台后移除本次变量。源码版把 `.\Start.cmd` 换成 `npm start`。

```powershell
$env:DEEPSEEK_API_KEY = Read-Host 'DeepSeek API key' -MaskInput
try { .\Start.cmd } finally { Remove-Item Env:DEEPSEEK_API_KEY }
```

配置页只填变量名。不要把值发到聊天里、贴进任务或写进仓库。网关配置可以设置每轮 1–100 次请求，每次输出 256–32768 个 token，仍受实际路由和适配器上限约束。默认每轮 32 次请求、最多 8192 输出 token。多轮和多候选会增加用量，这些设置无法保证固定账单。

## 接力和恢复

- 每轮结束先检查改动，再跑你给出的验收命令。失败时，下一位代理接收本轮文件、原目标、近期回复和截断的失败摘要。没有复制上一个模型的内部会话。
- 连续相同补丁出现相同失败时提前停止。普通任务最多六轮，额外排队的指令会增加一次执行机会。每个代理回合和每条命令单独计时。主动停止不会触发备用模型。
- 发生意外关闭后，重新启动可找到已保存的历史。检查副本再继续。中断发生在检出过程中且副本不完整时，请新开候选。
- 在「历史补丁」点分叉按钮，可以从同一提交上的某轮补丁另开任务。改动采用后，在继续编辑、暂存或提交前可撤回。提交后可归档。
- 若只需看结果，右上角菜单可导出 JSON。补丁另行下载。使用 Ctrl / ⌘ + K 查找任务，Ctrl / ⌘ + Enter 提交当前表单。

## 命令行

同一数据目录只可由一个进程打开，使用命令行跑任务前先关掉工作台。Windows 便携版可用 `.\runtime\node.exe` 代替 `node`。

```sh
node bin/arcbolt.mjs doctor
node bin/arcbolt.mjs sample
node bin/arcbolt.mjs replay camelcase --json
node bin/arcbolt.mjs run --project ../my-app --goal "Fix the waitlist" --agent codex,pi --fallback codex --rounds 2 --check "npm test"
node bin/arcbolt.mjs list
node bin/arcbolt.mjs report --id RUN_ID
node bin/arcbolt.mjs patch --id RUN_ID
```

## 数据与权限

本机地址仅监听 `127.0.0.1`。设置、运行历史、命令输出、补丁和撤回备份保存在 `ARCBOLT_HOME` 指定的目录，默认依次参考 `XDG_STATE_HOME`、`LOCALAPPDATA`、`~/.local/state`，并使用其中的 `arcbolt` 子目录。请把数据目录放在项目之外。应用内「帮助与快捷键」可查看实际位置。未提交草稿暂存在当前浏览器标签页中。

**Git 副本无法隔离本机进程。** 外部代理、扩展、准备命令和验收代码可继承本机权限。受保护路径控制的是验收结果，不能防止程序读写文件。选择的远程模型可能接收源码、技能文本、错误信息和上下文。程序会遮盖一些常见密钥格式，但无法保证清除所有私密信息。分享前检查补丁、日志、路径和截图。请在单独的受控环境中运行陌生代码。

工作台不会自动提交。遇到原项目版本变化、未提交修改、候选改动或暂存冲突时，先确认并保留自己的工作。历史菜单可删除未采用的候选。普通项目「移除项目」只移除记录，需先删除候选。「清理这次练习」仅供 Arcbolt 创建的练习使用，会同时删除相关副本和历史，重要改动请先导出。
