// yfinance returns ISO currency codes ("USD", "THB"). Rendering those raw gives
// "USD326.59"; map the ones we support to their symbol and fall back to the code.
const SYMBOLS = { USD: '$', THB: '฿', EUR: '€', GBP: '£', JPY: '¥' }

export const currencySymbol = (code) => SYMBOLS[code] ?? code ?? '$'

export function formatPrice(value, currency) {
  if (value == null) return null
  const n = Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${currencySymbol(currency)}${n}`
}
