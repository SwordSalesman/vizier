import { describe, expect, it } from 'vitest'
import { toMonthly, fromMonthly } from './frequency.js'
import { incomeTax, medicareLevy, hecsRepayment, hecsYearsToRepay } from './tax.js'
import { amortisedRepayment, simulateLoan, summariseByYear, compareLoanPlans } from './mortgage.js'
import { buildBudget } from './budget.js'
import { newItem, newPerson, withDefaults } from './defaults.js'
import { moveItem, setRepaymentShare } from './updates.js'
import { paycheckSplit, mainOffsetFlow } from './paycheck.js'
import { sumByCategory } from './categories.js'
import { encode, decode } from './storage.js'
import { blankAnswers, setupData } from './setup.js'
import { projectInvestment, projectHousehold } from './investments.js'

// A realistic two-person household to test against.
const item = (name, category, amount, frequency) => ({ ...newItem(category, name), amount, frequency })

function sampleData() {
  return {
    version: 3,
    people: [
      {
        ...newPerson('You'),
        repaymentShare: 50,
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
        repaymentShare: 50,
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
      offsetBalance: 20_000, // total across all offset accounts
    },
    settings: {
      hecsIndexation: 3.0, // % per year
      billsPaidFrom: 'main-offset', // or 'spending'
    },
  }
}

describe('frequency', () => {
  it('normalises to monthly and back', () => {
    expect(toMonthly(100, 'weekly')).toBeCloseTo(433.33, 2)
    expect(toMonthly(1200, 'annually')).toBe(100)
    expect(fromMonthly(toMonthly(500, 'fortnightly'), 'fortnightly')).toBeCloseTo(500)
  })
})

describe('tax', () => {
  it('charges no tax under the tax-free threshold', () => {
    expect(incomeTax(18_000)).toBe(0)
  })

  it('applies marginal brackets', () => {
    // 4,020 + 30% of 55,000 = 20,520 (no LITO above 66,667)
    expect(incomeTax(100_000)).toBeCloseTo(20_520)
  })

  it('applies the Medicare levy at 2%', () => {
    expect(medicareLevy(100_000)).toBe(2_000)
    expect(medicareLevy(20_000)).toBe(0)
  })

  it('charges HECS only on income above the threshold, capped at the debt', () => {
    expect(hecsRepayment(60_000, 10_000)).toBe(0)
    expect(hecsRepayment(100_000, 50_000)).toBeCloseTo(4_950) // 15% of 33,000
    expect(hecsRepayment(100_000, 1_000)).toBe(1_000)
    expect(hecsRepayment(100_000, 0)).toBe(0)
  })

  it('estimates years to repay HECS', () => {
    expect(hecsYearsToRepay(10_000, 5_000, 0)).toBe(2)
    expect(hecsYearsToRepay(10_000, 100, 0.05)).toBeNull()
  })
})

describe('mortgage', () => {
  it('computes a standard repayment', () => {
    // $500k, 6%, 30 years → ~$2,997.75/month
    expect(amortisedRepayment(500_000, 6, 30)).toBeCloseTo(2997.75, 1)
  })

  it('pays off in the expected term with minimum repayments', () => {
    const monthlyRepayment = amortisedRepayment(500_000, 6, 30)
    const result = simulateLoan({ balance: 500_000, annualRate: 6, monthlyRepayment })
    expect(result.months).toBe(360)
    expect(result.schedule.at(-1).cumPrincipal).toBeCloseTo(500_000, 0)
    expect(result.totalInterest).toBeCloseTo(monthlyRepayment * 360 - 500_000, 0)
  })

  it('pays off sooner with extra repayments and an offset', () => {
    const monthlyRepayment = amortisedRepayment(500_000, 6, 30)
    const base = simulateLoan({ balance: 500_000, annualRate: 6, monthlyRepayment })
    const extra = simulateLoan({ balance: 500_000, annualRate: 6, monthlyRepayment, extraRepayment: 1000 })
    const offset = simulateLoan({ balance: 500_000, annualRate: 6, monthlyRepayment, offsetContribution: 1000 })
    expect(extra.months).toBeLessThan(base.months)
    expect(offset.months).toBeLessThan(base.months)
    expect(extra.totalInterest).toBeLessThan(base.totalInterest)
  })

  it('closes the loan from the offset once it covers the balance', () => {
    const monthlyRepayment = amortisedRepayment(500_000, 6, 30)
    const result = simulateLoan({ balance: 500_000, annualRate: 6, monthlyRepayment, offsetContribution: 3000 })
    const last = result.schedule.at(-1)
    expect(result.paidOff).toBe(true)
    expect(result.offsetPayout).toBeGreaterThan(0)
    expect(last.cumPrincipal + result.offsetPayout).toBeCloseTo(500_000, 0)
  })

  it('reports never paying off when repayments do not cover interest', () => {
    const result = simulateLoan({ balance: 500_000, annualRate: 6, monthlyRepayment: 1000 })
    expect(result.paidOff).toBe(false)
    expect(result.months).toBeNull()
  })

  it('rolls months up into years', () => {
    const monthlyRepayment = amortisedRepayment(100_000, 5, 2)
    const { schedule } = simulateLoan({ balance: 100_000, annualRate: 5, monthlyRepayment })
    const years = summariseByYear(schedule)
    expect(years).toHaveLength(2)
    expect(years[0].principal + years[1].principal).toBeCloseTo(100_000, 0)
  })

  it('compares plan against baseline', () => {
    const result = compareLoanPlans(sampleData().mortgage, { extraRepayment: 500 })
    expect(result.monthsSaved).toBeGreaterThan(0)
    expect(result.interestSaved).toBeGreaterThan(0)
  })
})

describe('budget', () => {
  it('balances: surplus = net income − committed outgoings', () => {
    const budget = buildBudget(sampleData())
    expect(budget.netIncome).toBeGreaterThan(0)
    expect(budget.surplus).toBeCloseTo(
      budget.netIncome - budget.bills - budget.personalExpenses - budget.mortgageRepayment,
    )
  })

  it('treats net income as already take-home', () => {
    const data = sampleData()
    data.people[0].income = { amount: 5000, frequency: 'monthly', type: 'net' }
    const person = buildBudget(data).people[0]
    expect(person.net).toBe(5000)
    expect(person.tax).toBeNull()
  })
  it('splits shared costs evenly and tracks each person\'s remaining budget', () => {
    const data = sampleData()
    data.people[0].mainOffsetContribution = 400
    data.people[0].repaymentShare = 75
    data.people[1].repaymentShare = 25
    const budget = buildBudget(data)
    const [you, partner] = budget.people
    expect(you.billsShare).toBeCloseTo(budget.bills / 2)
    expect(you.mortgageShare).toBeCloseTo(budget.mortgageRepayment * 0.75)
    expect(partner.mortgageShare).toBeCloseTo(budget.mortgageRepayment * 0.25)
    expect(you.remaining).toBeCloseTo(you.available - 400)
    expect(partner.remaining).toBeCloseTo(partner.available)
    expect(you.available + partner.available).toBeCloseTo(budget.surplus)
    expect(budget.offsetContribution).toBe(400)
  })

  it('groups take-home pay so the groups add up to it', () => {
    const budget = buildBudget(sampleData())
    const total = budget.groups.reduce((sum, g) => sum + g.total, 0)
    expect(total).toBeCloseTo(budget.netIncome)
  })
})

describe('categories', () => {
  it('totals items by category in category order', () => {
    const totals = sumByCategory([
      { category: 'fun', amount: 10, frequency: 'monthly' },
      { category: 'transport', amount: 5, frequency: 'monthly' },
      { category: 'fun', amount: 1, frequency: 'monthly' },
    ])
    expect(totals.map((t) => [t.key, t.value])).toEqual([['transport', 5], ['fun', 11]])
  })
})

describe('migrating saved data', () => {
  it('starts blank when nothing is saved', () => {
    const data = withDefaults(null)
    expect([data.people, data.bills, data.mortgage.balance]).toEqual([[], [], 0])
  })

  it('moves household loan contributions onto people and adds categories', () => {
    const v1 = sampleData()
    v1.mortgage.offsetContribution = 1000
    v1.people.forEach((p) => {
      delete p.mainOffsetContribution
      delete p.repaymentShare
      p.expenses.forEach((e) => delete e.category)
    })
    const migrated = withDefaults(v1)
    expect(migrated.people.map((p) => p.mainOffsetContribution)).toEqual([500, 500])
    expect(migrated.people.map((p) => p.repaymentShare)).toEqual([50, 50])
    expect(migrated.mortgage.offsetContribution).toBeUndefined()
    expect(migrated.people[0].expenses.map((e) => e.category)).toEqual([
      'transport', // Fuel
      'transport', // Car registration
      'insurance', // Car insurance
      'personal-bills', // Phone (no keyword match → fallback)
      'fun', // Gym
    ])
  })
})

describe('updates', () => {
  it('moves an item to another item\'s position', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
    expect(moveItem(items, 'a', 'c').map((i) => i.id)).toEqual(['b', 'c', 'a'])
    expect(moveItem(items, 'c', 'a').map((i) => i.id)).toEqual(['c', 'a', 'b'])
  })

  it('keeps repayment shares totalling 100%', () => {
    const people = [{ id: 'a', repaymentShare: 50 }, { id: 'b', repaymentShare: 30 }, { id: 'c', repaymentShare: 20 }]
    const next = setRepaymentShare(people, 'a', 60)
    expect(next.map((p) => p.repaymentShare)).toEqual([60, 24, 16])
  })
})

