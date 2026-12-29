---
name: verification-before-completion
description: "Check whether a specific change, artifact or delivery meets its acceptance criteria. 按验收条件核实改动或产物。"
---

# Verify the promised result

Translate the claim into something that could fail. Use the current revision and the closest available environment. For exports, reopen the file and inspect content. For a fix, replay the original failure. For a UI, interact with it. For integration work, check both ends when available.

Follow required checks and expand scope only if risk or an observed failure warrants it. Keep failures visible. Report what ran, the result, where to inspect the artifact and which environments were simulated or unavailable.

## 简体中文

把承诺转成可能失败的检查，选择当前版本和最接近真实使用的环境。导出后重新打开看内容，修复后重放故障，界面实际操作，集成尽量核对两端。

遵守必需检查，根据风险或实际失败决定是否扩大范围。保留失败信息，说明检查、结果、产物位置，以及哪些环境经过仿真或无法覆盖。
