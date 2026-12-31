The MVP and dark mode are built and described in `docs/spec.md`. It still needs a person to use it end to end in a real browser, and it has only been run on Windows.

## Running it

Needs Node 24 or later, [uv](https://docs.astral.sh/uv/), Google Chrome for the tests, and [gitleaks](https://github.com/gitleaks/gitleaks) for the checks (`winget install Gitleaks.Gitleaks` or `brew install gitleaks`, then open a new terminal).

- `npm install` once, with an internet connection. It also installs the Python packages.
- `npm run dev`, then open http://127.0.0.1:5173
- `npm run seed` resets the data to the sample data
- `npm test` runs the type check and all the tests, without touching your data. Unit test coverage below 80% fails it, for the frontend and the backend each
- `npm run check` runs every check and all the tests; `npm run check:quick` leaves out the end-to-end tests
- `npm run format` fixes the formatting
- Each commit is checked by a lefthook pre-commit hook (format, lint, types, gitleaks; no tests), which `npm install` sets up

The data is in `data/accountable.db`. A change to the tables needs `npm run seed`, which erases it.

## Build

- 2026-12-29: built all eight phases of the plan: the five sections, activities and follow-ups, the pipeline board, sample data and tests. `npm test` passes (33 pytest, 15 Vitest, 16 Playwright). Screens checked from screenshots at 1440 and 1280 wide, with a clean console.

- 2026-12-29: added `npm run check`, `check:quick` and `format`, and fixed what they found. gitleaks skips `.env`, `.venv/` and `node_modules/` in the folder scan; the history scan skips nothing. ESLint is on 9 because the accessibility plugin does not support 10, and TypeScript 6 sits beside 7 because typescript-eslint cannot use 7. One warning is left, from the React Hooks rules about TanStack Table.

- 2026-12-30: added hooks. The pre-commit hook is in `lefthook.yml`. Claude Code's are in `.claude/settings.json` and `.claude/hooks/`: one runs `check:quick` at the end of a turn and blocks once if it fails, one blocks edits to `.env` and any shell command that names it. `App.test.tsx` timed out once in four runs of `check:quick`; not yet fixed.

- 2026-12-30: added CI in `.github/workflows/ci.yml`: on every push, gitleaks and then `npm run check` on Ubuntu, with the Playwright report uploaded if it fails. Not yet run on GitHub.

- 2026-12-30: added `docs/IMPROVE.md`, run at Deploy between the review fixes and the merge, and pointed `AGENTS.md` at it.

- 2026-12-30: added dark mode (`docs/changes/dark-mode/`): a toggle in the sidebar, remembered in the browser, with every color now a token in `global.css`. Light mode matched screenshots taken before the change, apart from the toggle. Two exceptions, both for contrast: the small grey text on late cards is now `#536F79`, as the old grey was 4.33:1 on the pink tint, and the bar chart's hover text for earlier months is now `#0B6E8F`, as Cerulean was 3.96:1 on white. `npm run check` passes. The review's one Important finding is fixed; its three smaller points are open. `docs/IMPROVE.md` has been followed.

- 2026-12-31: CI now runs `npm run check:quick` in place of `npm run check`, so it leaves out the end-to-end tests, and no longer uploads a Playwright report. Run `npm run check` locally to cover them.

## Setup

- 2026-12-31: added two Claude Code subagents in `.claude/agents/`, both on Sonnet: `reviewer`, which reviews a branch against `docs/REVIEW.md` and only reads, and `ui-check`, which checks the running app with the Playwright MCP server. Neither has had a trial run yet.
- 2026-12-29: added the `grill-me` and `grilling` skills from `mattpocock/skills` to `.claude/skills/`.
- 2026-12-29: clarified `docs/intent.md` with decisions from a `grill-me` session.
- 2026-12-29: wrote `docs/specs.md`, the requirements and design for the MVP. No code yet.
- 2026-12-29: made three dashboard and pipeline mockups (A, B, C) with screenshots in `docs/mockups/`. Mockup B chosen for the dashboard and pipeline (`b-dashboard.html`, `b-pipeline.html`).
- 2026-12-29: wrote `docs/plan.md`, the build plan in eight phases with its risks and tests. No code yet.
- 2026-12-29: reorganized the docs for future changes. `docs/specs.md` is now `docs/spec.md` and describes the whole product; the MVP's intent and plan are in `docs/changes/mvp/`. Earlier entries use the old paths.
- 2026-12-29: pointed `AGENTS.md` at `docs/STANDARDS.md` and added a standards pass to `docs/REVIEW.md`.