describe('paycheck split', () => {
  const data = sampleData()
  data.people[0].mainOffsetContribution = 300
  data.people[0].personalOffsetContribution = 200
  data.people[0].investmentContribution = 150
  const budget = buildBudget(data)

  it('splits all of a person\'s pay between the destinations', () => {
    for (const billsPaidFrom of ['main-offset', 'spending']) {
      const split = paycheckSplit(budget.people[0], billsPaidFrom)
      const allocated = split.destinations.reduce((sum, d) => sum + d.monthly, 0)
      expect(allocated).toBeCloseTo(split.takeHome)
    }
  })

  it('converts to the person\'s pay cycle', () => {
    const split = paycheckSplit({ ...budget.people[0], payFrequency: 'fortnightly' })
    expect(split.perPaycheck(2600)).toBeCloseTo(1200)
  })

  it('main offset grows by the main offset savings', () => {
    const flow = mainOffsetFlow(budget)
    expect(flow.in - flow.out).toBeCloseTo(300)
  })
})

describe('storage', () => {
  it('scrambles data and reads it back, including non-ASCII text', () => {
    const data = { ...sampleData(), note: 'Zoë’s café 🏠' }
    const text = encode(data)
    expect(text).not.toContain('Zo')
    expect(atob(text)).not.toContain('people')
    expect(decode(text)).toEqual(data)
  })
})

