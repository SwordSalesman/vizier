import { useState } from 'react'
import { fromMonthly } from '../lib/frequency.js'
import { formatMoney, formatPercent } from '../lib/format.js'
import { Card, NoPeople, StatTile, Toggle } from '../components/ui.jsx'
import { AllocationBar } from '../charts/AllocationBar.jsx'
import { OutgoingsChart } from '../charts/OutgoingsChart.jsx'

const PERIODS = [
  { value: 'weekly', label: 'Week', noun: 'week' },
  { value: 'fortnightly', label: 'Fortnight', noun: 'fortnight' },
  { value: 'monthly', label: 'Month', noun: 'month' },
  { value: 'annually', label: 'Year', noun: 'year' },
]

export function OverviewPage({ budget }) {
  const [period, setPeriod] = useState('monthly')
  const scale = fromMonthly(1, period)
  const per = `per ${PERIODS.find((p) => p.value === period).noun}`
  const money = (monthly) => formatMoney(monthly * scale)

  const overspending = budget.unallocated < 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-2">Left over after essentials, {per}</p>
          <p className={`text-5xl font-semibold tracking-tight ${budget.surplus < 0 ? 'text-critical' : ''}`}>
            {money(budget.surplus)}
          </p>
        </div>
        <Toggle value={period} onChange={setPeriod} options={PERIODS} />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Take-home pay" value={money(budget.netIncome)} detail={per} />
        <StatTile
          label="Essentials"
          value={money(budget.committed)}
          detail="Mortgage, bills and personal expenses"
        />
        <StatTile
          label="Going to the loan"
          value={money(budget.extraRepayment + budget.offsetContribution)}
          detail="Extra repayments + offset (set on Mortgage)"
        />
        <StatTile
          label="Savings rate"
          value={formatPercent(budget.savingsRate)}
          detail="Share of take-home not spent"
          tone={budget.savingsRate > 0 ? 'good' : 'bad'}
        />
      </div>

      {overspending && (
        <div className="rounded-xl border border-critical/40 bg-critical/10 px-4 py-3 text-sm">
          <strong className="font-semibold">Over budget by {money(-budget.unallocated)} {per}.</strong>{' '}
          Your outgoings and loan contributions are more than your take-home pay.
        </div>
      )}

      <Card title="Where your take-home pay goes" subtitle={`${money(budget.netIncome)} ${per}`}>
        <AllocationBar groups={budget.groups} scale={scale} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Biggest costs" subtitle={`Every outgoing, ${per}`} className="lg:col-span-3">
          <OutgoingsChart outgoings={budget.outgoings} scale={scale} />
        </Card>
        <Card
          title="People"
          subtitle={`${per} · household bills and the mortgage repayment are split evenly`}
          className="lg:col-span-2"
        >
          <PeopleTable people={budget.people} money={money} />
        </Card>
      </div>
    </div>
  )
}

function PeopleTable({ people, money }) {
  if (!people.length) return <NoPeople />
  // Deductions shown with a minus sign; null means unknown (income entered as take-home).
  const minus = (value) => (value == null ? '—' : value > 0 ? `−${money(value)}` : money(0))
  const rows = [
    ['Gross income', (p) => money(p.gross)],
    ['Tax + Medicare', (p) => minus(p.tax)],
    ['HECS repayment', (p) => minus(p.hecs)],
    ['Take-home', (p) => money(p.net), true],
    ['Personal expenses', (p) => minus(p.expenses)],
    ['Share of household bills', (p) => minus(p.billsShare)],
    ['Share of mortgage repayment', (p) => minus(p.mortgageShare)],
    ['Left after essentials', (p) => money(p.available), true],
    ['Extra to the loan / offsets', (p) => minus(p.toLoan)],
    ['Investments', (p) => minus(p.investmentContribution)],
    ['Unallocated', (p) => <span className={p.remaining < 0 ? 'text-critical' : ''}>{money(p.remaining)}</span>, true],
    ['HECS paid off in', (p) => hecsLabel(p)],
  ]

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-muted">
          <th className="pb-2 font-medium" />
          {people.map((p) => (
            <th key={p.id} className="pb-2 text-right font-medium text-ink-2">
              {p.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="tabular-nums">
        {rows.map(([label, cell, strong]) => (
          <tr key={label} className="border-t border-line">
            <td className="py-2 text-ink-2">{label}</td>
            {people.map((p) => (
              <td key={p.id} className={`py-2 text-right ${strong ? 'font-semibold' : ''}`}>
                {cell(p)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function hecsLabel(person) {
  if (!person.hecsDebt) return 'No debt'
  if (person.hecs == null) return '—'
  if (person.hecs === 0) return 'Below threshold'
  if (person.hecsYearsToRepay == null) return '50+ yrs'
  return `~${person.hecsYearsToRepay} ${person.hecsYearsToRepay === 1 ? 'yr' : 'yrs'}`
}
