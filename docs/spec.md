# Accountable: specification

This describes the whole product as it stands today. The stack is set in `docs/TECH_STACK.md`.

## 1. The product

### Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

### What Accountable is

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a sales CRM for one salesperson, running on their own computer and used every day: a private Salesforce that does the everyday CRM essentials well. The rest of the sales team joins later. It should feel sharp, modern and professional, and be a pleasure to use.

It has five sections: a Dashboard, Organizations, Contacts, Deals and a Pipeline board, with activities, follow-ups and sample data. No other systems are involved.

It does not have: sign-in or several users, a dark mode that follows the device's setting, phone layouts, AI features, email, calendar or phone integrations, currencies other than US dollars, reports beyond the dashboard, tags or custom fields, changes to the pipeline stages, or import and export.

## 2. Requirements

### 2.1 All tables (Organizations, Contacts, Deals)

- T1. A search box that filters rows as you type, ignoring case, across the columns shown.
- T2. Sorting by clicking any column heading; a second click reverses it. Numbers and dates sort by value, stages and statuses by their natural order.
- T3. A button to add a record, and edit and delete on each row. Clicking the row opens the record.
- T4. Deleting always asks first and states what will happen to linked records.
- T5. An empty table, or a search with no matches, says so.
- T6. There is no pagination; every record is shown.

### 2.2 Records and validation

| Record | Required | Optional | Defaults |
|---|---|---|---|
| Organization | name | website, industry, notes | |
| Contact | name, organization, status | email, phone, job title | status Lead |
| Deal | name, organization, main contact, stage, value, close date | probability (filled from the stage) | stage New; close date today if Won or Lost |
| Activity | type, description, when it happened, contact or deal | follow-up date, done | happened now, not done |

- V1. Text is trimmed. A required text field cannot be blank. Duplicate names are allowed.
- V2. Value is in US dollars, zero or more, with up to two decimal places.
- V3. Probability is a whole number from 0 to 100. It is fixed at 100 for Won and 0 for Lost.
- V4. A deal's main contact must belong to the deal's organization.
- V5. Email and website are free text, with no format check.
- V6. The contact form can add a new organization without leaving the form.

### 2.3 Deals and stages

A lead is a contact with the Lead status; there is no separate list of leads.

| Stage | New | Qualified | Proposal | Negotiation | Won | Lost |
|---|---|---|---|---|---|---|
| Usual probability | 10% | 25% | 50% | 75% | 100% | 0% |

- D1. When the stage changes, by drag or edit form, the probability becomes the new stage's usual figure. A probability set by hand stays until the next stage change. If one save changes the stage and enters a probability, the entered figure is kept (open stages only).
- D2. Moving to Won or Lost sets the close date to today. It can still be edited. Reopening keeps the date.
- D3. Every stage change adds a read-only timeline entry, for example "Moved from Proposal to Negotiation". Creating a deal and reordering cards within a column add none.
- D4. A deal is **late** when it is open (not Won or Lost) and its close date is before today. Late deals are marked in the Deals table, on the pipeline card and on the deal page.

### 2.4 Activities and timelines

- A1. A note, call or email can be logged from a contact or a deal. It belongs to exactly one of them.
- A2. Activities can be edited and deleted. Stage entries cannot.
- A3. A deal's timeline shows its activities and stage entries. A contact's timeline shows its own activities, plus the activities and stage entries of deals where they are the main contact. Newest first.
- A4. A follow-up date is a date with no time. It is **due today** on that date and **overdue** from the day after.
- A5. A follow-up can be marked done from the timeline or the dashboard. Editing an activity can also mark it done or not done.
- A6. The contact or deal an activity belongs to cannot be changed. An activity with no follow-up date is never done.

### 2.5 Organizations, contacts and their pages

- R1. An organization page shows its details, contacts and deals.
- R2. The Contacts table can be filtered by status: All, Lead, Qualified, Customer. The filter and search work together.
- R3. A contact page shows its details, a link to the organization, the deals where they are the main contact, and the timeline.
- R4. A deal page shows its details, links to the organization and main contact, and the timeline.
- R5. Status changes only by hand.

### 2.6 Pipeline board

