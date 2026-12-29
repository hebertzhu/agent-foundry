---
name: receiving-code-review
description: "Assess the correctness of review suggestions before applying them. 判断评审意见的技术依据与影响。"
---

# Evaluate review feedback

Restate the behavior the reviewer expects and check it against the current contract and a concrete example. Look for callers, compatibility constraints and tests that support or contradict the suggestion. Separate correctness, preference and scope.

For valid feedback in scope, implement and verify the smallest effective change. For a mismatch, give a counterexample or explain the missing evidence. Keep suggested replies separate from posting them.

## 简体中文

明确评审者预期的行为，用当前约定和具体样例核对。检查调用方、兼容约束和已有测试，区分正确性、偏好与范围。

意见成立且已获修改授权时，做有效的小改动并验证。若不成立，给出反例或缺失的证据。起草回复和实际发布分开处理。
