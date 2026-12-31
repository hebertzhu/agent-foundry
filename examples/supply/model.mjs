const MAX_QTY = 20
const METHODS = ['standard', 'express', 'pickup']
const POINTS = ['A', 'B', 'C']
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function indexCatalog(catalog) {
  if (!Array.isArray(catalog)) {
    throw new Error('Invalid catalog: expected array')
  }
  const map = new Map()
  for (const product of catalog) {
    if (!isPlainObject(product)) {
      throw new Error('Invalid catalog product')
    }
    const { sku, price, stock } = product
    if (typeof sku !== 'string' || sku.length === 0) {
      throw new Error('Invalid catalog sku')
    }
    if (map.has(sku)) {
      throw new Error(`Duplicate catalog sku: ${sku}`)
    }
    if (typeof price !== 'number' || !Number.isSafeInteger(price) || price < 0) {
      throw new Error(`Invalid price for sku ${sku}`)
    }
    if (typeof stock !== 'number' || !Number.isSafeInteger(stock) || stock < 0) {
      throw new Error(`Invalid stock for sku ${sku}`)
    }
    map.set(sku, { price, stock })
  }
  return map
}

function validateLines(catalogMap, lines) {
  if (!Array.isArray(lines)) {
    throw new Error('Invalid lines: expected array')
  }
  const seen = new Set()
  const normalized = []
  for (const line of lines) {
    if (!isPlainObject(line)) {
      throw new Error('Invalid cart line')
    }
    const { sku, qty } = line
    if (typeof sku !== 'string' || !catalogMap.has(sku)) {
      throw new Error(`Unknown product: ${String(sku)}`)
    }
    if (seen.has(sku)) {
      throw new Error(`Duplicate line for sku: ${sku}`)
    }
    seen.add(sku)
    if (typeof qty !== 'number' || !Number.isSafeInteger(qty) || qty < 1) {
      throw new Error(`Invalid quantity for sku: ${sku}`)
    }
    const { price, stock } = catalogMap.get(sku)
    if (qty > MAX_QTY) {
      throw new Error(`Quantity exceeds maximum for sku: ${sku}`)
    }
    if (qty > stock) {
      throw new Error(`Insufficient stock for sku: ${sku}`)
    }
    normalized.push({ sku, qty, price })
  }
  return normalized
}

function normalizeCoupon(code) {
  if (code === undefined || code === null) {
    return ''
  }
  if (typeof code !== 'string') {
    throw new Error('Invalid coupon code')
  }
  return code.trim().toUpperCase()
}

function computeQuote(validatedLines, method, code) {
  if (!METHODS.includes(method)) {
    throw new Error(`Invalid method: ${String(method)}`)
  }
  const normalizedCode = normalizeCoupon(code)
  const lines = validatedLines.map(({ sku, qty, price }) => {
    const total = safeTotal(price * qty, 'Line total')
    return { sku, qty, price, total }
  })
  let subtotal = 0
  for (const line of lines) {
    subtotal = safeTotal(subtotal + line.total, 'Subtotal')
  }
  let discount = 0
  if (normalizedCode !== '') {
    if (normalizedCode === 'COAST10') {
      if (subtotal >= 15000) {
        // Round half up, and cap before arithmetic on unusually large amounts.
        discount = Math.floor((Math.min(subtotal, 80000) + 5) / 10)
      } else {
        throw new Error('Coupon not eligible: COAST10')
      }
    } else {
      throw new Error(`Unknown coupon code: ${normalizedCode}`)
    }
  }
  const afterDiscount = safeTotal(subtotal - discount, 'Net subtotal')
  let shipping = 0
  if (lines.length > 0) {
    if (method === 'standard') {
      shipping = subtotal >= 30000 ? 0 : 1200
    } else if (method === 'express') {
      shipping = 2600
    } else if (method === 'pickup') {
      shipping = 0
    }
  }
  const total = safeTotal(afterDiscount + shipping, 'Total')
  return { lines, subtotal, discount, shipping, total }
}

