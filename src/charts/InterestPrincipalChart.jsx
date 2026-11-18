import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatCompactMoney, formatMoney } from '../lib/format.js'
import { Toggle } from '../components/ui.jsx'
import { axisProps, ChartLegend, ChartTooltip, gridProps } from './chartParts.jsx'

const PRINCIPAL = { label: 'Principal', color: 'var(--s1)' }
const INTEREST = { label: 'Interest', color: 'var(--s2)' }

/** Interest vs principal per loan year, or cumulative over the loan. */
export function InterestPrincipalChart({ years }) {
  const [view, setView] = useState('yearly')
  const tooltip = <ChartTooltip title={(row) => `Year ${row.year}`} format={formatMoney} />
  const xAxis = <XAxis dataKey="year" {...axisProps} />
  const yAxis = <YAxis {...axisProps} axisLine={false} width={64} tickFormatter={formatCompactMoney} />

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChartLegend items={[PRINCIPAL, INTEREST]} />
        <Toggle
          value={view}
          onChange={setView}
          options={[
            { value: 'yearly', label: 'Per year' },
            { value: 'cumulative', label: 'Cumulative' },
          ]}
        />
      </div>
      <ResponsiveContainer width="100%" height={300} className="mt-3">
        {view === 'yearly' ? (
          <BarChart data={years} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap={2}>
            <CartesianGrid {...gridProps} />
            {xAxis}
            {yAxis}
            <Tooltip cursor={{ fill: 'var(--sunken)' }} content={tooltip} />
            <Bar dataKey="principal" name="Principal" stackId="a" fill={PRINCIPAL.color} maxBarSize={24}
              stroke="var(--surface)" strokeWidth={1} isAnimationActive={false} />
            <Bar dataKey="interest" name="Interest" stackId="a" fill={INTEREST.color} maxBarSize={24}
              stroke="var(--surface)" strokeWidth={1} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        ) : (
          <LineChart data={years} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid {...gridProps} />
            {xAxis}
            {yAxis}
            <Tooltip cursor={{ stroke: 'var(--line-strong)' }} content={tooltip} />
            <Line dataKey="cumPrincipal" name="Principal paid" stroke={PRINCIPAL.color} strokeWidth={2}
              dot={false} isAnimationActive={false} />
            <Line dataKey="cumInterest" name="Interest paid" stroke={INTEREST.color} strokeWidth={2}
              dot={false} isAnimationActive={false} />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
