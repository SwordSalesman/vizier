import { FREQUENCY_OPTIONS } from '../lib/frequency.js'
import { newPerson } from '../lib/defaults.js'
import { patchPerson } from '../lib/updates.js'
import { Button, Card, Field, NumberInput, Select, TextInput } from '../components/ui.jsx'
import { ItemListEditor } from '../components/ItemListEditor.jsx'

const INCOME_TYPES = [
  { value: 'gross', label: 'Before tax (gross)' },
  { value: 'net', label: 'After tax (take-home)' },
]

export function HouseholdPage({ data, setData }) {
  const updatePerson = (id, patch) => setData((d) => patchPerson(d, id, patch))
  const removePerson = (id) => {
    if (confirm('Remove this person and their expenses?')) {
      setData((d) => ({ ...d, people: d.people.filter((p) => p.id !== id) }))
    }
  }
  const addPerson = () => setData((d) => ({ ...d, people: [...d.people, newPerson()] }))

  return (
    <div className="space-y-6">
      <div className="space-y-6">
        {data.people.map((person) => (
          <PersonCard
            key={person.id}
            person={person}
            onChange={(patch) => updatePerson(person.id, patch)}
            onRemove={() => removePerson(person.id)}
          />
        ))}
      </div>
      <Button onClick={addPerson}>+ Add person</Button>

      <Card
        title="Household bills"
        subtitle="Shared costs: utilities, strata, council rates, insurance, groceries…"
      >
        <ItemListEditor
          items={data.bills}
          onChange={(bills) => setData((d) => ({ ...d, bills }))}
          defaultCategory="household-bills"
        />
      </Card>

      <Card title="Assumptions">
        <div className="max-w-xs">
          <Field label="HECS indexation" hint="Applied to HECS balances each June. Recent years: 3–4%.">
            <NumberInput
              value={data.settings.hecsIndexation}
              onChange={(hecsIndexation) =>
                setData((d) => ({ ...d, settings: { ...d.settings, hecsIndexation } }))
              }
              suffix="% / yr"
              step="0.1"
            />
          </Field>
        </div>
        <p className="mt-4 text-xs text-muted">
          Tax is estimated using FY2026–27 resident rates, the Medicare levy and the HECS marginal
          repayment system. Rates live in <code>src/lib/tax.js</code>.
        </p>
      </Card>
    </div>
  )
}

function PersonCard({ person, onChange, onRemove }) {
  const setIncome = (patch) => onChange({ income: { ...person.income, ...patch } })

  return (
    <Card
      title={person.name || 'Unnamed'}
      actions={
        <Button variant="ghost" onClick={onRemove} className="hover:text-critical">
          Remove
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Name">
          <TextInput value={person.name} onChange={(name) => onChange({ name })} />
        </Field>
        <Field label="Remaining HECS debt">
          <NumberInput value={person.hecsDebt} onChange={(hecsDebt) => onChange({ hecsDebt })} prefix="$" />
        </Field>
        <Field label="Income">
          <div className="grid grid-cols-[1fr_8.5rem] gap-2">
            <NumberInput value={person.income.amount} onChange={(amount) => setIncome({ amount })} prefix="$" />
            <Select
              value={person.income.frequency}
              onChange={(frequency) => setIncome({ frequency })}
              options={FREQUENCY_OPTIONS}
            />
          </div>
        </Field>
        <Field
          label="Income is"
          hint={person.income.type === 'net' ? 'Tax and HECS assumed already withheld.' : 'Excluding super.'}
        >
          <Select value={person.income.type} onChange={(type) => setIncome({ type })} options={INCOME_TYPES} />
        </Field>
      </div>

      <h3 className="mt-6 mb-3 text-sm font-semibold">Personal expenses</h3>
      <ItemListEditor
        items={person.expenses}
        onChange={(expenses) => onChange({ expenses })}
        defaultCategory="personal-bills"
        placeholder="e.g. Fuel"
      />
    </Card>
  )
}
