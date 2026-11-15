---
name: systematic-debugging
description: "Diagnose an actual blocking error or an explicitly requested failure investigation. Does not start post-fix acceptance. 用于真实阻塞或明确故障诊断，不自动追加修复后验收。"
user-invocable: true
---

# systematic-debugging

## English

Capture the original error, trigger, and relevant environment. Follow the failing data or call path, compare with a working case, and form a falsifiable cause. Use the smallest observation or reversible diagnostic experiment that distinguishes the likely causes.

Fix the established cause within scope. Do not mask an unknown cause with unrelated changes, arbitrary delays, or fallback behavior. Retry only when new evidence or a changed hypothesis warrants it. Stop once the current blocker is resolved; add regression tests, builds, review, or broader acceptance only when requested or required by the project.

Report the cause supported by evidence, actions taken, and what remains unknown.

## 中文

记录原始错误、触发条件和相关环境，沿失败的数据流或调用链定位，与正常情况比较，提出可证伪原因。选择能区分原因的最小观察或可回退诊断实验。

在范围内修正已定位原因，不用无关改动、任意等待或兜底掩盖未知原因。有新证据或新假设才重试。解除当前阻塞后停止；用户要求或项目明确要求时才追加回归测试、构建、审查或广泛验收。

报告有证据支持的原因、采取的动作和未知部分。
