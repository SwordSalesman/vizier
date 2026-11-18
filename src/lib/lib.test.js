import { describe, expect, it } from 'vitest'
import { toMonthly, fromMonthly } from './frequency.js'
import { incomeTax, medicareLevy, hecsRepayment, hecsYearsToRepay } from './tax.js'
import { amortisedRepayment, simulateLoan, summariseByYear, compareLoanPlans } from './mortgage.js'
import { buildBudget } from './budget.js'
import { createDefaultData, withDefaults } from './defaults.js'
import { sumByCategory } from './categories.js'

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
    const result = compareLoanPlans(createDefaultData().mortgage, { extraRepayment: 500 })
    expect(result.monthsSaved).toBeGreaterThan(0)
    expect(result.interestSaved).toBeGreaterThan(0)
  })
})

describe('budget', () => {
  it('balances: surplus = net income − committed outgoings', () => {
    const budget = buildBudget(createDefaultData())
    expect(budget.netIncome).toBeGreaterThan(0)
    expect(budget.surplus).toBeCloseTo(
      budget.netIncome - budget.bills - budget.personalExpenses - budget.mortgageRepayment,
    )
  })

  it('treats net income as already take-home', () => {
    const data = createDefaultData()
    data.people[0].income = { amount: 5000, frequency: 'monthly', type: 'net' }
    const person = buildBudget(data).people[0]
    expect(person.net).toBe(5000)
    expect(person.tax).toBeNull()
  })
  it('splits shared costs evenly and tracks each person\'s remaining budget', () => {
    const data = createDefaultData()
    data.people[0].offsetContribution = 400
    const budget = buildBudget(data)
    const [you, partner] = budget.people
    expect(you.billsShare).toBeCloseTo(budget.bills / 2)
    expect(you.mortgageShare).toBeCloseTo(budget.mortgageRepayment / 2)
    expect(you.remaining).toBeCloseTo(you.available - 400)
    expect(partner.remaining).toBeCloseTo(partner.available)
    expect(you.available + partner.available).toBeCloseTo(budget.surplus)
    expect(budget.offsetContribution).toBe(400)
  })

  it('groups take-home pay so the groups add up to it', () => {
    const budget = buildBudget(createDefaultData())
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
  it('moves household loan contributions onto people and adds categories', () => {
    const v1 = createDefaultData()
    v1.mortgage.offsetContribution = 1000
    v1.people.forEach((p) => {
      delete p.offsetContribution
      p.expenses.forEach((e) => delete e.category)
    })
    const migrated = withDefaults(v1)
    expect(migrated.people.map((p) => p.offsetContribution)).toEqual([500, 500])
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
