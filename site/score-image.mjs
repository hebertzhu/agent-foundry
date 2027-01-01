import { t, fmt } from '../studio/common.mjs'
import codes from './assets/result-codes.json' with { type: 'json' }

function qr(g, link) {
  const [n, data] = codes[link]
  const bits = atob(data)
  // Six pixels per module stays integral at 540 and 360 px.
  const step = Math.floor(270 / (n + 8))
  const width = (n + 8) * step,
    x = 1002 - width,
    y = 1386 - width
  g.fillStyle = '#fff'
  g.fillRect(x, y, width, width)
  g.fillStyle = '#000e25'
  for (let i = 0; i < n * n; i++) {
    if (bits.charCodeAt(i >> 3) & (1 << (i & 7)))
      g.fillRect(x + (4 + (i % n)) * step, y + (4 + Math.floor(i / n)) * step, step, step)
  }
}

// Draw from the same public records as the page. User files and browser
// screenshots never enter this image, including in the offline build.
export async function renderScores({ task, key, title, peer, pairs, total, comparison, link }) {
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1440
  const g = c.getContext('2d')
  if (!g) throw Error('Canvas unavailable')
  const font = (weight, size) => weight + ' ' + size + 'px Inter,Noto,"Microsoft YaHei",sans-serif'
  await Promise.all([450, 650].map((w) => document.fonts.load(font(w, 36), 'Arcbolt 复算实测')))
  const backdrop = g.createLinearGradient(130, 0, 900, 1440)
  backdrop.addColorStop(0, '#050b18')
  backdrop.addColorStop(0.6, '#0a1d3a')
  backdrop.addColorStop(1, '#092a64')
  g.fillStyle = backdrop
  g.fillRect(0, 0, c.width, c.height)
  const blue = '#81bcff',
    dim = '#b4c8e4',
    white = '#fff'
  const type = (text, x, y, size, color = white, weight = 450, width = 920, right = false) => {
    g.fillStyle = color
    g.textAlign = right ? 'right' : 'left'
    g.font = font(weight, size)
    while (g.measureText(text).width > width && size > 20) g.font = font(weight, --size)
    g.fillText(text, x, y, width)
  }
  const line = (y, h = 2, color = '#2a476f', width = 920, x = 80) => {
    g.fillStyle = color
    g.fillRect(x, y, width, h)
  }
  g.save()
  g.translate(76, 61)
  g.scale(1.42, 1.42)
  g.fillStyle = white
  g.fill(new Path2D('M1 41 19 3h10l18 38H36L24 16 12 41Z'))
  g.strokeStyle = '#071225'
  g.lineWidth = 2
  g.lineJoin = 'round'
  g.fillStyle = '#4d99ff'
  const bolt = new Path2D('M29.5 10.5 13.4 30.2h8.1L18.4 42l17.2-19.3h-9Z')
  g.fill(bolt)
  g.stroke(bolt)
  g.restore()
  type('Arcbolt', 158, 113, 54, white, 650)
  type(t('RECORDED RUNS    /    4.0', '真实模型实测    /    4.0'), 1000, 105, 26, blue, 650, 540, true)
  line(158)
  type(t('Can DeepSeek catch up?', 'DeepSeek 能追上吗？'), 76, 265, 79, white, 650)
  type((key === 'reading' ? 'SQuAD 2.0' : 'TAT-QA') + '    /    ' + task.name, 80, 327, 36, blue, 550)
  for (const [i, steps] of pairs.entries()) {
    const y = 421 + i * 300
    type(i ? peer : title, 80, y, 41, white, 650, 755)
    type(t('Correct', '答对题数'), 1000, y, 26, dim, 450, 150, true)
    for (const [j, step] of steps.entries()) {
      const top = y + 70 + 94 * j
      type(task.labels[j], 80, top, 32, white, 550, 302)
      type(
        step.calls == null
          ? t('Included below', '用量与耗时计入下一行')
          : step.calls + t(' calls   ·   ', ' 次调用   ·   ') + fmt(step.medianMs / 1000, 3) + t(' s', ' 秒'),
        405,
        top,
        28,
        dim,
        450,
        365,
      )
      type(step.correct.length + ' / ' + total, 1000, top, 43, j ? blue : white, 650, 229, true)
      line(top + 23, 12, '#203b63')
      line(top + 23, 12, j ? '#519fff' : '#a9bfda', (920 * step.correct.length) / total)
    }
  }
  line(984)
  type(t('Same workflow, same questions', '同样的流程，同一批题'), 80, 1042, 31, white, 650)
  const short = peer.split(' ')[0]
  const { onlyA, onlyB, both, neither } = comparison
  const winners = t(
    'Flash only ' +
      onlyA +
      '    /    ' +
      short +
      ' only ' +
      onlyB +
      '    /    Both ' +
      both +
      '    /    Neither ' +
      neither,
    '仅 Flash 答对 ' +
      onlyA +
      ' 题    /    仅 ' +
      short +
      ' 答对 ' +
      onlyB +
      ' 题    /    都对 ' +
      both +
      ' 题    /    都错 ' +
      neither +
      ' 题',
  )
  type(winners, 80, 1099, 30, blue, 550)
  const units = key === 'reading' ? t('four-question passage', '每段 4 题') : t('question', '每题')
  const limitations = [
    t('Total calls. Median time per ' + units + '.', '调用为整组累计，时间为' + units + '的中位耗时。'),
    peer.startsWith('Codex')
      ? t('One CLI run can make multiple requests.', '本机 Codex 每次启动可能有多次内部请求。')
      : t('Gateway model identity unverified.', '第三方网关提供的型号未经独立核实。'),
    t('Budgets vary. Results cover this sample only.', '调用预算不同，成绩仅限本组样本。'),
  ]
  if (key === 'dual' && title.includes(t('High', '高推理')))
    limitations.push(t('Both formulas agreed on six wrong answers.', 'Flash 有 6 题两份算式一致，仍然答错。'))
  if (key === 'reading' && title.includes(t('High', '高推理')))
    limitations.push(t('12 direct Flash answers were unavailable.', 'Flash 直答有 12 题未取得可用结果。'))
  limitations.forEach((v, i) => type(v, 80, 1177 + 41 * i, 27, dim, 450, 638))
  type(
    t(
      'Scan to compare   ·   github.com/hebertzhu/arcbolt',
      '扫码看原记录   ·   github.com/hebertzhu/arcbolt',
    ),
    80,
    1370,
    26,
    white,
    600,
    638,
  )
  qr(g, link)
  const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('Could not save this chart')
  return blob
}