- P1. One column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost.
- P2. A card shows the deal name, organization, value, probability and close date, with a late mark when it applies. Clicking it opens the deal.
- P3. A card can be dragged to any position in any column, and stays there after a refresh or restart.
- P4. The board shows the total value and expected revenue of open deals. Each column shows its own, with its number of deals. They update as soon as a card is dropped.
- P5. Each column has an "Add deal" button that opens the deal form with that stage chosen.
- P6. A deal that is added, or whose stage is changed in the edit form, goes to the top of its column.
- P7. All deals are shown, with no age limit on Won and Lost. Long columns scroll.
- P8. Cards can also be moved with the keyboard: Space picks up and drops, the arrow keys move and Escape cancels.
- P9. If a move cannot be saved, the card goes back and a message says the change was not saved.

### 2.7 Deleting

| Deleting | Also deletes | Blocked when | The confirmation shows |
|---|---|---|---|
| Organization | its contacts, deals, and all their activities and stage entries | never | counts of contacts, deals and activities |
| Contact | its activities | they are the main contact on any deal | activity count, or the deals blocking it |
| Deal | its activities and stage entries | never | counts of activities and stage entries |
| Activity | nothing else | never | the activity's type and description |

- X1. A contact who is a main contact cannot change organization.
- X2. Changing a deal's organization requires a new main contact from the new organization.

### 2.8 Running the app

- O1. After a one-time `npm install`, `npm run dev` starts everything on Mac, Linux and Windows.
- O2. Once installed, no internet connection is needed. Fonts and all other assets are served locally.
- O3. Data survives browser refreshes and restarts. Sample data is loaded only when the database file is new, so records you delete stay deleted.
- O4. `npm run seed` resets to the sample data.
- O5. `npm test` runs every test against separate databases and never touches your data.

## 3. Architecture

```
Browser (React, Vite on :5173)  --/api proxy-->  FastAPI (:8000)  -->  SQLite (data/accountable.db)
```

Both servers listen on `127.0.0.1` only, as there is no sign-in.

Running it needs Node 24 or later and uv. The tests also need Google Chrome.

```
package.json          npm scripts, workspace "frontend"
pyproject.toml        uv.lock
frontend/src/         api/  components/  pages/  lib/  theme/
backend/app/          main.py  db.py  schema.py  routers/  services/  seed.py
backend/tests/
e2e/
data/                 the database file, ignored by git
```

The backend owns the business rules (stage changes, probabilities, close dates, card order, deleting, dashboard figures). Routers handle HTTP; `services/` holds the rules and the database queries.

### Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Server data, optimistic updates | TanStack Query |
| Tables | TanStack Table |
| Charts and funnel | Recharts |
| Drag and drop | dnd-kit (core and sortable) |
| Forms | React Hook Form |
| Dialogs and menus | Radix UI |
| Styling | CSS Modules with CSS variables for the brand |
| Fonts | `@fontsource` packages |
| Dev scripts | concurrently |
| Backend | FastAPI, Pydantic, SQLAlchemy Core, Uvicorn |

## 4. Data model

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes, created_at |
| `contacts` | id, organization_id, name, email, phone, job_title, status, created_at |
| `deals` | id, organization_id, contact_id, name, stage, value_cents, probability, close_date, position, lost_from_stage, created_at |
| `activities` | id, contact_id, deal_id, type, description, happened_at, follow_up_date, done |
| `stage_changes` | id, deal_id, from_stage, to_stage, changed_at |

- Money is stored as whole cents to avoid rounding errors.
- `close_date` and `follow_up_date` are dates. Times are stored in UTC and shown in local time. "Today" is the computer's local date.
- `activities` has a check that exactly one of `contact_id` and `deal_id` is set.
- `position` orders cards within a stage (0 is the top). A move renumbers the affected columns in one transaction.
- `lost_from_stage` records the stage a deal was in when it became Lost, for the funnel. It is New for a deal created as Lost, and Negotiation for one moved from Won to Lost.
- Deletes are done explicitly in code, child rows first, in one transaction. This avoids the SQLite setting that database-level cascades need, which would take raw SQL.
- The database path comes from `ACCOUNTABLE_DB`, defaulting to `data/accountable.db`.
- There are no migrations. A schema change needs `npm run seed`, which erases the data.

## 5. API

All paths start with `/api`. Bodies are JSON.

