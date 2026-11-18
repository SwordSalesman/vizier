# Vizier

A local household budgeting and mortgage payoff planner.

```sh
npm install
npm start        # opens http://127.0.0.1:5180
npm test         # unit tests for the calculation helpers
```

Everything you enter is saved automatically to `data/vizier.json`. Back up that file to keep your
data, or delete it to start over with the sample household. The `data/` folder is git-ignored.

## Layout

```
server/storage.js     Reads/writes data/vizier.json (mounted into the Vite server as /api/data)
src/lib/              Pure business logic — no React
  frequency.js          weekly/fortnightly/monthly/… conversions
  categories.js         expense categories and per-category totals
  tax.js                AU income tax, Medicare levy, HECS repayments (rates as data, update yearly)
  budget.js             buildBudget(data) → monthly breakdown, surplus, savings rate
  mortgage.js           simulateLoan, compareLoanPlans, summariseByYear
  defaults.js           data shape + first-run sample data
src/useSavedData.js   Loads and auto-saves data via the API
src/components/       Shared UI pieces (inputs, cards, list editor)
src/charts/           Chart components (Recharts)
src/pages/            Overview, Household, Mortgage
```

## Assumptions

- Household bills and the scheduled mortgage repayment are split evenly between everyone in the household.
  Extra repayments and offset contributions are set per person.
- Interest is calculated monthly on (loan balance − offset balance).
- Fortnightly and weekly repayments are converted to their monthly equivalent (26/12 and 52/12), so the
  "extra month a year" effect of fortnightly repayments is included.
- The loan counts as paid off once the offset balance covers what's left.
- Tax uses FY2026–27 resident rates. HECS uses the marginal repayment system and assumes flat income.
