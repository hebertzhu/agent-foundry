---
name: github-pr-review
description: "Review a GitHub pull request for behavior changes and regressions. 只读审查 GitHub 拉取请求。"
---

# Review a pull request

Identify the requested pull request, base and head. Review the diff against surrounding code, callers, contracts, tests and applicable requirements. Use a concrete trigger and impact for each finding. Check whether existing discussion or a newer commit already resolved it.

Lead with actionable findings in severity order, citing files and lines at the inspected revision. Include remaining test gaps. Keep the result in chat unless external review, approval or changes are explicitly requested.

## 简体中文

确认目标拉取请求、基线和待审版本。结合上下文、调用方、接口约定、测试和适用要求看差异。每项指出触发条件和影响，核对新版提交或已有讨论是否已经解决。

按严重程度先列可行动问题，标明所读版本中的文件和行号，再列未测范围。未明确要求时不提交外部评审、不批准、不改代码。
