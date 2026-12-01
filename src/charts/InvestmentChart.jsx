import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatCompactMoney, formatMoney } from '../lib/format.js'
import { axisProps, ChartLegend, ChartTooltip, gridProps } from './chartParts.jsx'

const SERIES = [
  { key: 'start', label: 'Invested today', color: 'var(--muted)' },
  { key: 'contributed', label: 'Contributions', color: 'var(--s7)' },
  { key: 'growth', label: 'Growth', color: 'var(--s3)' },
  { key: 'dividends', label: 'Reinvested dividends', color: 'var(--s4)' },
]

/** Stacked areas: what the household's investments are made of, year by year. */
export function InvestmentChart({ rows, reinvestDividends }) {
  const series = reinvestDividends ? SERIES : SERIES.slice(0, -1)
  return (
    <div>
      <ChartLegend items={series} />
      <ResponsiveContainer width="100%" height={300} className="mt-3">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="year" type="number" domain={[0, 'dataMax']} allowDecimals={false} {...axisProps} tickFormatter={(y) => `${y}y`} />
          <YAxis {...axisProps} axisLine={false} width={64} tickFormatter={formatCompactMoney} />
          <Tooltip
            cursor={{ stroke: 'var(--line-strong)' }}
            content={<ChartTooltip title={(row) => `Year ${row.year}`} format={formatMoney} />}
          />
          {series.map((s) => (
            <Area key={s.key} dataKey={s.key} name={s.label} stackId="value" stroke={s.color} fill={s.color}
              fillOpacity={0.25} isAnimationActive={false} />
          ))}
          <Line dataKey="balance" name="Total" stroke="var(--ink)" strokeWidth={0} dot={false} activeDot={false}
            isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
