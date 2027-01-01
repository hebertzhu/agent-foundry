import { $, $$, tr as t, icon, listen } from '../shared/ui.mjs'
import { read, save, shared, connect, isVolatile } from '../shared/storage.mjs'
import * as state from './state.mjs'
import { main, action, tile, product, comparison, empty, itemBy } from './showroom.mjs'
import { items, variants, colors, categories, methods, points } from './goods.mjs'
import { quote, adjust } from './model.mjs'
import { bag, orders } from './bag.mjs'

document.title = t('岸线装备 · 野外用品商店', 'Shoreline · Field gear')
const root = $('#app')
root.innerHTML = main(shared)
const dialog = $('dialog'),
  notice = $('#notice')
const closeButton = action('close', icon('close'), 'close', '', 'aria-label="' + t('关闭', 'Close') + '"')
const session = await connect('supply', state)
let data = { catalog: variants, orders: [] },
  pending = false,
  offline = true,
  content = '',
  confirmId = '',
  revision = 0,
  selected = '',
  timeout
const cleanIds = (v) => (Array.isArray(v) ? [...new Set(v.filter((k) => itemBy(k)))] : [])
const value = read('bag', {}) ?? {}
const b = {
  lines: Array.isArray(value.lines) ? value.lines : [],
  method: Object.hasOwn(methods, value.method) ? value.method : 'standard',
  point: Object.hasOwn(points, value.point) ? value.point : 'A',
  code: value.code === 'COAST10' ? 'COAST10' : '',
  likes: cleanIds(value.likes),
  compare: cleanIds(value.compare).slice(0, 3),
  id: typeof value.id === 'string' && /^[a-f0-9-]{36}$/.test(value.id) ? value.id : crypto.randomUUID(),
  picks: Object.fromEntries(
    items.map((p) => [p.id, p.colors.includes(value.picks?.[p.id]) ? value.picks[p.id] : p.colors[0]]),
  ),
}
const filter = { category: 'all', likes: false }
function current(p) {
  return data.catalog.find((v) => v.item === p.id && v.color === b.picks[p.id])
}
function store(changed = false) {
  if (changed) b.id = crypto.randomUUID()
  save('bag', b)
  $('#qty').textContent = b.lines.reduce((n, line) => n + line.qty, 0)
  $('#saved-n').textContent = b.likes.length
  if (isVolatile())
    $('#storage').textContent = t(
      '浏览器限制了存储。请在本页完成试购。',
      'Storage unavailable. Finish your test in this tab.',
    )
}
function feedback(text) {
  const dest = dialog.open ? $('#info') : notice
  if (!dest) return
  dest.textContent = text
  dest.hidden = false
  clearTimeout(timeout)
  timeout = setTimeout(() => {
    dest.hidden = true
  }, 4200)
}
function normalize() {
  const fixed = []
  let changed = false
  for (const line of b.lines) {
    const v = data.catalog.find((p) => p.sku === line?.sku)
    if (
      !v?.stock ||
      !Number.isSafeInteger(line?.qty) ||
      line.qty < 1 ||
      fixed.some((x) => x.sku === line.sku)
    ) {
      changed = true
      continue
    }
    const qty = Math.min(line.qty, v.stock, 20)
    if (line.qty !== qty) changed = true
    fixed.push({ sku: line.sku, qty })
  }
  b.lines = fixed
  let cleared = false
  try {
    quote(data.catalog, b.lines, b.method, b.code)
  } catch {
    b.code = ''
    cleared = true
  }
  store(changed || cleared)
  return changed
    ? t(
        '库存有变，已更新数量。请核对后再下单。',
        'Inventory changed. Review the new quantities before ordering.',
      )
    : cleared
      ? t('未达到使用门槛，已移除优惠码。', 'Coupon removed. The minimum is ¥150.')
      : ''
}
function keepFocus(fn) {
  const before = document.activeElement
  const area = before?.closest('article')?.dataset.sku?.split('-')[0]
  const d = before?.dataset
  fn()
  if (before?.isConnected) return
  const within = dialog.open ? dialog : document
  if (before?.id) {
    const node = document.getElementById(before.id)
    if (node) {
      node.focus({ preventScroll: true })
      return
    }
  }
  const same = $$('[data-do]', within).find(
    (el) =>
      d &&
      el.dataset.do === d.do &&
      el.dataset.id === d.id &&
      el.dataset.color === d.color &&
      (!area || el.closest('article')?.dataset.sku.startsWith(area + '-')),
  )
  if (same && !same.disabled) same.focus({ preventScroll: true })
  else if (dialog.open) $('.close', dialog)?.focus({ preventScroll: true })
}
function render() {
  const term = $('#find').value.trim().toLowerCase()
  const available = $('#available').checked
  const rank = $('#sort').value
  let list = items.filter(
    (p) =>
      (filter.category === 'all' || filter.category === p.category) &&
      (!filter.likes || b.likes.includes(p.id)) &&
      (!available || current(p).stock > 0) &&
      [
        p.line,
        ...p.title,
        ...p.about,
        ...categories[p.category],
        ...p.colors.flatMap((c) => colors[c].slice(0, 2)),
      ]
        .join(' ')
        .toLowerCase()
        .includes(term),
  )
  if (rank !== 'original')
    list.sort((a, b) =>
      rank === 'low' ? a.price - b.price : rank === 'light' ? a.weight - b.weight : b.price - a.price,
    )
  $('#items').innerHTML =
    list.map((p) => tile(p, current(p), b)).join('') ||
    empty(t('没有找到符合条件的装备。', 'No matching gear.'))
  $('#found').textContent = t('找到 ' + list.length + ' 款', list.length + ' items')
  for (const target of $$('.filter'))
    target.setAttribute('aria-pressed', String(target.dataset.id === filter.category))
  $('.saved').setAttribute('aria-pressed', String(filter.likes))
  const compare = $('#tray')
  compare.hidden = !b.compare.length
  compare.innerHTML =
    action('reset', icon('close', 16), 'clear', '', 'aria-label="' + t('清空对比', 'Clear compare') + '"') +
    '<span>' +
    b.compare.map((k) => itemBy(k).line).join(' · ') +
    '</span>' +
    action('table', t('查看对比', 'Compare') + ' (' + b.compare.length + '/3)', 'solid')
}
function draw() {
  if (!content) return
  let inner,
    kind = 'drawer'
  if (content === 'cart') inner = bag(b, data.catalog)
  else if (content === 'orders') inner = orders(data.orders, selected, confirmId)
  else if (content === 'table') {
    kind = 'compare'
    inner = comparison(b.compare.map((k) => ({ p: itemBy(k), c: current(itemBy(k)) })))
  } else {
    kind = 'detail'
    const p = itemBy(content)
    inner = product(p, current(p), b)
  }
  dialog.className = kind
  const top = dialog.scrollTop
  // A stock refresh can land between typing a coupon and applying it.
  // Preserve only the unsent text. An applied or removed code comes from the quote.
  const draft = content === 'cart' && dialog.open && !b.code && $('#code:not([readonly])', dialog)
  const input = draft && { value: draft.value, start: draft.selectionStart, end: draft.selectionEnd }
  dialog.innerHTML = closeButton + inner + '<div id="info" role="status" hidden></div>'
  const field = input && $('#code', dialog)
  if (field) {
    field.value = input.value
    field.setSelectionRange(input.start, input.end)
  }
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = top
}
function show(key) {
  confirmId = ''
  if (key !== 'orders') selected = ''
  content = key
  draw()
  dialog.scrollTop = 0
  $('.close', dialog).focus({ preventScroll: true })
}
function dismiss() {
  dialog.close()
  content = ''
  selected = ''
  confirmId = ''
}
function repaint() {
  keepFocus(() => {
    render()
    draw()
  })
}
function edit() {
  const warning = normalize()
  store(true)
  repaint()
  if (warning) feedback(warning)
}
function request(action, id) {
  if (action === 'checkout') {
    if (!b.lines.length) throw Error('Empty')
    return { type: 'order', id: b.id, lines: b.lines, point: b.point, method: b.method, code: b.code }
  }
  return { type: 'cancel', id }
}
async function execute(action, id) {
  if (pending) return
  pending = true
  revision++
  const buttons = $$('button,select,input', dialog).filter((b) => !b.disabled)
  buttons.forEach((b) => (b.disabled = true))
  const attempt = action === 'checkout' ? b.id : id
  try {
    data = await session.send(request(action, id))
    offline = false
    if (action === 'checkout') {
      selected = attempt
      b.lines = []
      b.code = ''
      store(true)
    } else selected = ''
    render()
    show('orders')
    if (action === 'confirm') feedback(t('已取消，库存已归还。', 'Cancelled. Stock restored.'))
  } catch {
    await refresh(true)
    const receipt = !offline && data.orders.find((o) => o.id === attempt)
    if (receipt && (action === 'checkout' || receipt.status === 'cancelled')) {
      selected = action === 'checkout' && receipt.status === 'placed' ? attempt : ''
      show('orders')
      feedback(t('已从记录确认订单状态，无需再次提交。', 'Order status recovered. No need to submit again.'))
      return
    }
    feedback(
      offline
        ? t(
            '连接中断。请恢复后查看订单，再重试。',
            'Connection lost. Reconnect and check your orders before retrying.',
          )
        : t('库存或订单有变，请检查后重试。', 'Stock or order changed. Please review.'),
    )
  } finally {
    pending = false
    buttons.forEach((b) => (b.disabled = false))
  }
}
async function refresh(force = false) {
  if (pending && !force) return
  const current = ++revision
  try {
    const dataNext = await session.send()
    if (current !== revision) return
    data = dataNext
    const acknowledged = b.lines.length && data.orders.find((v) => v.id === b.id)
    if (acknowledged) {
      b.lines = []
      b.code = ''
      store(true)
    }
    offline = false
    const note = normalize()
    repaint()
    if (note || acknowledged)
      feedback(note || t('已找到这个订单，无需重复提交。', 'Order found. No need to resubmit.'))
  } catch {
    if (current !== revision) return
    offline = true
    normalize()
    repaint()
    feedback(
      t('暂时无法获取库存，结账前会再核对。', 'Inventory unavailable. It will be checked at checkout.'),
    )
  }
}

