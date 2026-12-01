import { useState } from 'react'
import { FREQUENCY_OPTIONS, sumMonthly } from '../lib/frequency.js'
import { CATEGORIES } from '../lib/categories.js'
import { newItem } from '../lib/defaults.js'
import { moveItem, shiftItem } from '../lib/updates.js'
import { formatMoney } from '../lib/format.js'
import { categoryColour } from './categoryColours.js'
import { Button, NumberInput, RemoveButton, Select, TextInput } from './ui.jsx'

/**
 * Editable list of `{ name, category, amount, frequency }` rows (bills,
 * expenses). Rows can be reordered by dragging the handle, or with the
 * arrow keys while the handle is focused.
 */
export function ItemListEditor({ items, onChange, defaultCategory, placeholder = 'e.g. Electricity' }) {
  const [draggingId, setDraggingId] = useState(null)

  const update = (id, patch) => onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)))
  const remove = (id) => onChange(items.filter((i) => i.id !== id))
  const add = () => onChange([...items, newItem(defaultCategory)])

  const drag = {
    start(e, id) {
      setDraggingId(id)
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', id)
      // Show the whole row as the drag preview, not just the handle.
      e.dataTransfer.setDragImage(e.currentTarget.closest('[data-row]'), 16, 20)
    },
    // Reorder live as the dragged row passes over others.
    over(e, id) {
      if (!draggingId) return
      e.preventDefault()
      if (id !== draggingId) onChange(moveItem(items, draggingId, id))
    },
    end: () => setDraggingId(null),
  }

  const onHandleKey = (e, id) => {
    const direction = { ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (!direction) return
    e.preventDefault()
    onChange(shiftItem(items, id, direction))
    // Keep focus on the moved row's handle after re-render.
    requestAnimationFrame(() => document.querySelector(`[data-handle="${id}"]`)?.focus())
  }

  return (
    <div>
      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              data-row
              onDragOver={(e) => drag.over(e, item.id)}
              onDrop={(e) => e.preventDefault()}
              className={`grid grid-cols-[auto_1fr_14rem_8rem_8.5rem_auto] items-center gap-2 rounded-lg transition-opacity ${
                draggingId === item.id ? 'opacity-40' : ''
              }`}
            >
              <span
                draggable
                data-handle={item.id}
                tabIndex={0}
                role="button"
                aria-label={`Reorder ${item.name || 'item'} (arrow keys)`}
                title="Drag to reorder"
                onDragStart={(e) => drag.start(e, item.id)}
                onDragEnd={drag.end}
                onKeyDown={(e) => onHandleKey(e, item.id)}
                className="cursor-grab rounded-md p-1.5 text-muted outline-none hover:bg-sunken hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40 active:cursor-grabbing"
              >
                <GripIcon />
              </span>
              <TextInput
                value={item.name}
                onChange={(name) => update(item.id, { name })}
                placeholder={placeholder}
                aria-label="Name"
              />
              <CategorySelect value={item.category} onChange={(category) => update(item.id, { category })} />
              <NumberInput
                value={item.amount}
                onChange={(amount) => update(item.id, { amount })}
                prefix="$"
                aria-label="Amount"
              />
              <Select
                value={item.frequency}
                onChange={(frequency) => update(item.id, { frequency })}
                options={FREQUENCY_OPTIONS}
                aria-label="Frequency"
              />
              <RemoveButton onClick={() => remove(item.id)} label={`Remove ${item.name || 'item'}`} />
            </div>
          ))}
        </div>
      )}
      <div className="mt-3 flex items-center justify-between">
        <Button variant="ghost" onClick={add}>
          + Add item
        </Button>
        <span className="text-sm text-ink-2">
          Total <span className="font-semibold tabular-nums text-ink">{formatMoney(sumMonthly(items))}</span>
          <span className="text-muted"> / month</span>
        </span>
      </div>
    </div>
  )
}

/** Category dropdown tinted with the category's colour. */
function CategorySelect({ value, onChange }) {
  const colour = categoryColour(value)
  return (
    <div className="relative">
      <span
        className="pointer-events-none absolute top-1/2 left-3 size-2.5 -translate-y-1/2 rounded-full"
        style={{ background: colour }}
      />
      <Select
        value={value}
        onChange={onChange}
        options={CATEGORIES}
        aria-label="Category"
        className="pl-7"
        style={{
          backgroundColor: `color-mix(in oklab, ${colour} 10%, var(--surface))`,
          borderColor: `color-mix(in oklab, ${colour} 40%, var(--line))`,
        }}
      />
    </div>
  )
}

function GripIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden>
      {[4, 8, 12].flatMap((y) => [6, 10].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" />))}
    </svg>
  )
}
