import { useMemo } from 'react'
import { FREQUENCY_OPTIONS } from '../lib/frequency.js'
import { amortisedRepayment, compareLoanPlans, summariseByYear } from '../lib/mortgage.js'
import { patchPerson, setRepaymentShare } from '../lib/updates.js'
import { formatDuration, formatMoney, formatPercent, monthsFromNow } from '../lib/format.js'
import { Card, Field, NoPeople, NumberInput, Select, StatTile } from '../components/ui.jsx'
import { LoanBalanceChart } from '../charts/LoanBalanceChart.jsx'
import { InterestPrincipalChart } from '../charts/InterestPrincipalChart.jsx'

const REPAYMENT_FREQUENCIES = FREQUENCY_OPTIONS.filter((o) =>
  ['weekly', 'fortnightly', 'monthly'].includes(o.value),
)

export function MortgagePage({ data, setData, budget }) {
  const loan = data.mortgage
  const setLoan = (patch) => setData((d) => ({ ...d, mortgage: { ...d.mortgage, ...patch } }))
  const setPerson = (id, patch) => setData((d) => patchPerson(d, id, patch))
  const setShare = (id, percent) => setData((d) => ({ ...d, people: setRepaymentShare(d.people, id, percent) }))

  const { extraRepayment, offsetContribution } = budget
  const result = useMemo(
    () => compareLoanPlans(loan, { extraRepayment, offsetContribution }),
    [loan, extraRepayment, offsetContribution],
  )
  const years = useMemo(() => summariseByYear(result.plan.schedule), [result])

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <div className="space-y-6">
        <LoanDetails loan={loan} setLoan={setLoan} />
      </div>

      <div className="min-w-0 space-y-6">
        <PlanControls budget={budget} setPerson={setPerson} setShare={setShare} />
        {loan.balance > 0 ? (
          <>
            <PlanSummary result={result} />
            <Card title="Loan balance over time" subtitle="Your plan compared with minimum repayments only">
              <LoanBalanceChart baseline={result.baseline} plan={result.plan} />
            </Card>
            <Card title="Interest vs principal" subtitle="What each year of your plan's repayments pays for">
              <InterestPrincipalChart years={years} />
              {result.plan.offsetPayout > 0 && (
                <p className="mt-3 text-sm text-ink-2">
                  In {monthsFromNow(result.plan.months)} your offset covers the remaining{' '}
                  <strong className="text-ink">{formatMoney(result.plan.offsetPayout)}</strong>, so the loan can
                  be closed from it. That last lump isn't shown above.
                </p>
              )}
              <YearlyTable years={years} />
            </Card>
          </>
        ) : (
          <Card>
            <p className="text-sm text-ink-2">Enter your loan balance to see a payoff projection.</p>
          </Card>
        )}
      </div>
    </div>
  )
}

