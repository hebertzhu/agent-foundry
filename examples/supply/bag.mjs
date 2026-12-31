import { tr as t, icon, esc, en } from '../shared/ui.mjs'
import { methods, points } from './goods.mjs'
import { quote } from './model.mjs'
import { price, say, action, empty, details } from './showroom.mjs'

function row(label, value, cls = '') {
  return `<div class="row ${cls}"><span>${label}</span><strong>${value}</strong></div>`
}
function summary(q) {
  return `<div class="sum">${row(t('商品小计', 'Subtotal'), price(q.subtotal))}
 ${q.discount ? row(t('优惠', 'Discount'), '−' + price(q.discount), 'highlight') : ''}
 ${row(t('配送', 'Delivery'), q.shipping ? price(q.shipping) : t('免费', 'Free'))}
 ${row(t('合计', 'Total'), price(q.total), 'total')}</div>`
}
function item(line, catalog) {
  const { p, src, name } = details(line.sku)
  const c = catalog?.find((x) => x.sku === line.sku)
  const q = t('件', 'items')
  return `<div class="line"><div class="thumb"><img src="${src}" alt=""></div>
 <div><h3>${name}</h3><span>${price(p.price)} × ${line.qty} ${q}</span>
 ${
   c
     ? `<div class="count">
 ${action('less', icon('minus', 15), '', line.sku, `aria-label="${t('减少', 'Fewer')} ${name}"`)}
 <b>${line.qty}</b>
 ${action('more', icon('plus', 15), '', line.sku, `aria-label="${t('增加', 'More')} ${name}" ${line.qty >= Math.min(20, c.stock) ? 'disabled' : ''}`)}
 </div>`
     : ''
 }</div><div><strong>${price(line.total)}</strong>${c ? action('drop', t('移除', 'Remove'), 'text', line.sku) : ''}</div></div>`
}
export function bag(b, catalog) {
  const title = `<h2 id="dialog-title">${t('购物袋', 'Shopping bag')}</h2>`
  if (!b.lines.length) return title + empty(t('购物袋还是空的。', 'Your bag is empty.'))
  const q = quote(catalog, b.lines, b.method, b.code)
  const free = q.subtotal >= 30000
  const options = (data, picked) =>
    Object.entries(data)
      .map(([id, v]) => `<option value="${id}" ${id === picked ? 'selected' : ''}>${say(v)}</option>`)
      .join('')
  return `${title}
 <div class="remind">${free ? t('已享标准配送免运费', 'Free ground shipping unlocked') : t('再选 ' + price(30000 - q.subtotal) + ' 免标准运费', price(30000 - q.subtotal) + ' away from free ground shipping')}</div>
 <div class="lines">${q.lines.map((v) => item(v, catalog)).join('')}</div>
 <div class="pair">
 <label>${t('配送方式', 'Delivery')}<select id="method">${options(methods, b.method)}</select></label>
 <label>${t('模拟收货站', 'Test destination')}<select id="point">${options(points, b.point)}</select></label>
 </div>
 <small>${say(methods[b.method].slice(2))}</small>
 <form id="coupon"><label for="code">${t('优惠码', 'Promo code')}</label>
 <div><input id="code" name="code" value="${b.code}" autocomplete="off" placeholder="COAST10" maxlength="32" ${b.code ? 'readonly' : ''}><button class="outline" type="submit">${b.code ? t('移除', 'Remove') : t('应用', 'Apply')}</button></div></form>
 <small>${t('满 ¥150 输入 COAST10 享九折，最高减 ¥80。', 'Use COAST10 at ¥150 for 10% off, up to ¥80.')}</small>
 ${summary(q)}
 ${action('checkout', t('提交测试订单', 'Place test order') + ' · ' + price(q.total), 'solid wide')}
 <small class="legal">${t('只模拟下单，不会收款或寄送商品。', 'Simulated order. No charge or shipment.')}</small>`
}

export function orders(data, selected = '', cancelling = '') {
  return (
    `<h2 id="dialog-title">${selected ? t('订单已生成', 'Order placed') : t('我的订单', 'My orders')}</h2>
 <p class="remind">${t('测试订单，无实际扣款或发货。', 'Test orders only. No charge or shipment.')}</p>` +
    (data.length
      ? data
          .toSorted((a, b) => Number(b.id === selected) - Number(a.id === selected))
          .map((o) => {
            const when = new Date(o.stamp).toLocaleString(en ? 'en-GB' : 'zh-CN', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })
            const active = o.status === 'placed'
            return `<section class="ticket">
  <div class="row"><span class="mono">#${esc(o.id.slice(0, 8).toUpperCase())}</span><b>${active ? t('已下单', 'Placed') : t('已取消', 'Cancelled')}</b></div>
  <small>${esc(when)} · ${say(methods[o.method])} · ${say(points[o.point])}</small>
  <div class="lines">${o.lines.map((line) => item(line)).join('')}</div>
  ${summary(o)}
  ${active ? (cancelling === o.id ? `<p>${t('确认取消并归还库存？', 'Cancel and return these items to stock?')}</p><div class="controls">${action('keep', t('保留订单', 'Keep order'), 'outline')}${action('confirm', t('确认取消', 'Confirm cancellation'), 'solid', o.id)}</div>` : action('cancel', t('取消订单', 'Cancel order'), 'text', o.id)) : ''}
 </section>`
          })
          .join('')
      : empty(t('这里会显示你提交的订单。', 'Your orders will appear here.')))
  )
}
