import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { stories } from '../stories.mjs'

// Keep videos separate so a reader on a phone can download the set of images
// and UTF-8 caption files without also downloading the three films.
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

- **sales**　门店漏报练习，使用虚构数据。[中文竖屏短片](${site}zh/watch/)
- **code**　Codex 在 Windows 上修复 indent-string。15 项上游测试中，原版 1 项失败，修复后全部通过。[中文横屏短片](${site}zh/watch/code/)
- **nature**　按物种核对企鹅样本的平均体重。数据来自 Palmer Station LTER 及 palmerpenguins，采用 CC0。[数据说明](https://github.com/hebertzhu/arcbolt/blob/main/docs/product/datasets.md#attribution)

## Images and captions

Each language folder includes three QR posters and two caption lengths per topic. The remaining images are a wide banner (cover), a link preview (share), a 3:4 image (portrait) and a 9:16 image (story).

The films are available separately. [English walkthrough](${site}watch/) · [Edit captions and download videos](${site}press/) · [中文素材页](${site}zh/press/) · [Sources and credits](https://github.com/hebertzhu/arcbolt/tree/main/site/art)

The clips use edited screenshots. Only the cases shown were tested. They do not establish a product ranking. Check the QR link on the final platform after any cropping or recompression.
`)
  return zipSync(files, { level: 0, mtime: new Date(2026, 11, 31, 0, 0, 0) })
}