function toggle(list, id) {
  if (list.includes(id)) list.splice(list.indexOf(id), 1)
  else list.push(id)
}
listen(root, async (op, target) => {
  if (pending) return
  const { id, color } = target.dataset
  switch (op) {
    case 'find':
      $('#find').focus()
      $('#section').scrollIntoView()
      return
    case 'offer':
      feedback(
        t(
          '结账时输入 COAST10，满 ¥150 减 10%，最高减 ¥80。',
          'Enter COAST10 at checkout. 10% off from ¥150, up to ¥80.',
        ),
      )
      return
    case 'close':
      dismiss()
      return
    case 'browse':
      dismiss()
      filter.category = 'all'
      filter.likes = false
      $('#find').value = ''
      $('#available').checked = false
      $('#section').scrollIntoView()
      break
    case 'category':
      filter.category = id
      break
    case 'saved':
      filter.likes = !filter.likes
      break
    case 'like':
      toggle(b.likes, id)
      break
    case 'reset':
      b.compare = []
      break
    case 'product':
      show(id)
      return
    case 'table':
      show('table')
      return
    case 'cart':
    case 'orders':
      if (op === 'orders') selected = ''
      show(op)
      await refresh()
      return
    case 'color':
      b.picks[id] = color
      break
    case 'compare':
      if (b.compare.length >= 3 && !b.compare.includes(id)) {
        feedback(t('最多对比三款，请先移除一款。', 'Compare up to three items.'))
        return
      }
      toggle(b.compare, id)
      break
    case 'add':
    case 'more':
    case 'less':
    case 'drop':
      try {
        b.lines = adjust(
          data.catalog,
          b.lines,
          id,
          op === 'drop' ? -b.lines.find((x) => x.sku === id).qty : op === 'less' ? -1 : 1,
        )
      } catch {
        feedback(t('已经达到库存或数量上限。', 'No more available.'))
        return
      }
      edit()
      if (op === 'add') {
        if (dialog.open) show('cart')
        feedback(t('已加入购物袋。', 'Added to your bag.'))
      }
      return
    case 'checkout':
    case 'confirm':
      await execute(op, id)
      return
    case 'cancel':
      confirmId = id
      break
    case 'keep':
      confirmId = ''
      break
    default:
      return
  }
  store()
  repaint()
})
$('#find').oninput = render
$('#sort').onchange = render
$('#available').onchange = render
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog || pending) return
  const { top, bottom, left, right } = dialog.getBoundingClientRect()
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
    dismiss()
})
dialog.addEventListener('cancel', (e) => {
  if (pending) e.preventDefault()
  else content = ''
})
dialog.addEventListener('change', (e) => {
  if (e.target.id === 'method' || e.target.id === 'point') {
    b[e.target.id] = e.target.value
    edit()
  }
})
dialog.addEventListener('submit', (e) => {
  e.preventDefault()
  if (e.target.id !== 'coupon' || pending) return
  const code = b.code ? '' : $('#code').value.trim().toUpperCase()
  try {
    quote(data.catalog, b.lines, b.method, code)
    b.code = code
    edit()
    $('#code').focus()
  } catch {
    feedback(t('请检查优惠码，商品需满 ¥150。', 'Check the code and the ¥150 minimum.'))
    $('#code').focus()
  }
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted) refresh()
})
await refresh()
