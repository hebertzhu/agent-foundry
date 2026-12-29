---
name: spreadsheet
description: "Create, analyze or edit workbooks with reliable formulas, tables and formatting. 创建、分析或修改带有公式和格式的电子表格。"
---

# Build a working spreadsheet

Inspect sheet names, formulas, named ranges, dates, units, dependencies and existing formatting before editing. Preserve supporting sheets, charts, validations and macros where applicable. Keep inputs distinct from derived values, use formulas for calculations and record sources for imported data.

For simple workbooks the examples in `references/examples/openpyxl/` show native cell styles and formulas. Check that the chosen library can preserve the input features. Recalculate with a compatible engine when available. Reopen the saved workbook, compare totals with an independent calculation and inspect blanks, zero values, leading zeros and rounding. Check visible widths and print boundaries. Identify formulas whose cached results could not be refreshed.

## 简体中文

编辑前检查工作表、公式、命名区域、日期、单位、依赖和已有样式。按需保留辅助表、图表、校验与宏。分开输入和派生值，用公式计算，记录导入数据的来源。

简单场景可参考 `references/examples/openpyxl/` 下的样例。确认工具能保留源文件特性。条件允许时用兼容引擎重算，再打开文件，独立核对合计，抽查空值、零值、前导零与舍入。查看列宽和打印边界，标出无法刷新缓存的公式。
