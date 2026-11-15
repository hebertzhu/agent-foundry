---
name: verification-before-completion
description: "Run final checks for an explicit testing, acceptance, review, or delivery request, or required project checks. 用于明确验收或项目必需检查，不因普通修改或提交自动触发。"
user-invocable: true
---

# verification-before-completion

## English

Use for requested testing, acceptance, review, delivery, or applicable project checks. First identify the behavior or claim to establish. Choose relevant tests, builds, inspection, or runtime checks rather than a fixed chain.

Run required checks and report actual outcomes. Expand or repeat only when a new change, failure, or unresolved concern justifies it. Keep previously completed work and user changes intact. Do not generate benchmark evidence, request another reviewer, or run all host exports unless the acceptance scope needs them.

Distinguish implemented behavior, verified behavior, skipped checks, and blockers. Ordinary editing, a commit request, or a final response does not alone activate this skill. Never claim a check passed if it did not run.

## 中文

用于用户要求的测试、验收、审查、交付，或适用项目必需检查。先明确需要证明的行为或声明，再选择相关测试、构建、检查或运行验证，不套固定链。

执行必需检查并报告真实结果。有新改动、失败或未解决疑点才扩大或重复；保留已完成工作和用户改动。验收范围没有需要时，不生成 benchmark 证据、不另找审查者、不遍历所有宿主导出。

区分已实现、已验证、未检查和阻塞。普通修改、提交请求或发送最终回复本身不触发本 skill，没跑不能说通过。
