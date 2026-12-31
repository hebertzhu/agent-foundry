import { esc, tr as t, en, icon, language, relative } from '../shared/ui.mjs'
import { colors, photo, variants, items, categories } from './goods.mjs'

export const say = (s) => s[+en]
export const price = (n) => '¥' + (n / 100).toFixed(n % 100 ? 2 : 0)
export const itemBy = (id) => items.find((p) => p.id === id)
export const details = (sku) => {
  const v = variants.find((x) => x.sku === sku),
    p = itemBy(v.item)
  return { p, color: v.color, name: say(p.title) + ' · ' + say(colors[v.color]), src: photo(v.item, v.color) }
}
export const action = (doIt, label, kind, id = '', attrs = '') =>
  `<button data-do="${doIt}" class="${kind}" data-id="${id}" ${attrs}>${label}</button>`
export function main(shared) {
  return `<header>
 <a class="back-link" href="${relative('../') + '#supply'}" aria-label="${t('回到作品集', 'All works')}">${icon('back',19)}</a>
 <a class="wordmark" href="./${en ? '?lang=en' : ''}"><svg viewBox="0 0 56 35" width="54" height="34" aria-hidden="true"><path fill="currentColor" d="M0 23 16 2l7 9-6 8-1-2-5 6h5L33 1l19 24H39L33 16l-7 9H0Zm0 4q8 0 13 1t13-1q9-2 16 0t13 0v6q-6 2-13 0t-16 0q-8 2-13 1T0 33Z"/></svg><span>SHORE<span>LINE</span></span></a>
 <nav><a href="#section">${t('全部装备', 'Shop')}</a><button data-do="orders">${t('我的订单', 'Orders')}</button><a href="${relative('../') + '#supply'}">${t('作品集', 'All works')} ${icon('diagonal', 14)}</a></nav>
 <div class="tools">${language()}${action('find', icon('search', 22), 'find', '', 'aria-label="' + t('搜索装备', 'Search gear') + '"')}${action('cart', icon('bag', 22) + '<span id="qty">0</span>', 'cart', '', 'aria-label="' + t('购物袋', 'Shopping bag') + '"')}</div>
 </header>
 <main>
 <div class="banner">
 <picture><source media="(max-width:680px)" srcset="assets/set.webp"><img alt="${t('营地灯、望远镜、水瓶和收纳箱', 'Lantern, binoculars, flask and equipment case')}" src="assets/shore.webp" fetchpriority="high"></picture>
 <div class="poster"><p class="mono"><i></i>FIELD COLLECTION &nbsp; / &nbsp; 01</p><h1>${t('岸线装备', 'Shoreline')}<br><span>${t('周末去野。', 'Go outside.')}</span></h1><p>${t('从清晨的一杯咖啡，到入夜的一盏灯。', 'For first light, last light and all the hours between.')}</p>
 <a href="#section" class="solid">${t('挑选装备', 'Shop the collection')} ${icon('arrow')}</a></div>
 </div>
 <div class="strip"><span>${icon('check', 17)} ${t('试购体验，无需付款', 'Test orders · No payments')}</span><span>${t('满 ¥300 免标准运费', 'Free ground shipping at ¥300')}</span>
 ${action('offer', t('满 ¥150 享九折', '10% off from ¥150') + ' <b>COAST10</b> ' + icon('plus', 15), 'offer')}</div>
 <section id="section">
 <div class="section-title"><div><p class="mono">01 — 08</p><h2>${t('挑装备', 'The collection')}</h2></div>
 <div class="query-tools"><label class="search">${icon('search', 18)}<input type="search" id="find" placeholder="${t('搜商品、用途或颜色', 'Find gear or colors')}" aria-label="${t('搜索装备', 'Search gear')}"></label>
 <select id="sort" aria-label="${t('排序', 'Sort')}"><option value="original">${t('精选顺序', 'Featured')}</option><option value="low">${t('价格从低到高', 'Price ↑')}</option><option value="high">${t('价格从高到低', 'Price ↓')}</option><option value="light">${t('重量从轻到重', 'Lightest')}</option></select></div></div>
 <div class="filters"><div class="categories">${[['all', ['全部', 'All']], ...Object.entries(categories)].map(([k, v]) => action('category', say(v), 'filter', k)).join('')}</div>
 <div class="filters-end">${action('saved', icon('heart', 16) + ' ' + t('收藏', 'Saved') + ' <span id="saved-n"></span>', 'saved')}<label><input id="available" type="checkbox">${t('只看现货', 'In stock')}</label></div></div>
 <p id="found" role="status" class="sr"></p><div id="items"></div>
 </section></main>
 <footer><a href="${relative('../') + '#supply'}">${icon('back', 17)} Arcbolt</a><span id="storage">${shared ? t('本机共享库存 · 测试订单', 'Shared local inventory · Test orders') : t('库存和订单仅保存在此浏览器', 'Inventory and orders stay in this browser')}</span><a href="https://github.com/hebertzhu/arcbolt/tree/main/examples/supply">${t('源码', 'Source')} ${icon('diagonal', 15)}</a></footer>
 <aside id="tray" hidden></aside>
 <div id="notice" role="status" hidden></div><dialog aria-labelledby="dialog-title"></dialog>`
}

