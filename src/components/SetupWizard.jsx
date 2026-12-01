import { useEffect, useRef, useState } from 'react'
import { FREQUENCY_OPTIONS } from '../lib/frequency.js'
import { blankAnswers, blankPerson, setupData } from '../lib/setup.js'
import { Button, Field, NumberInput, Select, TextInput, Toggle } from './ui.jsx'

const LAST_STEP = 4 // 0 welcome · 1 people · 2 income · 3 mortgage · 4 spending
const COUNTS = [1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))
const INCOME_FREQUENCIES = FREQUENCY_OPTIONS.filter((o) => o.value !== 'quarterly')
const INCOME_TYPES = [
  { value: 'gross', label: 'Before tax' },
  { value: 'net', label: 'After tax' },
]

/**
 * A modal that asks a few questions and builds a starting set of data from the answers.
 * Opens on a welcome step, or at `startStep` 1 to skip it. Esc, Cancel or a backdrop click close it.
 */
export function SetupWizard({ startStep = 0, onFinish, onRestore, onClose }) {
  const dialog = useRef(null)
  const submitButton = useRef(null)
  const [step, setStep] = useState(startStep)
  const [answers, setAnswers] = useState(blankAnswers)
  const set = (patch) => setAnswers((a) => ({ ...a, ...patch }))
  const setPerson = (i, patch) => set({ people: answers.people.map((p, j) => (j === i ? { ...p, ...patch } : p)) })
  const setCount = (n) => set({ people: Array.from({ length: n }, (_, i) => answers.people[i] ?? blankPerson()) })

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
    submitButton.current.focus() // rather than the first focusable element, which may be the Restore link
  }, [])

  const submit = (e) => {
    e.preventDefault()
    if (step < LAST_STEP) setStep(step + 1)
    else onFinish(setupData(answers))
  }

  const steps = [
    {
      title: 'Welcome to Vizier',
      body: (
        <>
          <p>
            Vizier plans your household budget and mortgage payoff. Answer a few quick questions to get started —
            rough figures are fine, and you can fine-tune everything afterwards.
          </p>
          <p className="text-muted">Everything you enter stays in this browser.</p>
          <button type="button" onClick={onRestore} className="text-accent hover:underline">
            Already have a vizier.json? Restore it
          </button>
        </>
      ),
    },
    {
      title: "Who's paying the mortgage?",
      body: (
        <>
          <p>How many people in the household contribute to the mortgage?</p>
          <Toggle value={answers.people.length} onChange={setCount} options={COUNTS} />
        </>
      ),
    },
    {
      title: 'What do you earn?',
      body: answers.people.map((person, i) => (
        <div key={i} className="space-y-2 border-t border-line pt-4 first:border-0 first:pt-0">
          <TextInput
            value={person.name}
            onChange={(name) => setPerson(i, { name })}
            placeholder={`Person ${i + 1}'s name`}
            autoFocus={i === 0}
          />
          <div className="grid grid-cols-[1fr_8rem] gap-2">
            <NumberInput value={person.amount} onChange={(amount) => setPerson(i, { amount })} prefix="$" />
            <Select value={person.frequency} onChange={(frequency) => setPerson(i, { frequency })} options={INCOME_FREQUENCIES} />
          </div>
          <Toggle value={person.type} onChange={(type) => setPerson(i, { type })} options={INCOME_TYPES} />
        </div>
      )),
    },
    {
      title: 'Your mortgage',
      body: (
        <>
          <Field label="Original loan amount">
            <NumberInput value={answers.originalAmount} onChange={(originalAmount) => set({ originalAmount })} prefix="$" autoFocus />
          </Field>
          <Field label="Still owing" hint="Interest rate and term can be set on the Mortgage tab.">
            <NumberInput value={answers.balance} onChange={(balance) => set({ balance })} prefix="$" />
          </Field>
        </>
      ),
    },
    {
      title: 'Everyday spending',
      body: (
        <Field
          label="Roughly what does the household spend a week, not counting the mortgage?"
          hint="Groceries, bills, fuel, fun… One rough number is fine: break it down later on the Household tab."
        >
          <NumberInput value={answers.weeklySpending} onChange={(weeklySpending) => set({ weeklySpending })} prefix="$" suffix="/ wk" autoFocus />
        </Field>
      ),
    },
  ]

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-line bg-surface text-ink shadow-xl backdrop:bg-black/40"
    >
      <form onSubmit={submit} className="space-y-5 p-6">
        <header>
          {step > 0 && <p className="text-xs text-muted">Step {step} of {LAST_STEP}</p>}
          <h2 className="text-lg font-semibold">{steps[step].title}</h2>
        </header>
        {/* Keyed so each step mounts fresh inputs (and autoFocus fires) instead of reusing the last step's. */}
        <div key={step} className="max-h-[60vh] space-y-4 overflow-y-auto text-sm text-ink-2">
          {steps[step].body}
        </div>
        <footer className="flex justify-between gap-2">
          <Button variant="ghost" onClick={() => dialog.current.close()}>
            Cancel
          </Button>
          <div className="flex gap-2">
            {step > startStep && <Button onClick={() => setStep(step - 1)}>Back</Button>}
            <Button ref={submitButton} type="submit" variant="primary">
              {step === 0 ? 'Get started' : step < LAST_STEP ? 'Next' : 'Finish'}
            </Button>
          </div>
        </footer>
      </form>
    </dialog>
  )
}
