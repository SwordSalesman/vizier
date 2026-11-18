import { useMemo, useState } from 'react'
import { useSavedData } from './useSavedData.js'
import { buildBudget } from './lib/budget.js'
import { OverviewPage } from './pages/OverviewPage.jsx'
import { HouseholdPage } from './pages/HouseholdPage.jsx'
import { MortgagePage } from './pages/MortgagePage.jsx'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'household', label: 'Household' },
  { id: 'mortgage', label: 'Mortgage' },
]

const STATUS_TEXT = {
  loading: 'Loading…',
  saving: 'Saving…',
  saved: 'Saved to data/vizier.json',
  error: 'Could not save — is the server running?',
}

export default function App() {
  const { data, setData, status } = useSavedData()
  const [tab, setTab] = useState(() => location.hash.slice(1) || 'overview')
  const budget = useMemo(() => data && buildBudget(data), [data])

  const selectTab = (id) => {
    setTab(id)
    history.replaceState(null, '', `#${id}`)
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-8 px-6">
          <div className="flex items-center gap-2 py-3">
            <img src="/turban.png" alt="" className="size-7" />
            <span className="text-lg font-semibold tracking-tight">Vizier</span>
          </div>
          <nav className="flex gap-1 self-stretch">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTab(t.id)}
                className={`border-b-2 px-3 text-sm font-medium transition ${
                  tab === t.id ? 'border-accent text-ink' : 'border-transparent text-ink-2 hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <span className={`ml-auto text-xs ${status === 'error' ? 'text-critical' : 'text-muted'}`}>
            {STATUS_TEXT[status]}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {data && (
          <>
            {tab === 'overview' && <OverviewPage budget={budget} />}
            {tab === 'household' && <HouseholdPage data={data} setData={setData} />}
            {tab === 'mortgage' && <MortgagePage data={data} setData={setData} budget={budget} />}
          </>
        )}
      </main>
    </div>
  )
}