function swatches(p, color) {
  return `<div class="swatches">${p.colors.map((k) => action('color', '<span class="sr">' + say(colors[k]) + '</span>', 'sample', p.id, 'data-color="' + k + '" title="' + say(colors[k]) + '" aria-pressed="' + (k === color) + '" style="--tone:' + colors[k][2] + '"')).join('')}</div>`
}
function heading(p, c) {
  return `<div class="tag"><span class="mono">${p.line}</span><span>${c.stock ? (c.stock <= 2 ? t('仅剩 ' + c.stock + ' 件', 'Only ' + c.stock + ' left') : '') : t('已售罄', 'Sold out')}</span></div>`
}
export function buy(p, c, short) {
  return action(
    'add',
    short ? icon('plus', 20) : t('加入购物袋', 'Add to bag') + ' · ' + price(p.price),
    short ? 'round' : 'solid',
    c.sku,
    `aria-label="${c.stock ? t('加入购物袋', 'Add to bag') + ' · ' + say(p.title) : t('已售罄', 'Sold out')}" ${c.stock ? '' : 'disabled'}`,
  )
}
export function tile(p, c, b) {
  const saved = b.likes.includes(p.id),
    chosen = b.compare.includes(p.id)
  return `<article data-sku="${c.sku}">
 <div class="picture">
 ${action('product', `<img src="${photo(p.id, c.color)}" loading="lazy" alt="${say(p.title)} · ${say(colors[c.color])}">`, 'open', p.id)}
 ${action('like', icon('heart', 19, saved), 'heart', p.id, `aria-label="${t('收藏', 'Save')} ${say(p.title)}" aria-pressed="${saved}"`)}
 ${chosen ? '<b class="flag">' + t('对比中', 'Comparing') + '</b>' : ''}</div>
 <div class="info">${heading(p, c)}<h3>${action('product', say(p.title), 'product', p.id)}</h3>
 <div class="buy"><strong>${price(p.price)}</strong>${buy(p, c, true)}</div>
 <div class="choices">${swatches(p, c.color)}${action('compare', (chosen ? icon('check', 15) : icon('plus', 15)) + t('对比', 'Compare'), 'contrast', p.id, `aria-pressed="${chosen}" aria-label="${t('对比', 'Compare')} ${say(p.title)}"`)}</div></div>
 </article>`
}
export function product(p, c, b) {
  return `<div class="feature">
  <div class="photo"><img src="${photo(p.id, c.color)}" alt="${say(colors[c.color])} · ${say(p.title)}"></div>
  <div class="spec">${heading(p, c)}
  <h2 id="dialog-title">${say(p.title)}</h2>
  <strong>${price(p.price)}</strong>
  <p>${say(p.about)}</p>
  ${p.id === 'vela' ? `<a class="link" href="${relative('../radio/')}">${t('动手拆开这台收音机', 'Explore it in 3D')} ${icon('diagonal', 16)}</a>` : ''}
  <ul><li>${t('重量', 'Weight')}<span>${p.weight} g</span></li><li>${t('规格', 'Size')}<span>${p.size}</span></li><li>${t('材质', 'Material')}<span>${say(p.material)}</span></li></ul>
  <div class="choices">${swatches(p, c.color)}<span>${say(colors[c.color])} · ${c.stock} ${t('件', 'available')}</span></div>
  <div class="choose">${buy(p, c, false)}${action('compare', b.compare.includes(p.id) ? t('取消对比', 'Remove') : t('加入对比', 'Compare'), 'outline', p.id)}</div>
 </div></div>`
}
export function comparison(pairs) {
  const title = t('并排对比', 'Compare gear')
  const row = (name, fn) =>
    `<tr><th scope="row">${name}</th>${pairs.map(({ p, c }) => '<td>' + fn(p, c) + '</td>').join('')}</tr>`
  return `<h2 id="dialog-title">${title}</h2><div class="table" tabindex="0" role="region" aria-label="${title}"><table>
 <thead><tr><td></td>${pairs.map(({ p, c }) => `<th scope="col"><img src="${photo(p.id, c.color)}" alt="">${say(p.title)}</th>`).join('')}</tr></thead>
 <tbody>${row(t('价格', 'Price'), (p) => price(p.price))}${row(t('重量', 'Weight'), (p) => p.weight + ' g')}${row(t('规格', 'Size'), (p) => p.size)}${row(t('材质', 'Material'), (p) => say(p.material))}${row(t('颜色', 'Finish'), (p, c) => say(colors[c.color]))}${row(t('库存', 'In stock'), (_, c) => c.stock)}${row(t('选购', 'Shop'), (p, c) => buy(p, c, false))}</tbody></table></div>`
}
export function empty(text) {
  return `<div class="empty"><p>${esc(text)}</p>${action('browse', t('浏览全部装备', 'Browse all gear'), 'solid')}</div>`
}
