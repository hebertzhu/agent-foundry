---
name: github-pr-creation
description: "Prepare or create a GitHub pull request when requested; local preparation does not authorize publication. 用于明确要求的 PR 准备或创建，不自动合并。"
user-invocable: true
---

# github-pr-creation

## English

Identify the authorized branch and target, relevant commits or local changes, and the repository's PR template. Prepare a title and description centered on the final behavior, its purpose, and checks actually run or skipped.

Commit, push, and create the PR only within the user's authorization. Do not include private context, unrelated edits, invented test results, or automatic benchmark claims. Run only requested or required checks, and do not bypass hooks. Use a structured body or a body file for multiline text.

Report the PR URL if created; otherwise report the prepared result and exact publication boundary. PR creation does not authorize merge or deployment.

## 中文

确定已授权分支、目标分支、相关提交或本地改动及仓库 PR 模板。标题和描述围绕最终行为、目的和实际跑过或未跑的检查。

提交、push 和创建 PR 须在用户授权内。不包含私有上下文、无关修改、编造的测试结果或自动 benchmark 声明。只做要求或必需的检查，不绕过 hooks；多行正文使用结构化参数或正文文件。

已创建就报告 PR 链接，否则说明准备好的结果和发布边界。创建 PR 不自动授权合并或部署。
