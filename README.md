# Vizier

A household budgeting and mortgage payoff planner that runs entirely in your browser.

[Live site](https://swordsalesman.github.io/vizier/)

```sh
npm install
npm start        # opens http://127.0.0.1:5180
npm test         # unit tests for the calculation helpers
```

## Deploying

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds (`dist/`, not committed) and
publishes to GitHub Pages. One-off setup: repo **Settings → Pages → Source: GitHub Actions**. The build
uses relative paths (`base: './'` in `vite.config.js`), so it works under any repo name; reference files
in `public/` via `import.meta.env.BASE_URL`, not a leading `/`.

## Getting started

When there's nobody in the household yet (first visit, or after clearing browser data), Vizier offers a
short setup wizard: who pays the mortgage, what each person earns, the loan amount, and a rough weekly
spend. Everything else starts blank or at a typical value (6% over 25 years) for you to fine-tune on
each tab. **Start Over** (top right) runs the wizard again, replacing your data once you finish.

## Your data

Everything you enter is saved automatically to this browser's `localStorage` — it is never sent
anywhere. It's tied to this browser and site, so clearing site data (or using another browser) starts
over with a blank slate.

- **Export** (top right) downloads your data as a plain, readable `vizier.json`. Keep it as a backup or
  to move to another browser.
- **Restore** loads a `vizier.json` back in, replacing everything after you confirm. Older exports
  (including the old `data/vizier.json`) are upgraded on load.

In `localStorage` the data is XOR-scrambled with a key in `src/lib/storage.js` and base64-encoded, so it
isn't readable at a glance by anyone (or any script) browsing storage. This is obfuscation, not
encryption: the key is in the source, so anyone determined can reverse it.

## Layout

```
src/lib/              Pure business logic — no React
  frequency.js          weekly/fortnightly/monthly/… conversions
  categories.js         expense categories and per-category totals
  paycheck.js           paycheckSplit: where each person's pay should go when it lands
  updates.js            immutable data updates (reorder items, repayment shares)
  tax.js                AU income tax, Medicare levy, HECS repayments (rates as data, update yearly)
  budget.js             buildBudget(data) → monthly breakdown, surplus, savings rate
  mortgage.js           simulateLoan, compareLoanPlans, summariseByYear
  investments.js        projectInvestment, projectHousehold: investment growth year by year
  defaults.js           data shape + blank first-run data
  storage.js            load/save to localStorage (scrambled), encode/decode
  setup.js              setupData: the setup wizard's answers → starting data
src/useSavedData.js   Loads and auto-saves data; export/restore vizier.json
src/components/       Shared UI pieces (inputs, cards, list editor, setup wizard)
src/charts/           Chart components (Recharts)
src/pages/            Overview, Expenses, Mortgage, Investments, Paycheck split
```

## Assumptions

- Household bills are split evenly between everyone. The scheduled repayment is split by each person's
  share (Mortgage tab). Extra repayments, main offset and personal offset savings are set per person.
- The scheduled repayment comes out of the main offset, so each person's share of it is part of their
  main offset transfer. Household bills can be paid from the main offset or from spending accounts.
- All offset accounts (main and personal) reduce loan interest.
- Interest is calculated monthly on (loan balance − offset balance).
- Fortnightly and weekly repayments are converted to their monthly equivalent (26/12 and 52/12), so the
  "extra month a year" effect of fortnightly repayments is included.
- The loan counts as paid off once the offset balance covers what's left.
- Tax uses FY2026–27 resident rates. HECS uses the marginal repayment system and assumes flat income.
- Investments: each person has a balance and a monthly contribution, which comes out of their
  unallocated money (and gets its own transfer on the Paycheck split tab). Growth and dividend yield are
  one set of annual rates for the whole household, compounded monthly. Dividends are either reinvested
  or paid out; paid-out dividends aren't counted as budget income. Projections ignore tax, franking
  credits, fees and inflation.
