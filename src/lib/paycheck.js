// Where each person's pay should be auto-split when it lands.
//
// Four destinations:
//   Main offset     – shared house fund. The scheduled repayment (and extra
//                     repayments) come out of it, so each person's share of
//                     those goes here, plus any main offset savings.
//                     Household bills too, if they're paid from it.
//   Personal offset – that person's own offset savings.
//   Investments     – that person's regular investment.
//   Spending        – everything else: personal expenses and unallocated
//                     money (plus household bills if paid from spending).

import { fromMonthly } from './frequency.js'

export const PAY_FREQUENCIES = ['weekly', 'fortnightly', 'monthly']

const total = (lines) => lines.reduce((sum, l) => sum + l.monthly, 0)

const destination = (key, label, lines) => {
  const kept = lines.filter((l) => Math.abs(l.monthly) > 0.005)
  return { key, label, lines: kept, monthly: total(kept) }
}

/**
 * Split one person's take-home pay (a person from buildBudget().people).
 * Amounts are monthly; use `perPaycheck` to convert for their pay cycle.
 */
export function paycheckSplit(person, billsPaidFrom = 'main-offset') {
  const billsFromMain = billsPaidFrom === 'main-offset'
  const percent = Math.round(person.repaymentPercent * 100)
  const bills = { label: 'Share of household bills', monthly: person.billsShare }

  const destinations = [
    destination('main', 'Main offset', [
      { label: `Scheduled repayment (${percent}% share)`, monthly: person.mortgageShare },
      ...(billsFromMain ? [bills] : []),
      { label: 'Extra repayment', monthly: person.extraRepayment },
      { label: 'Savings', monthly: person.mainOffsetContribution },
    ]),
    destination('personal', 'Personal offset', [
      { label: 'Savings', monthly: person.personalOffsetContribution },
    ]),
    destination('invest', 'Investments', [{ label: 'Contribution', monthly: person.investmentContribution }]),
    destination('spending', 'Spending', [
      { label: 'Personal expenses', monthly: person.expenses },
      ...(billsFromMain ? [] : [bills]),
      { label: 'Unallocated', monthly: person.remaining },
    ]),
  ]

  return {
    id: person.id,
    name: person.name,
    payFrequency: person.payFrequency,
    takeHome: person.net,
    destinations,
    perPaycheck: (monthly) => fromMonthly(monthly, person.payFrequency),
  }
}

/** Money in and out of the shared main offset each month. */
export function mainOffsetFlow(budget, billsPaidFrom = 'main-offset') {
  const bills = billsPaidFrom === 'main-offset' ? budget.bills : 0
  const out = budget.mortgageRepayment + budget.extraRepayment + bills
  const growth = budget.mainOffsetContribution
  return { in: out + growth, out, growth }
}
