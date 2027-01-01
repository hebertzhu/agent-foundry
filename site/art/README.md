# Arcbolt 4 · 海报、短片与源文件

[中文素材页](https://hebertzhu.github.io/arcbolt/zh/press/) · [Media kit](https://hebertzhu.github.io/arcbolt/press/) · [图文小包](https://hebertzhu.github.io/arcbolt/media/Arcbolt-social.zip) · [完整推广包](https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-press-kit.zip) · [Blender + Remotion 源文件](https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-creative-source.zip)

| 主题 | 可验证的内容 | 成片 |
|---|---|---|
| [订单对照](../../docs/product/4/15-results.md) | 模型真实回答与本机复算。测试订单 02 里两次都关闭推理。高推理直答和本机模板各自通过全部 24 笔。 | [中文](https://hebertzhu.github.io/arcbolt/zh/watch/) · [English](https://hebertzhu.github.io/arcbolt/watch/) · 30 s |
| [Driftglass](../../docs/product/4/16-driftglass.md) | UE 5.9 打包版自动驾驶。模型完成玩法模块，项目维护者负责场景、集成、验收与打包。 | [中文](https://hebertzhu.github.io/arcbolt/zh/watch/code/) · [English](https://hebertzhu.github.io/arcbolt/watch/code/) · 32 s |
| [预算试算](https://hebertzhu.github.io/arcbolt/zh/#try) | 虚构示例，浏览器本机运算并导出 Excel。与订单实验用的是不同数据和舍入方式。 | [中文](https://hebertzhu.github.io/arcbolt/zh/watch/budget/) · [English](https://hebertzhu.github.io/arcbolt/watch/budget/) · 26 s |

在推广页选择长短文案、编辑和复制。切换主题保留本页草稿，刷新或切换语言会重置。每张主题海报和成片末尾都有对应的二维码。软件解码不能代表所有手机相机或平台压缩结果。发布前请复扫，并在配文保留直达链接和实测范围。

## 单独分享一次对照

打开[同题实测](https://hebertzhu.github.io/arcbolt/zh/#compare)，选好题组、推理和连接后点「保存带二维码的对照图」。浏览器根据公开记录在本机绘制 1080 × 1440 的 PNG。扫码或复制链接会打开相同的组合，包含调用量、用时和失分。第三方连接的型号未经独立核实。也可以在[开源修复](https://hebertzhu.github.io/arcbolt/zh/#repairs)里复制某个具体问题的链接。两个入口都可以从离线包使用，分享时使用公开网址。

## Edit and render

- [stories.mjs](../stories.mjs) contains both languages, chapter times, captions and destinations. [poster.html](poster.html) draws three 1080 × 1440 posters per language. Keep the figures and URLs in sync with the filmed examples.
- [card.html](card.html) renders the other four formats. [arcbolt.py](arcbolt.py) builds the mark in Blender 5.3. Run it in a clean session. It resets the scene. Edit the exported Blender files directly if you prefer.
- The creative archive contains a standalone Remotion project with the local fonts, screenshots, edited gameplay clips and locked package versions. All six H.264 films are silent. See the enclosed README for render commands and credits.
- The JPGs are checked in. To rebuild, use Node.js 24 and Chromium. Set `ARCBOLT_CHROMIUM` to your browser executable and use an empty output directory.

```sh
npm install --prefix site/art --ignore-scripts --no-save --package-lock=false playwright-core@1.66.1 qrcode@1.5.4 jsqr@1.4.0 pngjs@7.0.0
node site/art/render.mjs dist/art
node site/art/result-codes.mjs
```

The second command regenerates the 24 QR matrices in [result-codes.json](../assets/result-codes.json) for the [comparison image](../score-image.mjs). The poster renderer blocks external requests and checks the six poster QR codes at 1080, 540 and 360 pixels. Inspect the results. Copy the two `cover*.jpg` files to `.github` and the other twelve to `site/assets`. Run the [site build](../../docs/guide.md) again. Source screenshots and marks can be edited separately from the captions.
