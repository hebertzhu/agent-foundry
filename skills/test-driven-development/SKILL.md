---
name: test-driven-development
description: "Use a test-first loop when the user or project explicitly calls for TDD. Not automatic for implementation. 用于明确要求的测试先行开发，不自动套用于所有实现。"
user-invocable: true
---

# test-driven-development

## English

Use when test-first implementation is part of the request or an applicable project rule. Identify observable behavior and write a meaningful failing test, then implement the smallest change that makes it pass. Refactor only within scope and while preserving the requested behavior.

Do not add tests that merely mirror the implementation or tests for reversible wording changes. If the failure cannot yet be specified, diagnose the actual uncertainty before inventing a test. TDD does not start an independent review, release, commit, or publication chain.

Report what the tests establish, actual results, and any limits.

## 中文

用户或适用项目规则明确要求测试先行时使用。先确定可观察行为，写有意义的失败测试，再做使其通过的最小修改；只在范围内重构并保持目标行为。

不写只复述实现的测试，也不为可逆措辞修改加测试。失败行为尚不能明确时，先处理实际歧义，不编造测试。TDD 不自动启动独立审查、发布、提交或公开流程。

说明测试能证明什么、实际结果和限制。
