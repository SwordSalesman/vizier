const money = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  maximumFractionDigits: 0,
})

const compactMoney = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

export const formatMoney = (value) => (value == null ? '—' : money.format(value))

export const formatCompactMoney = (value) => (value == null ? '—' : compactMoney.format(value))

export const formatPercent = (value) => `${Math.round(value * 100)}%`

/** 278 → "23 yrs 2 mths" */
export function formatDuration(months) {
  if (months == null) return 'Never'
  const years = Math.floor(months / 12)
  const rest = months % 12
  const parts = []
  if (years) parts.push(`${years} ${years === 1 ? 'yr' : 'yrs'}`)
  if (rest || !years) parts.push(`${rest} ${rest === 1 ? 'mth' : 'mths'}`)
  return parts.join(' ')
}

/** The calendar month that is `months` from now, e.g. "Mar 2049". */
export function monthsFromNow(months) {
  if (months == null) return '—'
  const date = new Date()
  date.setMonth(date.getMonth() + months)
  return date.toLocaleDateString('en-AU', { month: 'short', year: 'numeric' })
}
