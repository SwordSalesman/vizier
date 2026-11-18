import { FREQUENCY_OPTIONS, sumMonthly } from '../lib/frequency.js'
import { CATEGORIES } from '../lib/categories.js'
import { newItem } from '../lib/defaults.js'
import { formatMoney } from '../lib/format.js'
import { Button, NumberInput, RemoveButton, Select, TextInput } from './ui.jsx'

/** Editable list of `{ name, category, amount, frequency }` rows (bills, expenses). */
export function ItemListEditor({ items, onChange, defaultCategory, placeholder = 'e.g. Electricity' }) {
  const update = (id, patch) => onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)))
  const remove = (id) => onChange(items.filter((i) => i.id !== id))
  const add = () => onChange([...items, newItem(defaultCategory)])

  return (
    <div>
      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.id} className="grid grid-cols-[1fr_12rem_8rem_8.5rem_auto] items-center gap-2">
              <TextInput
                value={item.name}
                onChange={(name) => update(item.id, { name })}
                placeholder={placeholder}
                aria-label="Name"
              />
              <Select
                value={item.category}
                onChange={(category) => update(item.id, { category })}
                options={CATEGORIES}
              />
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
