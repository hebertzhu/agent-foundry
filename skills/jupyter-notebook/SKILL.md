---
name: jupyter-notebook
description: "Create or refactor a Jupyter notebook for an experiment or tutorial. 创建或整理可复现的 Jupyter 实验或教程。"
---

# Build a reproducible notebook

Use [experiment patterns](references/experiment-patterns.md) for a comparison or hypothesis and [tutorial patterns](references/tutorial-patterns.md) for a guided lesson. Preserve existing cells when editing. For a new file, resolve the bundled script relative to this skill directory and run it with a deliberate output path.

```bash
python scripts/new_notebook.py --kind tutorial --title "Read a small dataset" --out example.ipynb
```

Use the [notebook structure guide](references/notebook-structure.md) for direct JSON edits. Check inputs, imports, execution order and output size. Review the [quality checklist](references/quality-checklist.md). Inspect unfamiliar notebooks before executing code. Distinguish validating a file from running all cells in a clean kernel.

## 简体中文

比较实验选择[实验结构](references/experiment-patterns.md)，教学选择[教程结构](references/tutorial-patterns.md)。修改已有文件时保留原单元。新建时从本技能目录运行上面的脚本，指定项目中的输出位置。

直接编辑 JSON 前查看[结构说明](references/notebook-structure.md)。检查输入、导入、执行顺序和输出大小，参考[质量清单](references/quality-checklist.md)。陌生笔记本先查看代码再执行。区分文件验证与干净内核中的完整运行。