| Method and path | Purpose |
|---|---|
| `GET, POST /organizations` | list (with contact and deal counts), create |
| `GET, PATCH, DELETE /organizations/{id}` | detail with contacts and deals, edit, delete |
| `GET, POST /contacts` | list, create |
| `GET, PATCH, DELETE /contacts/{id}` | detail with deals, edit, delete |
| `GET, POST /deals` | list, create |
| `GET, PATCH, DELETE /deals/{id}` | detail, edit, delete |
| `POST /deals/{id}/move` | body `{stage, position}`, used by the board |
| `GET /{organizations,contacts,deals}/{id}/delete-impact` | counts and blockers for the confirmation |
| `GET /contacts/{id}/timeline`, `GET /deals/{id}/timeline` | activities and stage entries, newest first |
| `POST /activities`, `PATCH, DELETE /activities/{id}` | log, edit, mark done, delete |
| `GET /dashboard` | every dashboard figure in one response |
| `GET /health` | answers when the server is up; the end-to-end tests wait for it |

Errors: `404` not found, `422` invalid fields (with a message per field), `409` blocked by a rule, such as deleting a main contact. The frontend shows the message beside the field or in the dialog. An edit (`PATCH`) takes only the fields that changed.

The board is drawn from `GET /deals`. A drop updates the screen at once, then calls `move`. If the call fails, the card goes back (P9). Column and board totals are worked out in the browser from the cards, so they change immediately.

## 6. Dashboard figures

| Figure | Definition |
|---|---|
| Open pipeline | sum of value of open deals |
| Expected revenue | sum of value × probability over open deals, rounded once at the end |
| Won this month | count and revenue of Won deals with a close date in the current month |
| Won by month | the last 12 calendar months including this one, by close date; empty months show zero |
| Funnel | for New to Won, the total value of deals that reached that stage or further |
| Follow-ups | every activity with a follow-up date that is not done, earliest date first |
| Recent activity | the 10 latest activities and stage entries |

For the funnel, an open deal reaches its current stage, a won deal reaches Won, and a lost deal reaches `lost_from_stage`.

## 7. Screens

A fixed left sidebar holds the product name, the tagline "Know where every deal stands." and the five sections, with the dark mode toggle at the bottom. The sidebar is on every screen, including the page for an unknown address. The content area is designed for laptop and desktop screens, 1280px wide and up. An unknown address says the page does not exist.

| Path | Screen |
|---|---|
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | table, organization page |
| `/contacts`, `/contacts/:id` | table with status filter, contact page |
| `/deals`, `/deals/:id` | table, deal page |
| `/pipeline` | board |

### Dashboard layout

The dashboard is the landing page. It shows how sales are going at a glance and should be visually striking. It shows today's date and has no date picker: monthly figures cover the last 12 months, and pipeline figures show the current position.

1. Four figures across the top: open pipeline (with the number of open deals), expected revenue, revenue won this month, deals won this month.
2. A line chart of revenue won by month beside a bar chart of deals won by month.
3. The sales funnel beside the follow-ups. Each follow-up shows its date, description, the contact or deal it belongs to, an "Overdue" or "Due today" mark when it applies, and a "Done" button.
4. Recent activity, full width.

The charts show the figure on hover. Follow-ups and recent activity link to their contact or deal.

### Table columns

- Organizations: name, industry, website, contacts, deals.
- Contacts: name, organization, job title, email, phone, status.
- Deals: name, organization, main contact, stage, value, probability, close date.

### Record pages

Details and linked records on the left, timeline on the right with a "Log activity" button. The organization page has no timeline.

### Forms

Add and edit open in a dialog over the current screen. Choosing an organization in the deal form limits the main contact list to its contacts. Delete uses its own confirmation dialog, with a button labelled for the action, such as "Delete organization".

## 8. Look and feel

Follows the brand skill in `.claude/skills/brand/`, which takes priority over any general design guidance. There is a light mode and a dark mode.

### Light and dark

- A toggle labelled "Dark mode" at the bottom of the sidebar switches between them and shows which is on. It works with the keyboard.
- Light is the default, whatever the device is set to.
- The choice is remembered in the browser, and applies from the first paint after a reload, with no flash of the other mode.
- Everything follows the mode: pages, panels, cards, tables, forms, dialogs, menus, messages, and charts with their hover boxes.
- Every color is a token, defined for both modes in one place. Components and charts use the tokens and hold no colors of their own.

### Both modes

