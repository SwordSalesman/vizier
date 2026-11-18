// Mortgage maths. Everything is simulated month by month.
//
// Interest is charged on (loan balance − offset balance). Australian lenders
// accrue daily and charge monthly; a monthly step is within a few dollars.

import { toMonthly } from './frequency.js'

const MAX_MONTHS = 50 * 12

/** Standard principal-and-interest monthly repayment for a loan term. */
export function amortisedRepayment(principal, annualRatePct, years) {
  const months = Math.round(years * 12)
  if (principal <= 0) return 0
  if (months <= 0) return principal
  const r = annualRatePct / 100 / 12
  if (r === 0) return principal / months
  return (principal * r) / (1 - (1 + r) ** -months)
}

/**
 * The required monthly repayment for the loan: the user's entered repayment
 * if they gave one, otherwise the amortised minimum for the remaining term.
 */
export function scheduledMonthlyRepayment(loan) {
  if (loan.repayment > 0) return toMonthly(loan.repayment, loan.repaymentFrequency)
  return amortisedRepayment(loan.balance, loan.interestRate, loan.remainingYears)
}

/**
 * Simulate a loan to payoff.
 *
 * The loan is treated as paid off once the offset account covers the
 * remaining balance — at that point the offset is used to close it out.
 *
 * Returns a monthly schedule plus summary figures. `months` is null if the
 * loan is not paid off within 50 years (e.g. repayments don't cover interest).
 */
export function simulateLoan({
  balance,
  annualRate,
  monthlyRepayment,
  offsetBalance = 0,
  extraRepayment = 0,
  offsetContribution = 0,
}) {
  const r = annualRate / 100 / 12
  let loan = balance
  let offset = offsetBalance
  let cumInterest = 0
  let cumPrincipal = 0
  let offsetPayout = 0
  const schedule = [
    { month: 0, balance: loan, offset, interest: 0, principal: 0, cumInterest, cumPrincipal },
  ]

  let month = 0
  while (loan > 0.005 && month < MAX_MONTHS) {
    month++
    const interest = Math.max(0, loan - offset) * r
    const payment = Math.min(monthlyRepayment + extraRepayment, loan + interest)
    const principal = payment - interest
    loan -= principal
    offset += offsetContribution

    // Offset now covers what's left: use it to close the loan.
    // Kept separate from `principal`, which is what repayments paid off.
    if (loan > 0 && offset >= loan) {
      offsetPayout = loan
      offset -= loan
      loan = 0
    }

    cumInterest += interest
    cumPrincipal += principal
    schedule.push({ month, balance: loan, offset, interest, principal, cumInterest, cumPrincipal })
  }

  const paidOff = loan <= 0.005
  return {
    schedule,
    months: paidOff ? month : null,
    totalInterest: cumInterest,
    paidOff,
    offsetPayout, // lump sum from the offset that closed the loan (0 if none)
  }
}

/** Roll a monthly schedule up into loan years (year 1 = months 1–12). */
export function summariseByYear(schedule) {
  const years = []
  for (const row of schedule.slice(1)) {
    const index = Math.ceil(row.month / 12) - 1
    years[index] ??= { year: index + 1, interest: 0, principal: 0 }
    const year = years[index]
    year.interest += row.interest
    year.principal += row.principal
    year.balance = row.balance
    year.offset = row.offset
    year.cumInterest = row.cumInterest
    year.cumPrincipal = row.cumPrincipal
  }
  return years
}

/**
 * Compare the user's plan (monthly extra repayments + offset contributions,
 * totalled across the household) against a baseline of minimum repayments
 * only. Existing offset balance counts in both.
 */
export function compareLoanPlans(loan, { extraRepayment = 0, offsetContribution = 0 } = {}) {
  const common = {
    balance: loan.balance,
    annualRate: loan.interestRate,
    monthlyRepayment: scheduledMonthlyRepayment(loan),
    offsetBalance: loan.offsetBalance,
  }
  const baseline = simulateLoan(common)
  const plan = simulateLoan({ ...common, extraRepayment, offsetContribution })

  const bothPaidOff = baseline.paidOff && plan.paidOff
  return {
    baseline,
    plan,
    monthlyRepayment: common.monthlyRepayment,
    interestSaved: bothPaidOff ? baseline.totalInterest - plan.totalInterest : null,
    monthsSaved: bothPaidOff ? baseline.months - plan.months : null,
  }
}
