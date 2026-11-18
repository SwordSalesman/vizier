// Every amount in Vizier is stored with a frequency. Calculations normalise to
// monthly (or annual) figures using these helpers.

export const FREQUENCIES = {
  weekly: { label: 'Weekly', perYear: 52 },
  fortnightly: { label: 'Fortnightly', perYear: 26 },
  monthly: { label: 'Monthly', perYear: 12 },
  quarterly: { label: 'Quarterly', perYear: 4 },
  annually: { label: 'Yearly', perYear: 1 },
}

export const FREQUENCY_OPTIONS = Object.entries(FREQUENCIES).map(([value, { label }]) => ({
  value,
  label,
}))

const perYear = (frequency) => FREQUENCIES[frequency]?.perYear ?? 12

export const toAnnual = (amount, frequency) => (Number(amount) || 0) * perYear(frequency)

export const toMonthly = (amount, frequency) => toAnnual(amount, frequency) / 12

/** Convert a monthly figure into the equivalent amount for another frequency. */
export const fromMonthly = (monthly, frequency) => (monthly * 12) / perYear(frequency)

/** Sum a list of `{ amount, frequency }` items as a monthly total. */
export const sumMonthly = (items = []) =>
  items.reduce((total, item) => total + toMonthly(item.amount, item.frequency), 0)
