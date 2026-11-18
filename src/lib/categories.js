// Expense categories, in display order.

import { toMonthly } from './frequency.js'

export const CATEGORIES = [
  { value: 'household-bills', label: 'Household Bills' },
  { value: 'transport', label: 'Transport' },
  { value: 'groceries', label: 'Groceries and Supplies' },
  { value: 'subscriptions', label: 'Subscriptions' },
  { value: 'personal-bills', label: 'Personal Bills' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'fun', label: 'Fun' },
]

// Keyword hints used to categorise items saved before categories existed.
// Checked in order, so "Car insurance" is Insurance, not Transport.
const KEYWORDS = {
  insurance: /insurance/i,
  transport: /fuel|petrol|rego|registration|car|toll|parking|train|bus|uber|opal|service/i,
  groceries: /grocer|supermarket|food|household supplies|toiletr/i,
  subscriptions: /stream|netflix|spotify|stan|disney|binge|kayo|subscription|membership|icloud|prime/i,
  fun: /eating out|restaurant|takeaway|holiday|travel|gym|hobby|entertain|fun/i,
}

/** Best-guess category from an item's name, or `fallback`. */
export function guessCategory(name = '', fallback) {
  return Object.keys(KEYWORDS).find((key) => KEYWORDS[key].test(name)) ?? fallback
}

export const categoryLabel =(value) => CATEGORIES.find((c) => c.value === value)?.label ?? 'Other'

/** Monthly totals per category, in category order, skipping empty ones. */
export function sumByCategory(items = []) {
  return CATEGORIES.map(({ value, label }) => ({
    key: value,
    label,
    value: items
      .filter((item) => item.category === value)
      .reduce((total, item) => total + toMonthly(item.amount, item.frequency), 0),
  })).filter((c) => c.value > 0)
}
