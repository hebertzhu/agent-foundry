# Arcbolt artwork · 海报与封面

[中文素材页](https://hebertzhu.github.io/arcbolt/zh/press/) · [Media kit](https://hebertzhu.github.io/arcbolt/press/) · [14 images and 12 captions](https://hebertzhu.github.io/arcbolt/media/Arcbolt-social.zip) · [Blender and Remotion sources](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-creative-source.zip)

在素材页选择「门店周报」「修复代码」或「企鹅观测」。可以改短文案或长文案，勾选是否带上体验链接，再复制到自己的发布工具。切换主题会保留本页的草稿，刷新或切换语言会重置。二维码分别指向周报练习、中文实测短片和原始观测示例。发布到会压缩图片的平台后，建议用另一台设备再扫一次。

## Edit the artwork

- [stories.mjs](../stories.mjs) contains both languages, captions and the three destinations. Keep the poster, copy button and example URL in agreement.
- [poster.html](poster.html) renders each 1080 × 1440 story. Code results come from the original and Codex entries for indent-string in [replay-3.json](../../records/replay-3.json). Sample means use the [Palmer Penguins calculation](../../records/studio-3.json). See the [attribution](../../docs/product/datasets.md#attribution).
- [card.html](card.html) renders the four brand formats. Its title and type sit over the locally rendered [wide](../assets/arcbolt.webp) and [square](../assets/mobile.webp) scenes. Edit the 3D mark with Blender 5.3.1 using [arcbolt.py](arcbolt.py) or the three scenes in the creative source download.
- The [3.0 launch kit](https://github.com/hebertzhu/arcbolt/releases/download/v3.0.1/Arcbolt-press-kit.zip) preserves the launch artwork. The live media kit also includes the code and research posters with QR links. The films are silent edits of the product in use.

## Rebuild the 14 JPG files

The website already contains the rendered files. To produce fresh artwork, use Node.js 24 and an installed Chromium browser. From the repository root, install the optional tools inside `site/art`. Set `ARCBOLT_CHROMIUM` to your browser executable and choose an empty output directory.

```sh
npm install --prefix site/art --ignore-scripts --no-save --package-lock=false playwright-core@1.66.1 qrcode@1.5.4 jsqr@1.4.0 pngjs@7.0.0
node site/art/render.mjs dist/art
```

The renderer runs locally. It opens the encoded JPEG posters again and verifies all six QR links at 1080, 540 and 360 pixels wide. Inspect the images before replacing the two `cover*.jpg` files in `.github` and the other twelve files in `site/assets`. Fonts and rasterization can differ by operating system. Then run `npm run site` using the [site build instructions](../../docs/guide.md).

若修改了原始数据、案例或演示网址，请同步更新标题、配文与实测说明。二维码缩小校验使用软件解码，未覆盖手机相机与各平台的二次压缩。
