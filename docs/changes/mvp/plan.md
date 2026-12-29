# Plan: the Accountable MVP

Built from `docs/changes/mvp/intent.md` and `docs/spec.md`, following mockup B.

## Files that change

All code is new.

- Root: `package.json`, `package-lock.json`, `pyproject.toml`, `uv.lock`, `.python-version`, `playwright.config.ts`
- `backend/app/`: `main.py`, `db.py`, `schema.py`, `models.py`, `clock.py`, `seed.py`
- `backend/app/routers/` and `services/`: organizations, contacts, deals, activities, dashboard
- `backend/tests/`: fixtures and the pytest files listed under Proof
- `frontend/`: `package.json`, `index.html`, Vite and TypeScript config
- `frontend/src/`: `main.tsx`, `App.tsx`, `api/`, `components/`, `pages/`, `lib/`, `theme/`, with Vitest files beside the code
- `e2e/`: the Playwright files listed under Proof
- `docs/STATUS.md`: how to run the app, and progress after each phase
- Unchanged: `README.md`, `intent.md`, `specs.md`, the mockups

## Order of work

Each phase ends with `npm test` passing and a look in the browser.

1. **Skeleton.** `npm run dev` and `npm test` work; brand fonts, colors, sidebar and empty routes; one test in each layer.
2. **Data and sample data.** Five tables, seed on a new database only, `npm run seed`, fixed "today" for tests.
3. **Organizations and contacts.** API, tables with search and sort, status filter, forms, record pages, delete confirmations.
4. **Deals.** Table, form, page; stage, probability and close date rules; stage history; late marks; main contact rules.
5. **Activities.** Log, edit, delete, mark done; contact and deal timelines.
6. **Pipeline.** Columns, cards, drag within and across, add deal in a column, live totals, undo on a failed save.
7. **Dashboard.** Four figures, line and bar charts, funnel, follow-ups, recent activity, as in mockup B.
8. **Finish.** Offline and restart checks, visual pass on every screen, full walk through in Chrome, console clean.

## Risks

- **Card order drifts** after moves, adds and deletes. One backend function renumbers the column in a single transaction.
- **Drag and drop is hard to test** and dnd-kit is fiddly with empty or scrolling columns. Build those cases first; drive tests with real mouse steps.
- **Dates shift by a day** between UTC and local time. Keep close and follow-up dates as plain dates; read "today" from one place in each half.
- **Tests depend on the clock.** The backend takes a test-only `ACCOUNTABLE_TODAY`, and Playwright fixes the browser's date to match.
- **E2E tests affect each other** through one database. Run one at a time; each makes its own records and checks changes in totals, not fixed figures.
- **Offline use breaks** if `uv` fetches Python or packages at first run. `npm install` also runs `uv sync`; `uv` must be installed beforehand.
- **Mac and Linux cannot be checked here.** This machine is Windows, so those stay unverified until someone runs them.

## Proof

### Unit tests, pytest

- `test_stages.py`: usual and hand-set probability, Won and Lost fixed, close date on close and reopen, one history entry per change
- `test_ordering.py`: move within and across columns, to top, middle and bottom; add, edit and delete keep positions right
- `test_validation.py`: required fields, trimming, value and probability limits, main contact belongs to the organization
- `test_delete.py`: what cascades, the blocked main contact, confirmation counts
- `test_timeline.py`: contact and deal timelines, order, read-only stage entries
- `test_dashboard.py`: pipeline, expected revenue rounding, month and year edges, funnel including lost deals, follow-ups, recent ten
- `test_seed.py`: seeds a new database only, same records each run, reset

### Unit tests, Vitest

- Money and date formatting
- Late, due today and overdue
- Column and board totals
- Table search, sort order and status filter
- Forms: defaults, required messages, contact list limited by organization, adding an organization inline

### End-to-end tests, Playwright

Numbers are the success criteria in `intent.md`.

- `start.spec.ts` (1): lands on the dashboard; every section has sample data
- `records.spec.ts` (2): add, search, sort, edit, delete for all three record types; survives reload
- `links.spec.ts` (3): status filter and links between record pages
- `pipeline.spec.ts` (4): drag within and across, reload, deals list agrees, totals change, add in column, late mark
- `activities.spec.ts` (5): log, edit, delete, stage entry, follow-up done from timeline and dashboard
- `dashboard.spec.ts` (6, 7): figures react to a won deal and a new follow-up; charts and funnel appear
- `persistence.spec.ts` (2): changes survive an app restart; `npm run seed` restores the samples
- Every test fails on a console error or a request to anywhere but the local app

### By hand (8)

- Use every section and action in Chrome, check each screen against the brand and mockup B, confirm an empty console.
