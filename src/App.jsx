import { useMemo, useRef, useState } from 'react'
import { useSavedData } from './useSavedData.js'
import { buildBudget } from './lib/budget.js'
import { OverviewPage } from './pages/OverviewPage.jsx'
import { ExpensesPage } from './pages/ExpensesPage.jsx'
import { MortgagePage } from './pages/MortgagePage.jsx'
import { PaycheckPage } from './pages/PaycheckPage.jsx'
import { InvestmentsPage } from './pages/InvestmentsPage.jsx'
import { Button } from './components/ui.jsx'
import { SetupWizard } from './components/SetupWizard.jsx'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'mortgage', label: 'Mortgage' },
  { id: 'investments', label: 'Investments' },
  { id: 'paycheck', label: 'Paycheck split' },
]

export default function App() {
  const { data, setData, error, exportFile, restoreFile } = useSavedData()
  const fileInput = useRef(null)
  const [tab, setTab] = useState(() => TABS.find((t) => `#${t.id}` === location.hash)?.id ?? 'overview')
  const budget = useMemo(() => buildBudget(data), [data])
  // The step the setup wizard is open at, or null. It opens on load when nobody's been added yet.
  const [wizardStep, setWizardStep] = useState(() => (data.people.length ? null : 0))

  const selectTab = (id) => {
    setTab(id)
    history.replaceState(null, '', `#${id}`)
  }

  const finishSetup = (fresh) => {
    if (data.people.length && !confirm('Replace all your current data with this setup?')) return
    setData(fresh)
    setWizardStep(null)
    selectTab('overview')
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-8 px-6">
          <div className="flex items-center gap-2 py-3">
            <img src={`${import.meta.env.BASE_URL}turban.png`} alt="" className="size-7" />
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
          <div className="ml-auto flex items-center gap-1">
            <span className={`mr-2 text-xs ${error ? 'text-critical' : 'text-muted'}`}>
              {error ?? 'Saved in this browser'}
            </span>
            <Button variant="ghost" onClick={() => setWizardStep(1)}>
              Start Over
            </Button>
            <Button variant="ghost" onClick={exportFile}>
              Export
            </Button>
            <Button variant="ghost" onClick={() => fileInput.current.click()}>
              Restore
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => {
                restoreFile(e.target.files[0])
                e.target.value = '' // so picking the same file again still fires onChange
              }}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {tab === 'overview' && <OverviewPage budget={budget} />}
        {tab === 'expenses' && <ExpensesPage data={data} setData={setData} />}
        {tab === 'mortgage' && <MortgagePage data={data} setData={setData} budget={budget} />}
        {tab === 'investments' && <InvestmentsPage data={data} setData={setData} budget={budget} />}
        {tab === 'paycheck' && <PaycheckPage data={data} setData={setData} budget={budget} />}
      </main>

      {wizardStep != null && (
        <SetupWizard
          startStep={wizardStep}
          onFinish={finishSetup}
          onClose={() => setWizardStep(null)}
          onRestore={() => {
            setWizardStep(null)
            fileInput.current.click()
          }}
        />
      )}
    </div>
  )
}
