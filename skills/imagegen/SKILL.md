---
name: imagegen
description: "Generate images or edit supplied images while preserving named constraints. 生成或编辑指定图像并保持关键细节。"
---

# Generate or edit images

Determine whether the user wants a new image, an edit or variations. For edits inspect the supplied source and define what must remain fixed, including composition, exact text, identity and transparency. Use the available authorized image tool. Check the result at intended display size and inspect edges, spelling, crops and changed regions.

The optional `scripts/image_gen.py` supports `generate`, `edit` and `generate-batch`. Review its options and use `--dry-run` to inspect a request offline. Live API use needs an available model, local authentication and authorization to send the input. Preserve source files and label outputs clearly.

## 简体中文

区分新图、编辑和多版本。编辑前检查源文件，明确要保留的构图、原文、主体特征和透明度。使用可用且获准的图像工具。在目标显示尺寸检查边缘、文字、裁切和变化区域。

可选脚本 `scripts/image_gen.py` 支持 `generate`、`edit` 与 `generate-batch`，可用 `--dry-run` 离线查看请求。在线调用前确认模型可用、本地认证和素材发送授权。保留原件，清楚标记输出。
