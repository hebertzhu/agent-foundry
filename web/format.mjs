// Copyright (c) 2026 T3 Tools Inc. · MIT · licenses/T3Code.txt
// https://github.com/pingdotgg/t3code/tree/v0.1.18/packages/shared/src
// formatBytes.ts and formatTokens from usageFormat.ts, reduced to ESM for
// Arcbolt. Use the user's locale for small counts as well as suffixes.
function formatLocale(locale) {
  return locale || 'en-US'
}
const TOKEN_SUFFIXES = ['K', 'M', 'B', 'T']

export function formatTokens(value, locale) {
  if (Math.abs(Math.round(value)) < 1e3)
    return new Intl.NumberFormat(formatLocale(locale)).format(Math.round(value))
  let unit = 0
  // Choose the unit after rounding, so 999,999 reads 1M rather than 1000K.
  while (Math.abs(value) / 1e3 ** (unit + 1) >= 999.5 && unit < TOKEN_SUFFIXES.length - 1) {
    unit += 1
  }
  const abs = Math.abs(value) / 1e3 ** (unit + 1)
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2
  // Round the count itself half-up: toFixed rounds the binary value, and Hermes on iOS
  // rounds Intl.NumberFormat half-even.
  const rounded =
    (Math.sign(value) * Math.round(Math.abs(value) / 10 ** (3 * (unit + 1) - digits))) / 10 ** digits
  return `${trim(rounded, digits, formatLocale(locale))}${TOKEN_SUFFIXES[unit]}`
}

const tokenFormatters = new Map()

function tokenFormatter(locale, digits) {
  const key = `${locale}:${digits}`
  let formatter = tokenFormatters.get(key)
  if (formatter === undefined) {
    formatter = new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: false,
    })
    tokenFormatters.set(key, formatter)
  }
  return formatter
}

function trim(value, digits, locale) {
  const fixed = value.toFixed(digits).replace(/\.0+$/, '')
  if (locale === 'en-US') return fixed
  return tokenFormatter(locale, fixed.includes('.') ? digits : 0).format(Number(fixed))
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  const kbText = kb.toFixed(kb < 10 ? 1 : 0)
  if (Number(kbText) < 1024) return `${kbText} KB`
  const mb = bytes / (1024 * 1024)
  const mbText = mb.toFixed(mb < 10 ? 1 : 0)
  if (Number(mbText) < 1024) return `${mbText} MB`
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`
}
