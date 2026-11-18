// The shape of Vizier's saved data, plus starter values for a first run.

import { guessCategory } from './categories.js'

export const newId = () => crypto.randomUUID()

export const newItem = (category = 'household-bills', name = '') => ({
  id: newId(),
  name,
  category,
  amount: 0,
  frequency: 'monthly',
})

export const newPerson = (name = 'New person') => ({
  id: newId(),
  name,
  income: { amount: 0, frequency: 'annually', type: 'gross' },
  hecsDebt: 0,
  expenses: [],
  extraRepayment: 0, // per month, paid off the loan
  offsetContribution: 0, // per month, into the offset account
})

/** Return `data` with one person's fields replaced. */
export const patchPerson = (data, id, patch) => ({
  ...data,
  people: data.people.map((p) => (p.id === id ? { ...p, ...patch } : p)),
})

const item = (name, category, amount, frequency) => ({ ...newItem(category, name), amount, frequency })

export function createDefaultData() {
  return {
    version: 2,
    people: [
      {
        ...newPerson('You'),
        income: { amount: 95_000, frequency: 'annually', type: 'gross' },
        hecsDebt: 18_000,
        expenses: [
          item('Fuel', 'transport', 60, 'weekly'),
          item('Car registration', 'transport', 850, 'annually'),
          item('Car insurance', 'insurance', 900, 'annually'),
          item('Phone', 'personal-bills', 45, 'monthly'),
          item('Gym', 'fun', 20, 'weekly'),
        ],
      },
      {
        ...newPerson('Partner'),
        income: { amount: 85_000, frequency: 'annually', type: 'gross' },
        expenses: [
          item('Fuel', 'transport', 50, 'weekly'),
          item('Car registration', 'transport', 850, 'annually'),
          item('Streaming', 'subscriptions', 25, 'monthly'),
          item('Eating out', 'fun', 60, 'weekly'),
        ],
      },
    ],
    bills: [
      item('Groceries', 'groceries', 250, 'weekly'),
      item('Electricity', 'household-bills', 450, 'quarterly'),
      item('Water', 'household-bills', 300, 'quarterly'),
      item('Internet', 'household-bills', 85, 'monthly'),
      item('Strata', 'household-bills', 1_200, 'quarterly'),
      item('Council rates', 'household-bills', 1_900, 'annually'),
      item('Home & contents insurance', 'insurance', 1_600, 'annually'),
    ],
    mortgage: {
      originalAmount: 600_000,
      balance: 550_000,
      interestRate: 6.0,
      remainingYears: 27,
      repayment: 0, // 0 = use the minimum for the remaining term
      repaymentFrequency: 'monthly',
      offsetBalance: 20_000,
    },
    settings: {
      hecsIndexation: 3.0, // % per year
    },
  }
}

const withCategory = (items = [], fallback) =>
  items.map((i) => ({ ...i, category: i.category ?? guessCategory(i.name, fallback) }))

/** Fill in fields missing from older saved files. */
export function withDefaults(saved) {
  const defaults = createDefaultData()
  if (!saved) return defaults

  // v1 stored loan contributions per household; split them evenly between people.
  const { extraRepayment = 0, offsetContribution = 0, ...mortgage } = saved.mortgage ?? {}
  const people = saved.people ?? []
  const share = (amount) => (people.length ? amount / people.length : 0)

  return {
    ...defaults,
    ...saved,
    version: defaults.version,
    people: people.map((p) => ({
      extraRepayment: share(extraRepayment),
      offsetContribution: share(offsetContribution),
      ...p,
      expenses: withCategory(p.expenses, 'personal-bills'),
    })),
    bills: withCategory(saved.bills, 'household-bills'),
    mortgage: { ...defaults.mortgage, ...mortgage },
    settings: { ...defaults.settings, ...saved.settings },
  }
}
