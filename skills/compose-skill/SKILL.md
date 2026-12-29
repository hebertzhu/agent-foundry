---
name: compose-skill
description: "Implement or debug Jetpack Compose UI state, recomposition and lifecycle behavior in Android code. 修改 Compose 界面、重组与生命周期。"
---

# Jetpack Compose implementation

Trace the state owner and event flow before changing a composable. Hoist state shared by siblings. Keep transient UI state local, and choose restoration behavior according to what must survive recreation. Key effects by the value they observe and give mutable lists stable identities.

Check the transition that originally failed, recomposition, recreation, long labels, font scaling and accessibility semantics as relevant. Distinguish preview, emulator and device results.

## 简体中文

先找到状态所有者和事件流，再修改可组合函数。兄弟组件共用的状态向上提升，临时界面状态局部保存，按重建后的恢复需求选择存储方式。副作用的键应反映观察值，动态列表使用稳定标识。

根据改动检查原始状态变化、重组、重建、长标签、字体放大和无障碍语义，区分预览、模拟器与设备结果。
