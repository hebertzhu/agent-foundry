---
name: test-driven-development
description: "Use a test-first cycle when the project or user asks for TDD. 按项目或用户要求进行测试先行开发。"
---

# Develop test first

Express one observable behavior as a failing test at the closest stable boundary. Run it and verify the failure is caused by the missing behavior. A setup error or a broken fixture is a different problem.

Implement the change, run the test again and refactor within scope while preserving the result. Check adjacent behavior as needed. Report which case failed first, what changed and what passed. If a failure cannot be reproduced, make the limitation explicit.

## 简体中文

选择稳定且接近目标的边界，把一个可观察行为写成失败测试。运行并核对失败确由目标行为缺失引起，先排除环境错误或样例损坏。

完成修改后重跑，在结果不变的前提下按范围重构，按需核对相邻行为。说明起初失败的用例、改动和实际通过项。无法复现时明确限制。
