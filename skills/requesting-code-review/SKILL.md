---
name: requesting-code-review
description: "Review an implementation or local diff and report actionable findings. 审查实现或本地差异，列出可行动的问题。"
---

# Review a local change

Establish the requested change and its baseline. Trace important edits through callers, state changes and error handling. Check whether each suspected regression is new, reachable and material. Look for a representative input that makes the difference observable.

Lead with findings in impact order, naming the location, trigger and consequence. Separate preferences from defects. If nothing actionable is confirmed, say so and identify untested paths. A review-only request ends with the report. Leave code, remote comments and approvals unchanged.

## 简体中文

明确待审改动和基线，沿调用方、状态变化与异常处理核对重要差异。判断疑似回归是否由本次引入、能否触发以及是否影响交付，找出能观察差异的代表输入。

按影响排序，先列位置、触发条件和后果，区分偏好与缺陷。没有确认问题时直说并指出未测路径。只要求评审时止于报告，保留代码、远端评论和审批原状。
