import { formatMoney, formatPercent } from '../lib/format.js'

// Each broad group gets one hue; its parts are shades of that hue.
const FIXED_HUES = { mortgage: '--s1', investments: '--s7', household: '--s2', unallocated: '--muted' }
const PERSON_HUES = ['--s3', '--s5', '--s4', '--s6']
// Strength of each successive shade, mixed toward the surface colour.
const SHADE_STRENGTH = [100, 78, 60, 46, 36, 28, 22]

const shade = (hue, index) =>
  `color-mix(in oklab, var(${hue}) ${SHADE_STRENGTH[Math.min(index, SHADE_STRENGTH.length - 1)]}%, var(--surface))`

/** Assign hues by position before empty groups are hidden, so colours stay put. */
function withColours(groups) {
  let personIndex = 0
  return groups.map((group) => {
    const hue = FIXED_HUES[group.key] ?? PERSON_HUES[personIndex++ % PERSON_HUES.length]
    return { ...group, colour: shade(hue, 0), parts: group.parts.map((p, i) => ({ ...p, colour: shade(hue, i) })) }
  })
}

/**
 * Take-home pay split into broad groups (mortgage, household, each person,
 * unallocated), each split into its parts. `groups` come from
 * buildBudget().groups; `scale` converts monthly → the chosen period.
 */
export function AllocationBar({ groups, scale }) {
  const visible = withColours(groups).filter((g) => g.total > 0)
  const total = visible.reduce((sum, g) => sum + g.total, 0)
  if (total <= 0) return <p className="text-sm text-muted">Add income to see where it goes.</p>

  const width = (value) => `${(value / total) * 100}%`

  return (
    <div>
      {/* Group names above the bar, aligned to each group's width */}
      <div className="mb-1.5 flex gap-1 text-xs">
        {visible.map((g) => {
          const share = g.total / total
          return (
            <div key={g.key} style={{ width: width(g.total) }} className="min-w-0 whitespace-nowrap">
              {share >= 0.1 && <span className="font-medium text-ink">{g.label} </span>}
              {share >= 0.04 && <span className="text-muted">{formatPercent(share)}</span>}
            </div>
          )
        })}
      </div>

      <div className="flex h-8 gap-1" role="img" aria-label="Where take-home pay goes">
        {visible.map((g) => (
          <div key={g.key} className="flex gap-0.5 overflow-hidden rounded" style={{ width: width(g.total) }}>
            {g.parts.map((p) => (
              <div
                key={p.key}
                style={{ width: `${(p.value / g.total) * 100}%`, background: p.colour }}
                title={`${g.label} · ${p.label}: ${formatMoney(p.value * scale)} (${formatPercent(p.value / total)})`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-x-8 gap-y-6" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
        {visible.map((g) => (
          <div key={g.key}>
            <div className="mb-2 flex items-center justify-between gap-3 border-b border-line pb-2 text-sm">
              <span className="flex items-center gap-2 font-semibold">
                <span className="size-2.5 rounded-sm" style={{ background: g.colour }} />
                {g.label}
              </span>
              <span className="font-semibold tabular-nums">{formatMoney(g.total * scale)}</span>
            </div>
            {g.key !== 'unallocated' && (
              <ul className="space-y-1.5">
                {g.parts.map((p) => (
                  <li key={p.key} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2 text-ink-2">
                      <span className="size-2.5 shrink-0 rounded-sm" style={{ background: p.colour }} />
                      {p.label}
                    </span>
                    <span className="tabular-nums">{formatMoney(p.value * scale)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
