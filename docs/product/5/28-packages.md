# 从安装包重新开始

2027 年 1 月 1 日，Windows x64、Node.js 24.15.0、Chrome。使用独立的临时数据目录和解压目录，所有开发者示例均在练习项目内完成。

## 自己复核

1. 从[版本页](https://github.com/hebertzhu/arcbolt/releases/tag/v5.0.0)取得目标附件和 [SHA256SUMS.txt](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/SHA256SUMS.txt)。Windows PowerShell 用 `Get-FileHash -Algorithm SHA256 .\Arcbolt-windows-x64.zip` 与同名记录核对。完整解压，包含许可证与运行文件。升级前先导出旧成果、保留旧数据目录。
2. [打开工作台](https://hebertzhu.github.io/arcbolt/app/?lang=zh&example=channels)。点筛除行找回订单 002 的 900 元。交付版默认只有结果，试着只给收件人附上退款订单号。换下一张表时注意筛选值的变化。[两轮材料与空白评分表](26-tryout.md)单独下载。
3. 在本机版「模型与工具 → 请求上限」启用暂停并保存，切换代码工作区，再重启检查。暂停时处理表格与运行预设候补练习都不需要模型。外部命令自行管理联网。需要恢复时取消勾选并保存。
4. 从[证据包](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-evidence.zip)顶层运行 `node records/5/recount.mjs`，核对样本与分母。可以对照[原始记录说明](../../../records/5/)查找不同路径的得失。程序只计算保存的记录，不能核实供应商后台身份。

## 本地发布包实测

- 核对 20 份附件的摘要。读取 11 个 ZIP 与 1 个 XLSX 及其内含工作表，共检查 751 项归档成员，检查重名、路径、包内临时文件与可解析性。检查可编辑影片源文件。用 Blender 5.3.1 清理文件浏览器里的本机目录，重新载入五份 5.0 工程，核对 132 个曲线或网格、10 种材质、渲染尺寸与相机，重渲宽屏样张和片尾第 75 帧。
- Windows 包用内置的 Node.js，通用包用系统 Node.js。Windows 的运行时签名有效，内容与已保存的官方安装档相同。两版均实际从解压目录执行 `doctor`、`--no-open`、`sample --json`。启用单路间隔和暂停，切工作区、关闭进程并重启，保持暂停，再导出周报。每版的 Git 练习都出现一份预期失败和一份通过。没有调用付费模型。
- 离线版解压后分别用中文和英文界面导入订单，读回 Word、Excel、PowerPoint 和 Markdown 的 740，两个页面均没有 HTTP 请求。另查企鹅观测的五种指标、量纲、键盘与横向滚动。按缺失和总体均能看到对应记录。桌面、平板和窄屏宽度通过，未用真实触摸设备。
- 五件作品按照[操作列表](24-launch.md)分别检查静态版和刚解压的本机 SQLite 版，包括 WebGL、模拟购物与本机以太坊虚拟机。两种模式共十条路径。没有真实购买、钱包或链上交易。
- 离线复算程序在源码和解压后的证据包输出相同。两种界面、两种语言、日夜主题和六档宽度的 48 项请求上限表单复测通过。取消队列、服务要求等待、重启和主动恢复仅用本机模拟，见[范围](27-pausing.md)。

这里报告的是本机安装包与浏览器操作。没有真人偏好、跨平台适配率或全行业的基准排名。微软 Office、macOS 和 Linux 桌面这次没有原生运行。
