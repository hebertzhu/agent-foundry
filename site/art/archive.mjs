import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { stories } from '../stories.mjs'

// Keep videos separate so a reader on a phone can download the set of images
// and UTF-8 caption files without also downloading the films.
export async function socialArchive(out) {
  const files = {}
  const site = 'https://hebertzhu.github.io/arcbolt/'
  for (const zh of [true, false]) {
    const dir = zh ? 'zh/' : 'en/'
    const suffix = zh ? '-zh' : ''
    const localized = stories(zh)
    for (const key of [...localized.map((s) => s.id), 'cover', 'share', 'portrait', 'story']) {
      files[dir + key + '.jpg'] = new Uint8Array(await readFile(join(out, 'assets', key + suffix + '.jpg')))
    }
    for (const story of localized) {
      for (const format of ['short', 'long']) {
        const text = story[format] + '\n\n' + story.target + '\n'
        files[dir + story.id + '-' + format + '.txt'] = strToU8('\ufeff' + text.replaceAll('\n', '\r\n'))
      }
    }
  }
  files['LICENSE.txt'] = strToU8((await readFile(join(out, 'LICENSE'), 'utf8')).replaceAll('\r\n', '\n'))
  files['START-HERE.md'] = strToU8(`# Arcbolt · 推广素材

中文素材在 zh 目录，英文素材在 en 目录。选择一个主题，搭配同名前缀的短文案或长文案。海报上有二维码，配文最后一行也有体验链接。请保留数据来源和实测范围。

- **refund**　5 笔虚构订单，在网页上扣除 900 元退款后，从周报查回原始行。[中文短片](${site}zh/watch/refund/) · [English](${site}watch/refund/)
- **order**　关推理的 Flash 和订单 02，真实模型提交，订单为测试数据。[中文短片](${site}zh/watch/) · [English](${site}watch/)
- **code**　Driftglass 游戏实录。Flash 实现玩法模块，项目维护者负责场景、集成和测试。[中文短片](${site}zh/watch/code/) · [English](${site}watch/code/)
- **budget**　虚构门店的报价试算，浏览器内可直接导出 Excel。[中文短片](${site}zh/watch/budget/) · [English](${site}watch/budget/)

## Images and captions

Each language folder includes four QR posters and two caption lengths per topic. The remaining images are a wide banner (cover), a link preview (share), a 3:4 image (portrait) and a 9:16 image (story).

The films are available separately. [English walkthrough](${site}watch/refund/) · [Edit captions and download videos](${site}press/) · [中文素材页](${site}zh/press/) · [Sources and credits](https://github.com/hebertzhu/arcbolt/tree/main/site/art)

The clips use edited screenshots and packaged gameplay on autopilot. Only the cases shown were tested. They do not establish a product ranking. Check the QR link on the final platform after any cropping or recompression.
`)
  return zipSync(files, { level: 0, mtime: new Date(2027, 0, 1, 0, 0, 0) })
}
