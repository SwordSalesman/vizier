// Australian resident income tax, Medicare levy and HECS-HELP repayments.
//
// These are estimates for budgeting, not tax advice. Rates live here as plain
// data so they are easy to update each financial year.

// FY2026–27 resident rates (the 16% rate drops to 15% from 1 July 2026).
export const TAX_BRACKETS = [
  { over: 0, rate: 0 },
  { over: 18_200, rate: 0.15 },
  { over: 45_000, rate: 0.3 },
  { over: 135_000, rate: 0.37 },
  { over: 190_000, rate: 0.45 },
]

export const MEDICARE_RATE = 0.02
// Singles low-income threshold; below it no levy, then a 10% shade-in.
export const MEDICARE_LOW_INCOME_THRESHOLD = 27_222

// HECS-HELP marginal repayment system (introduced FY2025–26).
// Repayments are a percentage of income *above* each threshold.
export const HECS_BRACKETS = [
  { over: 67_000, rate: 0.15 },
  { over: 125_000, rate: 0.17 },
]

/** Apply a list of marginal brackets to an income. */
function marginal(income, brackets) {
  return brackets.reduce((total, { over, rate }, i) => {
    const next = brackets[i + 1]?.over ?? Infinity
    if (income <= over) return total
    return total + (Math.min(income, next) - over) * rate
  }, 0)
}

/** Low Income Tax Offset (max $700). */
export function lowIncomeTaxOffset(income) {
  if (income <= 37_500) return 700
  if (income <= 45_000) return 700 - (income - 37_500) * 0.05
  if (income <= 66_667) return 325 - (income - 45_000) * 0.015
  return 0
}

export function incomeTax(income) {
  return Math.max(0, marginal(income, TAX_BRACKETS) - lowIncomeTaxOffset(income))
}

export function medicareLevy(income) {
  if (income <= MEDICARE_LOW_INCOME_THRESHOLD) return 0
  return Math.min(income * MEDICARE_RATE, (income - MEDICARE_LOW_INCOME_THRESHOLD) * 0.1)
}

/** Compulsory HECS repayment for a year, capped at the remaining debt. */
export function hecsRepayment(income, debt = Infinity) {
  if (!(debt > 0)) return 0
  return Math.min(marginal(income, HECS_BRACKETS), debt)
}

/**
 * Years until a HECS debt is repaid, assuming income stays flat.
 * Each year: compulsory repayment comes off, then indexation is applied.
 * Returns null if the debt never clears within 50 years.
 */
export function hecsYearsToRepay(debt, annualRepayment, indexationRate) {
  let balance = debt
  for (let year = 1; year <= 50; year++) {
    balance -= annualRepayment
    if (balance <= 0) return year
    balance *= 1 + indexationRate
  }
  return null
}

/**
 * Annual take-home pay for one person.
 * `income.type` is 'gross' (we estimate tax/HECS) or 'net' (already take-home,
 * so deductions are unknown and reported as null).
 */
export function annualPay(annualIncome, incomeType, hecsDebt) {
  if (incomeType === 'net') {
    return { gross: null, tax: null, medicare: null, hecs: null, net: annualIncome }
  }
  const tax = incomeTax(annualIncome)
  const medicare = medicareLevy(annualIncome)
  const hecs = hecsRepayment(annualIncome, hecsDebt)
  return { gross: annualIncome, tax, medicare, hecs, net: annualIncome - tax - medicare - hecs }
}