describe('setup wizard', () => {
  it('builds starting data from the answers', () => {
    const answers = {
      ...blankAnswers(),
      people: [
        { name: 'Sam', amount: 2000, frequency: 'weekly', type: 'net' },
        { name: ' ', amount: 90_000, frequency: 'annually', type: 'gross' },
      ],
      originalAmount: 600_000,
      balance: 500_000,
      weeklySpending: 400,
    }
    const data = setupData(answers)
    expect(data.people.map((p) => [p.name, p.payFrequency, p.repaymentShare])).toEqual([
      ['Sam', 'weekly', 50],
      ['Person 2', 'fortnightly', 50],
    ])
    expect(data.people[0].income).toEqual({ amount: 2000, frequency: 'weekly', type: 'net' })
    expect(data.bills).toMatchObject([{ amount: 400, frequency: 'weekly' }])
    expect(data.mortgage).toMatchObject({ originalAmount: 600_000, balance: 500_000, remainingYears: 25 })
    expect(buildBudget(data).mortgageRepayment).toBeGreaterThan(0)
  })
})

describe('investments', () => {
  const flat = { growthRate: 0, dividendYield: 0, reinvestDividends: true, years: 2 }

  it('adds contributions to the starting balance', () => {
    const rows = projectInvestment({ investmentBalance: 1000, investmentContribution: 100 }, flat)
    expect(rows.map((r) => r.balance)).toEqual([1000, 2200, 3400])
  })

  it('compounds growth to the annual rate', () => {
    const [, year1] = projectInvestment({ investmentBalance: 1000 }, { ...flat, growthRate: 10 })
    expect(year1.balance).toBeCloseTo(1100)
  })

  it('keeps paid-out dividends out of the balance', () => {
    const assumptions = { ...flat, dividendYield: 4, years: 1 }
    const reinvested = projectInvestment({ investmentBalance: 1000 }, assumptions).at(-1)
    const paidOut = projectInvestment({ investmentBalance: 1000 }, { ...assumptions, reinvestDividends: false }).at(-1)
    expect(paidOut.balance).toBe(1000)
    expect(paidOut.dividends).toBeCloseTo(40)
    expect(reinvested.balance).toBeCloseTo(1000 + reinvested.dividends)
  })

  it('totals the household', () => {
    const people = [{ investmentBalance: 1000 }, { investmentContribution: 100 }]
    const { total } = projectHousehold(people, flat)
    expect(total.at(-1)).toMatchObject({ year: 2, balance: 3400, start: 1000, contributed: 2400 })
  })

  it('comes out of the budget like other savings', () => {
    const data = sampleData()
    data.people[0].investmentContribution = 300
    const budget = buildBudget(data)
    expect(budget.investmentContribution).toBe(300)
    expect(budget.people[0].remaining).toBeCloseTo(budget.people[0].available - 300)
    expect(budget.groups.reduce((sum, g) => sum + g.total, 0)).toBeCloseTo(budget.netIncome)
  })
})
