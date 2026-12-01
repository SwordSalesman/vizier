import { FREQUENCIES, FREQUENCY_OPTIONS } from '../lib/frequency.js'
import { PAY_FREQUENCIES, mainOffsetFlow, paycheckSplit } from '../lib/paycheck.js'
import { patchPerson } from '../lib/updates.js'
import { formatMoney, formatPercent } from '../lib/format.js'
import { Card, NoPeople, Select, Toggle } from '../components/ui.jsx'

const DESTINATION_COLOURS = {
  main: 'var(--s1)',
  personal: 'var(--s3)',
  invest: 'var(--s7)',
  spending: 'var(--s4)',
}

const PAY_OPTIONS = FREQUENCY_OPTIONS.filter((o) => PAY_FREQUENCIES.includes(o.value))

const BILLS_OPTIONS = [
  { value: 'main-offset', label: 'Main offset' },
  { value: 'spending', label: 'Spending accounts' },
]

export function PaycheckPage({ data, setData, budget }) {
  const billsPaidFrom = data.settings.billsPaidFrom
  const splits = budget.people.map((p) => paycheckSplit(p, billsPaidFrom))
  const setPayFrequency = (id, payFrequency) => setData((d) => patchPerson(d, id, { payFrequency }))
  const setBillsPaidFrom = (value) =>
    setData((d) => ({ ...d, settings: { ...d.settings, billsPaidFrom: value } }))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Where to send each pay</h1>
          <p className="mt-1 text-sm text-ink-2">
            Set these as automatic transfers for when each pay lands. Amounts come from the Expenses,
            Mortgage and Investments tabs.
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm text-ink-2">
          Household bills paid from
          <Toggle value={billsPaidFrom} onChange={setBillsPaidFrom} options={BILLS_OPTIONS} />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {splits.map((split) => (
          <PersonSplit key={split.id} split={split} onPayFrequency={(f) => setPayFrequency(split.id, f)} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Side by side" subtitle="Per month, so different pay cycles compare fairly" className="lg:col-span-3">
          <ComparisonTable splits={splits} />
        </Card>
        <Card title="Main offset" subtitle="The shared house fund, per month" className="lg:col-span-2">
          <MainOffsetSummary flow={mainOffsetFlow(budget, billsPaidFrom)} budget={budget} billsPaidFrom={billsPaidFrom} />
        </Card>
      </div>
    </div>
  )
}

function PersonSplit({ split, onPayFrequency }) {
  const pay = split.perPaycheck
  const takeHome = pay(split.takeHome)
  const cycle = FREQUENCIES[split.payFrequency].label.toLowerCase()
  const visible = split.destinations.filter((d) => d.monthly > 0)
  const spending = split.destinations.find((d) => d.key === 'spending')

  return (
    <Card
      title={split.name}
      actions={
        <label className="flex items-center gap-2 text-xs text-ink-2">
          Paid
          <Select value={split.payFrequency} onChange={onPayFrequency} options={PAY_OPTIONS} className="w-36" />
        </label>
      }
    >
      <p className="text-4xl font-semibold tracking-tight">{formatMoney(takeHome)}</p>
      <p className="text-sm text-ink-2">take-home per {cycle} pay</p>

      {takeHome > 0 && (
        <div className="mt-4 flex h-2.5 gap-0.5" role="img" aria-label="Pay split">
          {visible.map((d) => (
            <div
              key={d.key}
              className="rounded-full"
              style={{ width: `${(d.monthly / split.takeHome) * 100}%`, background: DESTINATION_COLOURS[d.key] }}
            />
          ))}
        </div>
      )}

      <div className="mt-5 divide-y divide-line">
        {split.destinations.map((d) => (
          <div key={d.key} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-baseline justify-between gap-4">
              <span className="flex items-center gap-2 font-medium">
                <span className="size-2.5 rounded-sm" style={{ background: DESTINATION_COLOURS[d.key] }} />
                {d.label}
              </span>
              <span className="flex items-baseline gap-2">
                <span className="text-xs text-muted">
                  {split.takeHome > 0 && formatPercent(Math.max(0, d.monthly) / split.takeHome)}
                </span>
                <span className={`text-lg font-semibold tabular-nums ${d.monthly < 0 ? 'text-critical' : ''}`}>
                  {formatMoney(pay(d.monthly))}
                </span>
              </span>
            </div>
            {d.lines.length > 0 && (
              <ul className="mt-1 space-y-0.5 pl-4.5 text-xs text-ink-2">
                {d.lines.map((line) => (
                  <li key={line.label} className="flex justify-between gap-4">
                    <span>{line.label}</span>
                    <span className={`tabular-nums ${line.monthly < 0 ? 'text-critical' : ''}`}>
                      {formatMoney(pay(line.monthly))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {spending.monthly < 0 && (
        <p className="mt-4 rounded-lg bg-critical/10 px-3 py-2 text-sm text-critical">
          {split.name}'s transfers are more than their pay. Lower their contributions on the Mortgage tab.
        </p>
      )}
    </Card>
  )
}

function ComparisonTable({ splits }) {
  if (!splits.length) return <NoPeople />
  const keys = splits[0]?.destinations.map((d) => ({ key: d.key, label: d.label })) ?? []
  const amount = (split, key) => split.destinations.find((d) => d.key === key).monthly
  const household = (fn) => splits.reduce((sum, s) => sum + fn(s), 0)

  const rows = [
    { label: 'Take-home', value: (s) => s.takeHome, strong: true },
    ...keys.map(({ key, label }) => ({ label, value: (s) => amount(s, key), colour: DESTINATION_COLOURS[key] })),
  ]

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-xs text-muted">
          <th />
          {splits.map((s) => (
            <th key={s.id} className="pb-2 text-right font-medium text-ink-2">
              {s.name}
            </th>
          ))}
          {splits.length > 1 && <th className="pb-2 text-right font-medium text-ink-2">Household</th>}
        </tr>
      </thead>
      <tbody className="tabular-nums">
        {rows.map((row) => (
          <tr key={row.label} className="border-t border-line">
            <td className="py-2 text-ink-2">
              <span className="flex items-center gap-2">
                {row.colour && <span className="size-2.5 rounded-sm" style={{ background: row.colour }} />}
                {row.label}
              </span>
            </td>
            {splits.map((s) => (
              <td key={s.id} className={`py-2 text-right ${row.strong ? 'font-semibold' : ''}`}>
                {formatMoney(row.value(s))}
              </td>
            ))}
            {splits.length > 1 && (
              <td className={`py-2 text-right ${row.strong ? 'font-semibold' : ''}`}>
                {formatMoney(household(row.value))}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function MainOffsetSummary({ flow, budget, billsPaidFrom }) {
  const outgoings = [
    ['Scheduled repayment', budget.mortgageRepayment],
    ['Extra repayments', budget.extraRepayment],
    ...(billsPaidFrom === 'main-offset' ? [['Household bills', budget.bills]] : []),
  ].filter(([, value]) => value > 0)

  return (
    <dl className="space-y-2 text-sm tabular-nums">
      <div className="flex justify-between">
        <dt className="text-ink-2">Paid in by everyone</dt>
        <dd className="font-medium">{formatMoney(flow.in)}</dd>
      </div>
      {outgoings.map(([label, value]) => (
        <div key={label} className="flex justify-between">
          <dt className="text-ink-2">{label} out</dt>
          <dd>−{formatMoney(value)}</dd>
        </div>
      ))}
      <div className="flex justify-between border-t border-line pt-2">
        <dt className="font-medium">Grows by</dt>
        <dd className="font-semibold text-good">{formatMoney(flow.growth)}</dd>
      </div>
    </dl>
  )
}
