---
name: requesting-code-review
description: "Review an implementation or local diff when explicitly requested. Not an automatic implementation phase. 用于明确要求的实现或本地 diff 审查，不是自动附加阶段。"
user-invocable: true
---

# requesting-code-review

## English

Use when the user requests a review of an implementation or local diff. Read enough surrounding code to establish concrete issues and their impact. Prioritize correctness and actionable risks; distinguish evidence from preferences.

Return findings with locations and practical consequences. If no actionable issue is established, say so. Do not add tests, edit the change, start another reviewer, or post feedback externally unless authorized. Read live PR feedback with the appropriate GitHub skill when that is the actual request.

## 中文

用户明确要求审查实现或本地 diff 时使用。阅读足够的周边代码，确认具体问题与影响，优先报告正确性和可行动风险，区分证据与偏好。

指出发现位置与实际后果；没有确认可行动问题就直说。未经授权不加测试、不修改、不再找一位审查者，也不向外发布反馈。实际任务是读取 live PR 反馈时使用对应 GitHub skill。
