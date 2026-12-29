---
name: memory-systems
description: "Design cross-session memory storage, retrieval, correction and deletion. 设计跨会话记忆的保存、检索、更正和删除。"
---

# Design durable memory

Identify the decision that requires durable information. Separate user-approved facts from inferences, ephemeral work and source documents. Define scope, provenance, owner, expiry, edit and deletion behavior before choosing a store.

Test a fresh fact, a conflicting update, an expired record, a permission change and a deletion. Check what is retrieved and what must stay isolated. Keep secrets and raw conversations out of durable storage. Design work alone does not authorize writing memory.

## 简体中文

先确定哪些决策确实需要长期信息。区分用户确认的事实、推测、临时进度和原始资料。选择存储前定义范围、来源、归属、过期、更正和删除行为。

用新增、冲突更新、过期、权限变更和删除案例检查检索与隔离。避免保存凭据和原始会话。设计方案不自动授权写入记忆。
