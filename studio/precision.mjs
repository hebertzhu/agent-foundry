import { countMeasure, validDecimals } from '../src/measurements.mjs'

// Only a full, unambiguous formatting instruction can set a shared precision.
// Changing it never changes which rows are counted, the value or its rank.
const terms = 'zero one two three four five six'.split(' ')
const numerals = '零一二三四五六'
export function displayRequest(request) {
  const choices = new Set()
  let ambiguous = false
  for (const raw of request.split(/[。！？?!，,；;\n]|(?<!\d)\.(?=\s|$)/u)) {
    const clause = raw.trim().toLowerCase()
    if (!/位小数|\bdecimals?\b/.test(clause)) continue
    const instruction =
      /^(?:请)?(?:所有|全部)?(?:结果|数值|数字|数据)?(?:均|都|统一)?(?:保留|显示|四舍五入到|精确到)?\s*([0-9]+|[零一二两三四五六])\s*位小数$/.exec(
        clause,
      ) ||
      /^(?:please )?(?:(?:round|show|display|report|use|keep)(?: (?:all )?(?:values|numbers|results))?(?: to)? )?(\d+|zero|one|two|three|four|five|six) decimal(?:s| places?)?$/.exec(
        clause,
      )
    if (!instruction) {
      if (/位小数|\bdecimals\b|\bdecimal places?\b|\b(?:\d+|one) decimal\b/.test(clause)) ambiguous = true
      continue
    }
    const token = instruction[1].replace('两', '二')
    const n = /^\d+$/.test(token) ? Number(token) : Math.max(numerals.indexOf(token), terms.indexOf(token))
    if (!validDecimals(n)) ambiguous = true
    else choices.add(n)
  }
  return ambiguous || choices.size > 1 ? { ambiguous: true } : { decimals: [...choices][0] }
}

export function withPrecision(view, decimals) {
  if (!validDecimals(decimals) || countMeasure(view.op)) return view
  return { ...view, decimals }
}

const formats = new Map()
export function fixedValue(value, percent, places) {
  const key = places + (percent ? '%' : '')
  if (!formats.has(key))
    formats.set(
      key,
      new Intl.NumberFormat('en-US', {
        style: percent ? 'percent' : 'decimal',
        minimumFractionDigits: places,
        maximumFractionDigits: places,
      }),
    )
  return formats.get(key).format(value)
}
export function fixedPattern(percent, places) {
  return (percent ? '0' : '#,##0') + (places ? '.' + '0'.repeat(places) : '') + (percent ? '%' : '')
}
export function sheetFormat(sheet, i, j) {
  const percent = sheet.percent === j || sheet.percents?.includes(j) || sheet.percentRows?.includes(i)
  const places = sheet.decimalColumns?.[j] ?? (j === 1 ? sheet.decimalRows?.[i] : undefined)
  return { percent, places }
}
