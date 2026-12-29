---
name: develop-web-game
description: "Implement or debug a browser game using repeatable input and visible state checks. 通过可重复输入和画面检查开发网页游戏。"
---

# Test web gameplay

Choose a short sequence reaching the game state under test. Capture the start, the first transition and the outcome. Check input, timing, collision or scoring against the displayed state. For timing-sensitive loops use a controlled clock where the game supports it.

The bundled `scripts/web_game_playwright_client.js` expects Node and Playwright. Supply a running project URL with `--url` and adapt [the input example](references/action_payloads.json) for `--actions-file`. Compare screenshots, state and relevant console output. Test restart or recovery after failure. Keep production behavior independent from test controls.

## 简体中文

选择能进入目标状态的一段短操作，观察起点、第一次变化和结果。用实际画面对照输入、时序、碰撞或计分。项目支持时用可控时钟验证时序。

随附 `scripts/web_game_playwright_client.js` 需要 Node 和 Playwright。通过 `--url` 指定已启动的项目，用 `--actions-file` 传入调整后的[输入样例](references/action_payloads.json)。对照画面、状态与相关控制台信息，检查失败后的重启或恢复。生产行为与测试控制保持独立。