function safeTotal(value, label) {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${label} exceeds safe integer range`)
  }
  return value
}

export function adjust(catalog, lines, sku, delta) {
  const catalogMap = indexCatalog(catalog)
  const current = validateLines(catalogMap, lines)
  if (typeof delta !== 'number' || !Number.isSafeInteger(delta) || delta === 0) {
    throw new Error('Invalid delta: expected nonzero integer')
  }
  if (typeof sku !== 'string' || !catalogMap.has(sku)) {
    throw new Error(`Unknown product: ${String(sku)}`)
  }
  const { stock } = catalogMap.get(sku)
  const existing = current.find((line) => line.sku === sku)
  const nextQty = existing ? existing.qty + delta : delta
  if (nextQty < 0) {
    throw new Error(`Cannot reduce below zero for sku: ${sku}`)
  }
  if (nextQty > stock) {
    throw new Error(`Insufficient stock for sku: ${sku}`)
  }
  if (nextQty > MAX_QTY) {
    throw new Error(`Quantity exceeds maximum for sku: ${sku}`)
  }
  const result = []
  let placed = false
  for (const line of current) {
    if (line.sku === sku) {
      placed = true
      if (nextQty > 0) {
        result.push({ sku, qty: nextQty })
      }
    } else {
      result.push({ sku: line.sku, qty: line.qty })
    }
  }
  if (!placed && nextQty > 0) {
    result.push({ sku, qty: nextQty })
  }
  return result
}
export function quote(catalog, lines, method = 'standard', code = '') {
  const catalogMap = indexCatalog(catalog)
  const validated = validateLines(catalogMap, lines)
  return computeQuote(validated, method, code)
}
export function inventory(catalog, orders) {
  const catalogMap = indexCatalog(catalog)
  if (!Array.isArray(orders)) {
    throw new Error('Invalid orders: expected array')
  }
  const reserved = new Map()
  for (const order of orders) {
    if (!isPlainObject(order)) {
      throw new Error('Invalid order')
    }
    if (order.status !== 'placed') {
      continue
    }
    const rawLines = order.lines
    if (!Array.isArray(rawLines)) {
      throw new Error('Invalid order lines')
    }
    for (const line of rawLines) {
      if (!isPlainObject(line)) {
        throw new Error('Invalid order line')
      }
      const { sku, qty } = line
      if (typeof sku !== 'string' || !catalogMap.has(sku)) {
        throw new Error(`Unknown product in order: ${String(sku)}`)
      }
      if (typeof qty !== 'number' || !Number.isSafeInteger(qty) || qty < 1) {
        throw new Error(`Invalid order quantity for sku: ${sku}`)
      }
      reserved.set(sku, (reserved.get(sku) || 0) + qty)
    }
  }
  return catalog.map((product) => {
    const { stock } = catalogMap.get(product.sku)
    const used = reserved.get(product.sku) || 0
    const available = stock - used
    if (available < 0) {
      throw new Error(`Orders exceed stock for sku: ${product.sku}`)
    }
    return { ...product, stock: available }
  })
}

function sameLineSet(a, b) {
  if (a.length !== b.length) {
    return false
  }
  const left = [...a].sort((x, y) => (x.sku < y.sku ? -1 : x.sku > y.sku ? 1 : 0))
  const right = [...b].sort((x, y) => (x.sku < y.sku ? -1 : x.sku > y.sku ? 1 : 0))
  for (let i = 0; i < left.length; i += 1) {
    if (left[i].sku !== right[i].sku || left[i].qty !== right[i].qty) {
      return false
    }
  }
  return true
}
export function place(catalog, orders, actor, request, stamp) {
  const catalogMap = indexCatalog(catalog)
  if (!Array.isArray(orders)) {
    throw new Error('Invalid orders: expected array')
  }
  if (typeof actor !== 'string' || !ID_RE.test(actor) || !Number.isSafeInteger(stamp) || stamp < 0) {
    throw new Error('Invalid actor or timestamp')
  }
  if (!isPlainObject(request)) {
    throw new Error('Invalid request')
  }
  const { id, lines, method, code, point } = request
  if (typeof id !== 'string' || !ID_RE.test(id)) {
    throw new Error('Invalid order id')
  }
  if (typeof method !== 'string' || !METHODS.includes(method)) {
    throw new Error('Invalid method')
  }
  const normalizedCode = normalizeCoupon(code)
  if (!POINTS.includes(point)) {
    throw new Error('Invalid point')
  }
  if (!Array.isArray(lines) || lines.length === 0) throw new Error('Empty order')
  // Validate against original stock before checking idempotency. A retry may reference
  // an item whose remaining stock is now zero.
  const requestLines = validateLines(catalogMap, lines)

  const existingIndex = orders.findIndex((order) => isPlainObject(order) && order.id === id)
  if (existingIndex !== -1) {
    const existing = orders[existingIndex]
    const existingLines = Array.isArray(existing.lines)
      ? existing.lines.map((line) => ({ sku: line.sku, qty: line.qty }))
      : []
    const sameOwner = existing.actor === actor
    const samePoint = existing.point === point
    const sameMethod = existing.method === method
    const sameCode = normalizeCoupon(existing.code) === normalizedCode
    if (sameOwner && samePoint && sameMethod && sameCode && sameLineSet(existingLines, requestLines)) {
      return orders.map((order) => (isPlainObject(order) ? { ...order } : order))
    }
    throw new Error(`Order id already exists: ${id}`)
  }

  // Available stock subtracts all active (placed) orders.
  const availableMap = indexCatalog(inventory(catalog, orders))
  const validated = validateLines(availableMap, requestLines)
  const quoted = computeQuote(validated, method, normalizedCode)
  const order = {
    id,
    actor,
    method,
    code: normalizedCode,
    point,
    stamp,
    status: 'placed',
    ...quoted,
  }
  return [order, ...orders.map((entry) => (isPlainObject(entry) ? { ...entry } : entry))]
}
export function cancel(orders, actor, id) {
  if (!Array.isArray(orders)) {
    throw new Error('Invalid orders: expected array')
  }
  if (typeof actor !== 'string' || actor.length === 0) {
    throw new Error('Invalid actor')
  }
  if (typeof id !== 'string' || id.length === 0) {
    throw new Error('Invalid order id')
  }
  const index = orders.findIndex((order) => isPlainObject(order) && order.id === id)
  if (index === -1) {
    throw new Error(`Order not found: ${id}`)
  }
  const target = orders[index]
  if (target.actor !== actor) {
    throw new Error("Cannot cancel another actor's order")
  }
  if (target.status !== 'placed') {
    throw new Error('Order is not active')
  }
  return orders.map((order, i) =>
    i === index ? { ...order, status: 'cancelled' } : isPlainObject(order) ? { ...order } : order,
  )
}
