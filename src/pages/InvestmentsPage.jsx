import { useMemo } from 'react'
import { projectHousehold } from '../lib/investments.js'
import { patchPerson } from '../lib/updates.js'
import { formatMoney } from '../lib/format.js'
import { Card, Field, NoPeople, NumberInput, SliderField, StatTile, Toggle } from '../components/ui.jsx'
import { InvestmentChart } from '../charts/InvestmentChart.jsx'

const DIVIDEND_OPTIONS = [
  { value: true, label: 'Reinvest' },
  { value: false, label: 'Pay out' },
]

export function InvestmentsPage({ data, setData, budget }) {
  const assumptions = data.investments
  const setAssumptions = (patch) => setData((d) => ({ ...d, investments: { ...d.investments, ...patch } }))
  const setPerson = (id, patch) => setData((d) => patchPerson(d, id, patch))
  const projection = useMemo(() => projectHousehold(data.people, assumptions), [data.people, assumptions])
  const end = projection.total.at(-1)
  const years = `${end.year} ${end.year === 1 ? 'yr' : 'yrs'}`

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <div>
        <Assumptions assumptions={assumptions} onChange={setAssumptions} />
      </div>

      <div className="min-w-0 space-y-6">
        <Card title="Who invests what" subtitle="What each person has invested so far, and adds each month.">
          <div className="space-y-4">
            {!budget.people.length && <NoPeople />}
            {budget.people.map((person, i) => (
              <PersonInvestment
                key={person.id}
                person={person}
                worth={projection.perPerson[i].rows.at(-1).balance}
                years={years}
                onChange={(patch) => setPerson(person.id, patch)}
              />
            ))}
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile label={`Worth in ${years}`} value={formatMoney(end.balance)} detail={`From ${formatMoney(end.start)} today`} tone="good" />
          <StatTile label="Contributions" value={formatMoney(end.contributed)} detail={`${formatMoney(budget.investmentContribution)} / month`} />
          <StatTile label="Growth" value={formatMoney(end.growth)} detail={`${assumptions.growthRate}% a year`} />
          <StatTile
            label="Dividends"
            value={formatMoney(end.dividends)}
            detail={assumptions.reinvestDividends ? 'Reinvested' : 'Paid out, not in the total'}
          />
        </div>

        <Card title="Value over time" subtitle="The household's investments, and what they're made of">
          <InvestmentChart rows={projection.total} reinvestDividends={assumptions.reinvestDividends} />
        </Card>
      </div>
    </div>
  )
}

function Assumptions({ assumptions, onChange }) {
  return (
    <Card title="Assumptions" subtitle="The same for everyone's investments.">
      <div className="space-y-4">
        <Field label="Expected growth" hint="How much the investments themselves grow in value each year.">
          <NumberInput value={assumptions.growthRate} onChange={(growthRate) => onChange({ growthRate })} suffix="% / yr" step="0.1" />
        </Field>
        <Field label="Dividend yield" hint="Dividends paid each year, as a share of the balance.">
          <NumberInput value={assumptions.dividendYield} onChange={(dividendYield) => onChange({ dividendYield })} suffix="% / yr" step="0.1" />
        </Field>
        <div>
          <div className="mb-1 text-xs font-medium text-ink-2">Dividends</div>
          <Toggle
            value={assumptions.reinvestDividends}
            onChange={(reinvestDividends) => onChange({ reinvestDividends })}
            options={DIVIDEND_OPTIONS}
          />
        </div>
        <Field label="Project ahead">
          <NumberInput value={assumptions.years} onChange={(years) => onChange({ years })} suffix="yrs" min="1" max="60" />
        </Field>
        <p className="text-xs text-muted">
          Contributions go in monthly and returns compound monthly. Figures are before tax and fees, and not
          adjusted for inflation. Paid-out dividends aren't counted as income in your budget.
        </p>
      </div>
    </Card>
  )
}

function PersonInvestment({ person, worth, years, onChange }) {
  // Slider range: enough to cover what's unallocated plus what they already invest, at least $2k.
  const max = Math.max(2000, Math.ceil((person.remaining + person.investmentContribution) / 500) * 500)
  return (
    <div className="rounded-lg border border-line p-4">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <h3 className="font-semibold">{person.name}</h3>
        <p className="text-sm text-ink-2">
          Worth <strong className="text-ink">{formatMoney(worth)}</strong> in {years}
        </p>
      </div>
      <div className="grid gap-x-8 gap-y-5 md:grid-cols-[12rem_1fr]">
        <Field label="Invested so far">
          <NumberInput value={person.investmentBalance} onChange={(investmentBalance) => onChange({ investmentBalance })} prefix="$" />
        </Field>
        <SliderField
          label="Monthly contribution"
          hint={`${formatMoney(person.remaining)} / month still unallocated.`}
          value={person.investmentContribution}
          onChange={(investmentContribution) => onChange({ investmentContribution })}
          max={max}
        />
      </div>
    </div>
  )
}
