import { inventory, place, cancel } from './model.mjs'
import { variants } from './goods.mjs'
export const initial = () => ({ orders: [] })
export function apply(state, actor, event, meta) {
  if (event.type === 'cancel') return { orders: cancel(state.orders, actor, event.id) }
  if (event.type !== 'order' || !Array.isArray(event.lines) || event.lines.length > variants.length)
    throw Error('Invalid order')
  if (state.orders.length >= 2500 && !state.orders.some((o) => o.id === event.id)) throw Error('Order limit')
  return { orders: place(variants, state.orders, actor, event, meta.stamp) }
}
export function view(state, actor) {
  return {
    catalog: inventory(variants, state.orders),
    orders: state.orders.filter((order) => order.actor === actor),
  }
}
