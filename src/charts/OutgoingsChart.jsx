import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatCompactMoney, formatMoney } from '../lib/format.js'
import { axisProps, ChartTooltip } from './chartParts.jsx'

const ROW_HEIGHT = 32

/** Horizontal bars: every outgoing, largest first. */
export function OutgoingsChart({ outgoings, scale }) {
  if (!outgoings.length) return <p className="text-sm text-muted">No outgoings yet.</p>

  const data = outgoings.map((o) => {
    const name = o.name || 'Unnamed'
    // Personal expenses are labelled with their owner, e.g. "Fuel (Sam)".
    const shared = o.group === 'Household' || o.group === 'Mortgage'
    return { ...o, label: shared ? name : `${name} (${o.group})`, value: o.monthly * scale }
  })

  return (
    <ResponsiveContainer width="100%" height={data.length * ROW_HEIGHT + 32}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--line)" horizontal={false} />
        <XAxis type="number" {...axisProps} tickFormatter={formatCompactMoney} />
        <YAxis type="category" dataKey="label" width={170} {...axisProps} axisLine={false} interval={0} />
        <Tooltip
          cursor={{ fill: 'var(--sunken)' }}
          content={
            <ChartTooltip title={(row) => `${row.label} · ${row.category}`} format={formatMoney} />
          }
        />
        <Bar dataKey="value" name="Cost" fill="var(--s1)" radius={[0, 4, 4, 0]} maxBarSize={20}
          isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}
