---
name: skill-creator
description: "Compare two versions of an existing skill on concrete requests and improve its selection and output. 对比和改进已有技能的触发与产物。"
---

# Evaluate a skill revision

Write down the intended behavior before seeing the results. Use a positive request, a near miss and a case with constrained permissions. Keep host, model, tools, starting files and evaluation criteria comparable.

Record selection separately from final task success. Inspect the produced artifact or actual side effect. For misses, decide whether the description, instructions, missing resource or environment caused the failure. Change only the responsible part and rerun affected cases plus a held-out case. Report counts and limitations. Mark manual expectations and synthetic fixtures separately from observed runs.

## 简体中文

看结果前写下预期行为，准备正例、近似反例和受权限限制的请求。让宿主、模型、工具、初始文件和评价条件保持可比。

分别记录技能选择和任务结果，检查实际产物或副作用。失败时区分描述、正文、资源缺失和环境问题，针对原因修改，回归相关用例并增加保留样例。报告数量和局限，区分人工预期、合成样例和实测记录。
