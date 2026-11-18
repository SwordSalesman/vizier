import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatCompactMoney, formatMoney, monthsFromNow } from '../lib/format.js'
import { axisProps, ChartLegend, ChartTooltip, gridProps } from './chartParts.jsx'

const SERIES = {
  plan: { label: 'Loan balance — your plan', color: 'var(--s1)' },
  baseline: { label: 'Loan balance — minimum repayments', color: 'var(--muted)' },
  offset: { label: 'Offset balance — your plan', color: 'var(--s3)' },
}

/** Merge two monthly schedules into one row per month for charting. */
function toRows(baseline, plan) {
  const length = Math.max(baseline.schedule.length, plan.schedule.length)
  return Array.from({ length }, (_, month) => ({
    month,
    year: month / 12,
    plan: plan.schedule[month]?.balance ?? null,
    baseline: baseline.schedule[month]?.balance ?? null,
    offset: plan.schedule[month]?.offset ?? null,
  }))
}

export function LoanBalanceChart({ baseline, plan }) {
  const rows = toRows(baseline, plan)
  const showOffset = rows.some((r) => r.offset > 0)
  const legend = [SERIES.plan, SERIES.baseline, ...(showOffset ? [SERIES.offset] : [])]
  // A tick every 5 years.
  const lastYear = Math.ceil(rows.at(-1).year)
  const ticks = Array.from({ length: Math.floor(lastYear / 5) + 1 }, (_, i) => i * 5)

  return (
    <div>
      <ChartLegend items={legend.map((s) => ({ ...s, line: true }))} />
      <ResponsiveContainer width="100%" height={300} className="mt-3">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis
            dataKey="year"
            type="number"
            domain={[0, 'dataMax']}
            ticks={ticks}
            {...axisProps}
            tickFormatter={(y) => `${y}y`}
          />
          <YAxis {...axisProps} axisLine={false} width={64} tickFormatter={formatCompactMoney} />
          <Tooltip
            cursor={{ stroke: 'var(--line-strong)' }}
            content={
              <ChartTooltip
                title={(row) => `${monthsFromNow(row.month)} · year ${Math.ceil(row.year) || 0}`}
                format={formatMoney}
              />
            }
          />
          <Line
            dataKey="baseline"
            name="Minimum repayments"
            stroke={SERIES.baseline.color}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          {showOffset && (
            <Line
              dataKey="offset"
              name="Offset"
              stroke={SERIES.offset.color}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          )}
          <Area
            dataKey="plan"
            name="Your plan"
            stroke={SERIES.plan.color}
            fill={SERIES.plan.color}
            fillOpacity={0.1}
            strokeWidth={2}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
