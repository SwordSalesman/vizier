// Shared chart styling so every chart reads as one system.

export const axisProps = {
  stroke: 'var(--line-strong)',
  tick: { fill: 'var(--muted)', fontSize: 12 },
  tickLine: false,
}

export const gridProps = { stroke: 'var(--line)', vertical: false }

/** Legend: colored key beside ink-colored text. */
export function ChartLegend({ items }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-2">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            className={item.line ? 'h-0.5 w-3.5 rounded-full' : 'size-2.5 rounded-sm'}
            style={{ background: item.color }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

/** Tooltip body for Recharts' `content` prop. */
export function ChartTooltip({ active, payload, title, format }) {
  if (!active || !payload?.length) return null
  const rows = payload.filter((p) => p.value != null)
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-md">
      {title && <div className="mb-1 font-medium text-ink">{title(payload[0].payload)}</div>}
      {rows.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-2">
            <span className="size-2 rounded-sm" style={{ background: p.color }} />
            {p.name}
          </span>
          <span className="font-medium tabular-nums text-ink">{format(p.value)}</span>
        </div>
      ))}
    </div>
  )
}
