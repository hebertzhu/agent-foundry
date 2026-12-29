---
name: slides
description: "Create or edit a slide deck and check the rendered presentation for overflow and legibility. 制作或修改可编辑幻灯片并检查渲染结果。"
---

# Build an editable deck

Inspect the audience, source slide size, master layouts, fonts and editable objects. Preserve existing branding and choose a clear message per slide. Prefer native text, shapes, tables and charts when the recipient needs to revise them. Keep sources and required assets alongside the deck.

Use the project's existing authoring tool. For PptxGenJS see [the helper guide](references/pptxgenjs-helpers.md) and `assets/pptxgenjs_helpers/`. Optional helpers include `scripts/render_slides.py` for page images, `scripts/create_montage.py` for overview, `scripts/slides_test.py` for overflow, `scripts/detect_font.py` for fonts and `scripts/ensure_raster_image.py` for asset inspection.

Inspect the rendered slides at reading size. Check unintended overlaps, clipped labels, substituted fonts, contrast, page order and editable data. State any checks that required an unavailable renderer.

## 简体中文

检查受众、源文件尺寸、母版、字体和可编辑对象。沿用已有品牌规范，每页集中表达一个重点。需要后续编辑时优先使用原生文本、图形、表格和图表。保留源文件及构建所需素材。

沿用项目制作工具。采用 PptxGenJS 时查阅[辅助工具说明](references/pptxgenjs-helpers.md)和 `assets/pptxgenjs_helpers/`。随附脚本可按需渲染、拼图、检测越界、核对字体或检查图像。

按阅读尺寸查看成片，核对意外重叠、标签截断、字体替代、对比度、页序和可编辑数据。标明受限于渲染环境而未做的检查。
