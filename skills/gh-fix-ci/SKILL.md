---
name: gh-fix-ci
description: "Investigate or fix a failing GitHub Actions check on a particular revision. 诊断或修复指定版本的 GitHub Actions 失败。"
---

# Fix failing GitHub checks

Match the run to the requested branch, commit and job matrix. Use the available GitHub integration or CLI to inspect the first failing step, its command and a redacted excerpt. Distinguish a setup failure, a flaky dependency and a deterministic regression. For external checks, follow only authorized links.

Reproduce the failing command with the same runtime where practical. If asked to fix it, make the targeted change and run the closest local check. Distinguish local success from a new remote run. Rerun or publish only within scope. Report the run link, job, revision and remaining failures.

## 简体中文

核对运行记录对应的分支、提交和矩阵任务。通过可用的 GitHub 连接或命令行查看首个失败步骤、命令和脱敏片段。区分环境配置、偶发依赖故障与稳定回归。外部检查按授权访问。

尽量用相同运行时复现。要求修复时做针对性修改并运行相近检查，区分本地结果与新的远端运行。重跑和发布遵守授权，报告运行链接、任务、版本及剩余失败。
