// The shape of Vizier's saved data, and the blank data a first run starts with.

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
  payFrequency: 'fortnightly', // how often their pay lands
  repaymentShare: 0, // % of the scheduled mortgage repayment this person covers
  // Monthly amounts on top of the scheduled repayment:
  extraRepayment: 0, // paid straight off the loan
  mainOffsetContribution: 0, // saved into the shared main offset
  personalOffsetContribution: 0, // saved into this person's own offset
  investmentContribution: 0, // invested
  investmentBalance: 0, // invested so far (not monthly)
})

/** A blank slate for a first run: everything (bar a few assumptions) is for the user to fill in. */
export function createDefaultData() {
  return {
    version: 3,
    people: [],
    bills: [],
    mortgage: {
      originalAmount: 0,
      balance: 0,
      // Typical starting values, so a loan entered without them still gets a sensible minimum repayment.
      interestRate: 6.0,
      remainingYears: 25,
      repayment: 0, // 0 = use the minimum for the remaining term
      repaymentFrequency: 'monthly',
      offsetBalance: 0, // total across all offset accounts
    },
    investments: {
      growthRate: 6.0, // % per year the investments themselves grow
      dividendYield: 3.0, // % of the balance paid out as dividends each year
      reinvestDividends: true,
      years: 20, // how far ahead to project
    },
    settings: {
      hecsIndexation: 3.0, // % per year
      billsPaidFrom: 'main-offset', // or 'spending'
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
  const payFrequency = (p) =>
    ['weekly', 'fortnightly', 'monthly'].includes(p.income?.frequency) ? p.income.frequency : 'fortnightly'

  return {
    ...defaults,
    ...saved,
    version: defaults.version,
    people: people.map(({ offsetContribution: v2Offset, ...p }) => ({
      payFrequency: payFrequency(p),
      repaymentShare: share(100),
      extraRepayment: share(extraRepayment),
      // v2 had a single per-person offset contribution: treat it as the main offset.
      mainOffsetContribution: v2Offset ?? share(offsetContribution),
      personalOffsetContribution: 0,
      investmentContribution: 0,
      investmentBalance: 0,
      ...p,
      expenses: withCategory(p.expenses, 'personal-bills'),
    })),
    bills: withCategory(saved.bills, 'household-bills'),
    mortgage: { ...defaults.mortgage, ...mortgage },
    investments: { ...defaults.investments, ...saved.investments },
    settings: { ...defaults.settings, ...saved.settings },
  }
}
