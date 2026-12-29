---
name: sentry
description: "Read Sentry issues and events to summarize production errors and the affected release. 只读分析 Sentry 事件、影响和版本。"
---

# Triage Sentry events

Resolve organization, project, environment and time range. Use the available Sentry integration or the bundled `scripts/sentry_api.py` with locally configured authentication. Start with affected users, frequency, first and last occurrence and the deployment timeline. Inspect a representative event only as needed.

Report redacted frames, the earliest relevant application boundary, the affected release and a next check. Correlation with a deployment does not prove cause. Exclude tokens, personal data and raw request bodies. Keep issue state unchanged.

## 简体中文

确认组织、项目、环境和时间范围。使用已有 Sentry 连接或随附的 `scripts/sentry_api.py`，认证信息留在本地。先核对受影响用户、频次、首次和最近发生时间与部署记录，再按需读取代表性事件。

报告脱敏调用位置、相关应用边界、受影响版本和下一项检查。部署时间相关性不足以证明原因。排除令牌、个人信息和原始请求正文，保持事项状态不变。
