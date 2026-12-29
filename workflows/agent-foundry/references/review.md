# Review only · 只读评审

**Example** — “Review this patch. Don't edit it.”

Check the requested base and head, the previous behavior and the relevant callers. Use a concrete input to distinguish a regression from a preference. Order findings by impact. A useful finding includes location, trigger, effect and a direction for fixing it.

> `export.py:42` — The empty selection falls back to all rows. A user exporting a filter with no results receives the entire table. Distinguish an empty selection from an absent filter.

Keep comments in the response unless posting was requested. State what was inspected and which runtime paths remain untested.

**示例** — “只评审这次改动，先别改。”

核对指定的基线和待评版本、旧行为及调用方。用具体输入区分回归和偏好，按影响排序。每项给出位置、触发条件、后果和修正方向。

> `export.py:42` — 结果为空时退回了全部记录。筛选无结果的用户会导出整张表。应区分空结果与未指定筛选条件。

除非用户要求发布，意见留在回复里。交代已读范围和未实际运行的路径。
