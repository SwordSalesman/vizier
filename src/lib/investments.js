// Investment projections, simulated month by month with the household's assumptions
// (data.investments). Each month the contribution goes in, then the balance grows and pays
// dividends; reinvested dividends join the balance, paid-out ones are just tallied.
// Figures are nominal: no tax, franking credits, fees or inflation.

/**
 * One person's investments, year by year (row 0 is today). In each row
 * balance = start + contributed + growth (+ dividends, if reinvested).
 */
export function projectInvestment(
  { investmentBalance: start = 0, investmentContribution: monthly = 0 },
  { growthRate, dividendYield, reinvestDividends, years },
) {
  const growthPerMonth = (1 + growthRate / 100) ** (1 / 12) - 1
  const dividendsPerMonth = dividendYield / 100 / 12
  let balance = start
  let contributed = 0
  let growth = 0
  let dividends = 0
  const rows = [{ year: 0, balance, start, contributed, growth, dividends }]

  for (let month = 1; month <= Math.min(years, 100) * 12; month++) {
    balance += monthly
    contributed += monthly
    const grew = balance * growthPerMonth
    const paid = balance * dividendsPerMonth
    growth += grew
    dividends += paid
    balance += grew + (reinvestDividends ? paid : 0)
    if (month % 12 === 0) rows.push({ year: month / 12, balance, start, contributed, growth, dividends })
  }
  return rows
}

/** Each person's projection plus the household total. */
export function projectHousehold(people, assumptions) {
  const perPerson = people.map((p) => ({ id: p.id, rows: projectInvestment(p, assumptions) }))
  const total = (perPerson[0]?.rows ?? projectInvestment({}, assumptions)).map((row, i) =>
    Object.fromEntries(
      Object.keys(row).map((key) => [key, key === 'year' ? row.year : perPerson.reduce((sum, p) => sum + p.rows[i][key], 0)]),
    ),
  )
  return { perPerson, total }
}
