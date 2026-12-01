// Turns the household data into a monthly budget breakdown.
// All returned money figures are per month unless the name says otherwise.
//
// Household bills are split evenly between everyone in the household. The
// scheduled mortgage repayment is split by each person's `repaymentShare`.

import { toAnnual, toMonthly, sumMonthly } from './frequency.js'
import { annualPay, hecsYearsToRepay } from './tax.js'
import { scheduledMonthlyRepayment } from './mortgage.js'
import { categoryLabel, sumByCategory } from './categories.js'

const perMonth = (annual) => (annual == null ? null : annual / 12)
const sum = (list, key) => list.reduce((total, x) => total + (x[key] || 0), 0)

function personBudget(person, shared, hecsIndexation) {
  const annualIncome = toAnnual(person.income.amount, person.income.frequency)
  const pay = annualPay(annualIncome, person.income.type, person.hecsDebt)

  const net = perMonth(pay.net)
  const expenses = sumMonthly(person.expenses)
  const repaymentPercent = shared.repaymentPercent(person)
  const mortgageShare = shared.mortgage * repaymentPercent
  const available = net - expenses - shared.bills - mortgageShare

  const extraRepayment = person.extraRepayment || 0
  const mainOffsetContribution = person.mainOffsetContribution || 0
  const personalOffsetContribution = person.personalOffsetContribution || 0
  const toLoan = extraRepayment + mainOffsetContribution + personalOffsetContribution
  const investmentContribution = person.investmentContribution || 0

  return {
    id: person.id,
    name: person.name,
    payFrequency: person.payFrequency,
    gross: perMonth(pay.gross),
    tax: pay.tax == null ? null : perMonth(pay.tax + pay.medicare),
    hecs: perMonth(pay.hecs),
    net,
    expenses,
    expensesByCategory: sumByCategory(person.expenses),
    billsShare: shared.bills,
    repaymentPercent, // 0–1
    mortgageShare,
    available, // left after essentials
    extraRepayment,
    mainOffsetContribution,
    personalOffsetContribution,
    toLoan,
    investmentContribution,
    investmentBalance: person.investmentBalance || 0,
    remaining: available - toLoan - investmentContribution, // unallocated
    hecsDebt: person.hecsDebt || 0,
    hecsYearsToRepay:
      pay.hecs > 0 ? hecsYearsToRepay(person.hecsDebt, pay.hecs, hecsIndexation / 100) : null,
  }
}

export function buildBudget(data) {
  const loan = data.mortgage
  const bills = sumMonthly(data.bills)
  const mortgageRepayment = loan.balance > 0 ? scheduledMonthlyRepayment(loan) : 0
  const headcount = data.people.length || 1
  // Shares are normalised, so they still work if they don't add up to exactly 100.
  const totalShares = sum(data.people, 'repaymentShare')
  const shared = {
    bills: bills / headcount,
    mortgage: mortgageRepayment,
    repaymentPercent: (p) => (totalShares > 0 ? (p.repaymentShare || 0) / totalShares : 1 / headcount),
  }

  const people = data.people.map((p) => personBudget(p, shared, data.settings.hecsIndexation))

  const netIncome = sum(people, 'net')
  const personalExpenses = sum(people, 'expenses')
  const committed = bills + personalExpenses + mortgageRepayment
  const surplus = netIncome - committed
  const extraRepayment = sum(people, 'extraRepayment')
  const mainOffsetContribution = sum(people, 'mainOffsetContribution')
  const personalOffsetContribution = sum(people, 'personalOffsetContribution')
  const offsetContribution = mainOffsetContribution + personalOffsetContribution
  const investmentContribution = sum(people, 'investmentContribution')
  const unallocated = surplus - extraRepayment - offsetContribution - investmentContribution

  // Every individual outgoing, for the "biggest costs" chart.
  const outgoings = [
    ...(mortgageRepayment > 0
      ? [{ name: 'Mortgage repayment', group: 'Mortgage', category: 'Mortgage', monthly: mortgageRepayment }]
      : []),
    ...data.bills.map((b) => ({
      name: b.name,
      group: 'Household',
      category: categoryLabel(b.category),
      monthly: toMonthly(b.amount, b.frequency),
    })),
    ...data.people.flatMap((p) =>
      p.expenses.map((e) => ({
        name: e.name,
        group: p.name,
        category: categoryLabel(e.category),
        monthly: toMonthly(e.amount, e.frequency),
      })),
    ),
  ]
    .filter((o) => o.monthly > 0)
    .sort((a, b) => b.monthly - a.monthly)

  // How take-home pay is split: broad groups, each split into parts.
  // Groups keep a fixed order (so colours stay stable); empty parts are dropped.
  const perPerson = (key, label, field) =>
    people.map((p) => ({ key: `${key}-${p.id}`, label: `${label} (${p.name})`, value: p[field] }))
  const groups = [
    {
      key: 'mortgage',
      label: 'Mortgage',
      parts: [
        { key: 'repayment', label: 'Scheduled repayment', value: mortgageRepayment },
        ...perPerson('extra', 'Extra repayments', 'extraRepayment'),
        ...perPerson('main', 'Main offset', 'mainOffsetContribution'),
        ...perPerson('personal', 'Personal offset', 'personalOffsetContribution'),
      ],
    },
    { key: 'investments', label: 'Investments', parts: perPerson('invest', 'Investments', 'investmentContribution') },
    { key: 'household', label: 'Household', parts: sumByCategory(data.bills) },
    ...people.map((p) => ({ key: `person-${p.id}`, label: p.name, parts: p.expensesByCategory })),
    {
      key: 'unallocated',
      label: 'Unallocated',
      parts: [{ key: 'unallocated', label: 'Unallocated', value: Math.max(0, unallocated) }],
    },
  ].map((group) => {
    const parts = group.parts.filter((p) => p.value > 0)
    return { ...group, parts, total: sum(parts, 'value') }
  })

  const saving = extraRepayment + offsetContribution + investmentContribution + Math.max(0, unallocated)

  return {
    people,
    netIncome,
    bills,
    personalExpenses,
    mortgageRepayment,
    committed,
    surplus,
    extraRepayment,
    mainOffsetContribution,
    personalOffsetContribution,
    offsetContribution,
    investmentContribution,
    unallocated,
    savingsRate: netIncome > 0 ? saving / netIncome : 0,
    outgoings,
    groups,
  }
}