function LoanDetails({ loan, setLoan }) {
  const minimum = amortisedRepayment(loan.balance, loan.interestRate, loan.remainingYears)
  const repaid = loan.originalAmount - loan.balance
  const repaidShare = loan.originalAmount > 0 ? Math.max(0, repaid / loan.originalAmount) : 0

  return (
    <Card title="Loan details">
      <div className="space-y-4">
        <Field label="Original loan amount">
          <NumberInput value={loan.originalAmount} onChange={(originalAmount) => setLoan({ originalAmount })} prefix="$" />
        </Field>
        <Field label="Loan remaining">
          <NumberInput value={loan.balance} onChange={(balance) => setLoan({ balance })} prefix="$" />
        </Field>

        {loan.originalAmount > 0 && (
          <div>
            <div className="mb-1 flex justify-between text-xs text-ink-2">
              <span>Repaid so far</span>
              <span className="tabular-nums">
                {formatMoney(Math.max(0, repaid))} · {formatPercent(repaidShare)}
              </span>
            </div>
            <div className="h-2 rounded-full bg-sunken">
              <div className="h-2 rounded-full bg-accent" style={{ width: `${Math.min(100, repaidShare * 100)}%` }} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Interest rate">
            <NumberInput value={loan.interestRate} onChange={(interestRate) => setLoan({ interestRate })} suffix="% p.a." step="0.01" />
          </Field>
          <Field label="Term remaining">
            <NumberInput value={loan.remainingYears} onChange={(remainingYears) => setLoan({ remainingYears })} suffix="yrs" />
          </Field>
        </div>
        <Field
          label="Scheduled repayment"
          hint={`Leave blank to use the minimum: ${formatMoney(minimum)} / month.`}
        >
          <div className="grid grid-cols-[1fr_8.5rem] gap-2">
            <NumberInput value={loan.repayment} onChange={(repayment) => setLoan({ repayment })} prefix="$" />
            <Select
              value={loan.repaymentFrequency}
              onChange={(repaymentFrequency) => setLoan({ repaymentFrequency })}
              options={REPAYMENT_FREQUENCIES}
            />
          </div>
        </Field>
        <Field label="Current offset balance" hint="Total across the main and personal offset accounts.">
          <NumberInput value={loan.offsetBalance} onChange={(offsetBalance) => setLoan({ offsetBalance })} prefix="$" />
        </Field>
      </div>
    </Card>
  )
}

function PlanControls({ budget, setPerson, setShare }) {
  const { extraRepayment, offsetContribution, unallocated } = budget
  return (
    <Card
      title="Who pays what"
      subtitle="Each person's share of the scheduled repayment, plus what they put toward the loan each month on top of it. Household bills are split evenly."
    >
      <div className="space-y-4">
        {!budget.people.length && <NoPeople />}
        {budget.people.map((person) => (
          <PersonPlan
            key={person.id}
            person={person}
            onChange={(patch) => setPerson(person.id, patch)}
            onShareChange={(percent) => setShare(person.id, percent)}
            canChangeShare={budget.people.length > 1}
          />
        ))}
      </div>
      <p className="mt-5 rounded-lg bg-sunken px-3 py-2 text-sm text-ink-2">
        Household total: <strong className="text-ink">{formatMoney(extraRepayment)}</strong> in extra repayments
        and <strong className="text-ink">{formatMoney(offsetContribution)}</strong> into offsets each month.{' '}
        {unallocated >= 0 ? (
          <>
            <strong className="text-ink">{formatMoney(unallocated)}</strong> is still unallocated.
          </>
        ) : (
          <strong className="text-critical">The household is {formatMoney(-unallocated)} over budget.</strong>
        )}
      </p>
    </Card>
  )
}

function PersonPlan({ person, onChange, onShareChange, canChangeShare }) {
  // Slider range: enough to cover this person's whole surplus, at least $2k.
  const max = Math.max(2000, Math.ceil(person.available / 500) * 500)
  const essentials = person.expenses + person.billsShare + person.mortgageShare
  const sharePercent = Math.round(person.repaymentPercent * 1000) / 10

  return (
    <div className="rounded-lg border border-line p-4">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <h3 className="font-semibold">{person.name}</h3>
        <dl className="grid grid-cols-4 gap-x-6 text-right">
          <BudgetFigure label="Take-home" value={person.net} />
          <BudgetFigure
            label="Essentials"
            value={-essentials}
            title={`Personal ${formatMoney(person.expenses)} + bills share ${formatMoney(person.billsShare)} + repayment share ${formatMoney(person.mortgageShare)}`}
          />
          <BudgetFigure label="Extra to loan" value={-person.toLoan} />
          <BudgetFigure label="Unallocated" value={person.remaining} strong />
        </dl>
      </div>
      <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
        <PlanSlider
          label="Share of scheduled repayment"
          hint={`${formatMoney(person.mortgageShare)} / month, paid into the main offset.`}
          value={sharePercent}
          onChange={onShareChange}
          max={100}
          step={1}
          suffix="%"
          disabled={!canChangeShare}
        />
        <PlanSlider
          label="Extra repayment"
          hint="Paid straight off the loan principal."
          value={person.extraRepayment}
          onChange={(extraRepayment) => onChange({ extraRepayment })}
          max={max}
        />
        <PlanSlider
          label="Main offset savings"
          hint="Into the shared house fund, on top of the repayment share."
          value={person.mainOffsetContribution}
          onChange={(mainOffsetContribution) => onChange({ mainOffsetContribution })}
          max={max}
        />
        <PlanSlider
          label="Personal offset savings"
          hint="Into this person's own offset. Still reduces interest."
          value={person.personalOffsetContribution}
          onChange={(personalOffsetContribution) => onChange({ personalOffsetContribution })}
          max={max}
        />
      </div>
    </div>
  )
}

function BudgetFigure({ label, value, strong, title }) {
  const negative = value < -0.5
  const text = negative ? `−${formatMoney(-value)}` : formatMoney(value)
  return (
    <div title={title}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`text-sm tabular-nums ${strong ? 'font-semibold' : ''} ${strong && negative ? 'text-critical' : ''}`}>
        {text}
      </dd>
    </div>
  )
}

function PlanSlider({ label, hint, value, onChange, max, step = 50, suffix = '/mth', disabled = false }) {
  const money = suffix !== '%'
  return (
    <div className={disabled ? 'opacity-60' : ''}>
      <div className="mb-1.5 text-sm font-medium">{label}</div>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={max}
          step={step}
          value={Math.min(value, max)}
          onChange={(e) => onChange(Number(e.target.value))}
          className="min-w-0 flex-1"
          aria-label={label}
          disabled={disabled}
        />
        <NumberInput
          value={value}
          onChange={onChange}
          prefix={money ? '$' : undefined}
          suffix={suffix}
          className={money ? 'w-36' : 'w-24'}
          step={step}
          disabled={disabled}
          aria-label={`${label} amount`}
        />
      </div>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  )
}

function PlanSummary({ result }) {
  const { plan, baseline, interestSaved, monthsSaved } = result

  if (!plan.paidOff) {
    return (
      <div className="rounded-xl border border-critical/40 bg-critical/10 px-4 py-3 text-sm">
        <strong className="font-semibold">This loan never gets paid off.</strong> The repayments of{' '}
        {formatMoney(result.monthlyRepayment)} / month don't cover the interest. Increase the repayment or
        check the loan details.
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <StatTile label="Debt-free in" value={formatDuration(plan.months)} detail={monthsFromNow(plan.months)} />
      <StatTile
        label="Time saved"
        value={formatDuration(monthsSaved)}
        detail={`vs ${formatDuration(baseline.months)} on minimum repayments`}
        tone={monthsSaved > 0 ? 'good' : undefined}
      />
      <StatTile label="Total interest" value={formatMoney(plan.totalInterest)} detail="Over the rest of the loan" />
      <StatTile
        label="Interest saved"
        value={formatMoney(interestSaved)}
        detail={`vs ${formatMoney(baseline.totalInterest)} on minimum repayments`}
        tone={interestSaved > 0 ? 'good' : undefined}
      />
    </div>
  )
}

function YearlyTable({ years }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer text-ink-2 hover:text-ink">Show year-by-year table</summary>
      <div className="mt-3 max-h-80 overflow-auto">
        <table className="w-full tabular-nums">
          <thead className="sticky top-0 bg-surface text-xs text-muted">
            <tr>
              {['Year', 'Principal', 'Interest', 'Loan balance', 'Offset'].map((h, i) => (
                <th key={h} className={`py-2 font-medium ${i ? 'text-right' : 'text-left'}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {years.map((y) => (
              <tr key={y.year} className="border-t border-line">
                <td className="py-1.5">{y.year}</td>
                <td className="py-1.5 text-right">{formatMoney(y.principal)}</td>
                <td className="py-1.5 text-right">{formatMoney(y.interest)}</td>
                <td className="py-1.5 text-right">{formatMoney(y.balance)}</td>
                <td className="py-1.5 text-right">{formatMoney(y.offset)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
