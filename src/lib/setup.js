// Turns the setup wizard's answers into a fresh set of data. Anything the wizard doesn't ask about
// (HECS, offsets, extra repayments, interest rate, term…) keeps its blank default.

import { createDefaultData, newItem, newPerson } from './defaults.js'
import { PAY_FREQUENCIES } from './paycheck.js'

export const blankPerson = () => ({ name: '', amount: 0, frequency: 'annually', type: 'gross' })

export const blankAnswers = () => ({ people: [blankPerson()], originalAmount: 0, balance: 0, weeklySpending: 0 })

export function setupData({ people, originalAmount, balance, weeklySpending }) {
  const data = createDefaultData()
  return {
    ...data,
    people: people.map(({ name, amount, frequency, type }, i) => ({
      ...newPerson(name.trim() || `Person ${i + 1}`),
      income: { amount, frequency, type },
      payFrequency: PAY_FREQUENCIES.includes(frequency) ? frequency : 'fortnightly',
      repaymentShare: 100 / people.length,
    })),
    bills: [
      { ...newItem('household-bills', 'Estimated household spending (edit me)'), amount: weeklySpending, frequency: 'weekly' },
    ],
    mortgage: { ...data.mortgage, originalAmount, balance },
  }
}
