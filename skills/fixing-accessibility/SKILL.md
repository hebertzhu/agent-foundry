---
name: fixing-accessibility
description: "Evaluate and fix keyboard, focus, naming, reading order or contrast barriers in a user flow. 排查键盘、焦点、读屏与对比度障碍。"
---

# Fix accessibility barriers

Walk the affected path without a pointer. Identify the first unreachable control, missing name, ambiguous status or lost focus. Prefer native elements and visible labels. For dialogs check initial focus, containment, dismissal and return to the trigger. For forms associate errors with the corresponding field.

Repeat the path at zoom and with long text. Inspect the accessibility tree or a screen reader if available. Label automated results and manual observations separately and limit conformance statements to the tested scope.

## 简体中文

不用指针走受影响流程，定位首个无法到达的控件、缺失名称、含糊状态或焦点丢失。优先使用原生元素和可见标签。对话框检查初始焦点、限制范围、关闭和焦点返回，表单错误关联对应字段。

在放大和长文本条件下复测。可用时查看无障碍树或实测读屏，区分自动结果与人工观察，只对覆盖范围作结论。
