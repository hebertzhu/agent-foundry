---
name: context-compression
description: "Summarize a long session or prepare a resumable handoff when context becomes unreliable. 用于长会话压缩和可恢复交接，不是长期记忆存储。"
user-invocable: true
---

# context-compression

## English

Preserve the goal, latest user constraints, authorization, working directory, branch and local changes, completed and remaining work, checks run or skipped, blockers, and next action. Keep a handoff short and exclude credentials, raw private logs, and irrelevant conversation history.

Separate confirmed facts from assumptions. Do not reactivate requirements from superseded plans or old sessions. Create or switch chats only with available tools and appropriate authorization; report honestly if no transition occurred.

The receiving session checks only the current state needed to continue. Do not repeat finished implementation or start tests simply because the context changed. Do not assume a fixed context window threshold or write durable memory without authorization.

## 中文

保留目标、最新约束、授权、工作目录、分支与本地改动、已完成与未完成、已跑与未跑检查、阻塞和下一步。交接简短，排除凭据、私有原始日志和无关对话历史。

区分已确认事实与假设，不重新激活已废弃计划或旧会话要求。有适用工具和授权时才创建或切换会话，未成功切换就如实说明。

续接只核对继续所需的当前状态，不重复已完成实现，不因为上下文变化就启动测试。不假定固定上下文阈值，未经授权不写长期记忆。
