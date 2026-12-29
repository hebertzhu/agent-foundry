---
name: fixing-motion-performance
description: "Diagnose jank, layout shifts and scroll or animation performance issues. 诊断动画掉帧、布局偏移和滚动卡顿。"
---

# Check motion performance

Capture the same interaction with consistent device, viewport and data. Use a performance trace to separate scripting, layout, paint, image decoding and compositing costs. Isolate one animation or listener at a time. Compare an idle baseline with the problematic interval.

Reduce avoidable layout reads and writes, off-screen work or oversized layers based on the trace. Preserve intended timing, input control and a reduced-motion path. Repeat the trace and disclose any device or refresh-rate differences.

## 简体中文

固定设备、视口和数据，重现同一交互。通过性能记录区分脚本、布局、绘制、图像解码和合成成本。逐一隔离动画或监听器，对照空闲和卡顿区间。

根据记录减少不必要的布局读写、屏幕外工作或过大图层。保留预期节奏、输入控制和减少动态效果的路径。用相同方式复测，说明设备或刷新率差异。
