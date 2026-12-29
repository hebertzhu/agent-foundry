---
name: systematic-debugging
description: "Find the cause of a reproducible bug, failed check or unexpected result and verify a requested fix. 定位故障，验证获准的修复。"
---

# Diagnose a failure

Capture the trigger, expected behavior, actual failure and relevant version. Reduce to a repeatable input or failing check. If reproduction requires unavailable data or hardware, say so and use a clearly labeled substitute.

Trace the failing value across boundaries. Compare it with a working case and choose a small experiment that distinguishes likely causes. Change one variable at a time. A delay or silent fallback can hide the failure.

If asked for diagnosis only, stop at the evidence and next discriminating check. When a fix is requested, correct the cause, rerun the failing case and check a neighboring case that should continue to work. Record any remaining uncertainty.

## 简体中文

记录触发方式、预期结果、实际错误和相关版本，缩小到可重复输入或失败检查。缺少数据或硬件时说明限制并标出替代验证。

沿数据变化路径与正常样例对照，每次改变一个变量，用小实验区分可能原因。警惕用延时或静默回退掩盖问题。

只要求诊断时，给出依据和下一项能区分原因的检查。要求修复时，修正原因，再跑原失败场景和相邻正常场景，说明不确定项。