- Instrument Sans for headings and body, Instrument Serif only for a tagline, JetBrains Mono for numbers, money and identifiers.
- Panels and cards are rounded with no outline.
- Primary buttons are Sea Green with Midnight text. Delete buttons are Raspberry with white text.
- No one-edge borders, no line across the top of the page, and little or no gradient.
- Plain labels, no exclamation marks. Money always carries its currency, for example `US$12,500`, with cents only when they are not zero. Where space is tight it is shortened to thousands, for example `US$11k`.
- Dates read like `29 Dec`, with a two-digit year when it is not this year.
- The sidebar is Midnight `#073B4C`.

### Surfaces and text

| Use | Light | Dark |
|---|---|---|
| Page | `#F0F4F5` | `#04232E` |
| Panels, cards, dialogs | white | black `#000000` |
| Text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Secondary text | `#56737D` | `#8FA8B0` |
| Secondary text on late cards | `#536F79` | `#8FA8B0` |

In dark mode:

- Form fields are filled with the page color and have a `#56737D` border, so they show on a black dialog. Chart hover boxes use the same fill.
- Plain buttons are Midnight with Sea Mist text. The selected option in a group, such as the contact status filter, is Sea Mist with Midnight text.
- Table lines and chart gridlines are `#123845`.
- Late rows and cards are tinted `#3A0F1B`. The "Due today" mark is `#FFD47A` text on `#3D2A00`.
- Chart marks that are Midnight in light mode (the revenue line and its points, and this month's bar) are Sea Mist, and the area under the line is `#0B3A33`.

### Accent colors

Primary buttons are Sea Green with Midnight text. Delete buttons are Raspberry with white text. These, the four dashboard figures and the "Overdue" mark look the same in both modes.

Stage colors, used on the board, funnel and stage labels:

| Mode | New | Qualified | Proposal | Negotiation | Won | Lost |
|---|---|---|---|---|---|---|
| Light | Sea Green | Marigold | Coral | Dark Cerulean | Midnight | Sea Mist |
| Dark | Sea Green | Marigold | Coral | Dark Cerulean | Cerulean | Sea Mist |

In dark mode, text on the Won color is black (5.3:1), as white and Midnight are below 4.5:1 on Cerulean.

Raspberry is kept for late and overdue marks and for delete. A color is always paired with a text label.

The brand lists five accent colors and there are six stages, so Won and Lost use Midnight (Cerulean in dark mode) and Sea Mist.

Small text needs 4.5:1 in both modes. In light mode, darker shades are used for small text on white or the page background: green `#047857`, marigold `#8A5A00`, coral `#B4472A`, cerulean `#0B6E8F`, raspberry `#C22A50`.

In dark mode, lighter shades are used for small text, including links and error messages, on black or the page background: green `#5EE6C0`, marigold `#FFD47A`, coral `#F78C6B`, cerulean `#4FB8DC`, raspberry `#FF7A97`.

White text on Cerulean (3.96:1) and on Raspberry (3.62:1) is below the usual 4.5:1 for small text. Use it only for bold labels of 14px or more, and the darker shade as the fill where text must be smaller.

## 9. Sample data

Generated by `seed.py` with dates relative to the day it runs, then fixed. It is written out by hand or with a fixed random seed, so each run gives the same records.

- About 12 organizations across at least 6 industries.
- About 35 contacts, with a good number at each status.
- About 50 deals: wins in most of the last 12 months, some losses (from different stages), open deals at every stage closing over the next 6 months, and 3 or 4 running late.
- Stage history that matches each deal's current stage.
- About 80 activities, including follow-ups overdue, due today, upcoming and done.

## 10. Testing

| Layer | Covers |
|---|---|
| pytest | stage and probability rules, close dates, card ordering, timelines, delete rules and counts, validation, dashboard figures including month and year edges, seeding only a new database |
| Vitest | money and date formatting, late and overdue logic, board totals, forms |
| Playwright | the main flows: add, search, sort, edit and delete; the status filter; drag within and across columns, then reload; log and complete a follow-up; dashboard updates; the dark mode toggle, remembered after a reload; no console errors |

Tests that depend on the date fix "today" rather than using the clock. The end-to-end tests start their own servers on separate ports with a fresh temporary database, so they can run while the app is in use. A restart test checks that changes are still there.

`npm test` also runs a type check. Passing it is necessary but not enough. Before a change is done, someone uses every section and action in a real browser, checks each screen by eye in both modes and confirms the console has no errors.
