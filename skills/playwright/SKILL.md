---
name: playwright
description: "Reproduce a browser interaction with Playwright and inspect the visible result. 使用 Playwright 验证真实网页交互。"
---

# Exercise a browser flow

Identify the intended page, action and observable result. Use an existing project runner or an approved browser session. If the CLI is appropriate, `scripts/playwright_cli.sh` requires Bash and npx and may fetch the Playwright CLI. Check availability and scope before using it.

Read current page state, prefer accessible roles or stable test IDs and wait for a specific change in the interface. Refresh element references after navigation. Check the visible result and relevant console failures. Use a disposable fixture for changes to data. Avoid recording private fields in screenshots or traces.

## 简体中文

明确页面、操作和可观察结果。使用项目已有运行器或获准的浏览器会话。随附 `scripts/playwright_cli.sh` 需要 Bash 和 npx，可能下载 Playwright CLI，使用前核对环境和权限。

读取当前页面状态，优先使用角色或稳定测试标识，等待具体界面变化。导航后重新定位元素。检查可见结果和相关控制台错误。涉及数据变更时使用临时样例，截图与跟踪记录避开私有字段。
