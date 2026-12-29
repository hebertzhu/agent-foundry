# Deliver a change · 交付改动

**Example** — “Let users export the filtered table as CSV.”

Trace the active filters and column order to the displayed rows. Reuse the existing export path. Make a file with a comma, a line break and non-ASCII text, reopen it with a CSV reader and compare parsed rows with what was shown. Check the empty result and verify the unfiltered path still works. If “all matching rows” and “visible page” differ, resolve that decision before building the wrong export.

Deliver the command or interaction and the editable source. A build proves compilation. Opening the output tests the actual export.

**示例** — “把筛选后的表格导出为 CSV。”

从现有筛选条件和列顺序追到展示数据，复用已有导出路径。准备带逗号、换行和中文的记录，实际导出后用 CSV 解析器重新读取，逐行对照页面。再检查空结果和未筛选场景。如果“全部匹配记录”和“当前页”会产生不同结果，优先澄清。

交付操作方式和可编辑源文件。构建检查编译状态，重新读取文件才能检验导出内容。
