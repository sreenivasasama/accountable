The MVP is built and described in `docs/spec.md`. It still needs a person to use it end to end in a real browser, and it has only been run on Windows.

## Running it

Needs Node 24 or later, [uv](https://docs.astral.sh/uv/), and Google Chrome for the tests.

- `npm install` once, with an internet connection. It also installs the Python packages.
- `npm run dev`, then open http://127.0.0.1:5173
- `npm run seed` resets the data to the sample data
- `npm test` runs the type check and all the tests, without touching your data

The data is in `data/accountable.db`. A change to the tables needs `npm run seed`, which erases it.

## Build

- 2026-12-29: built all eight phases of the plan: the five sections, activities and follow-ups, the pipeline board, sample data and tests. `npm test` passes (33 pytest, 15 Vitest, 16 Playwright). Screens checked from screenshots at 1440 and 1280 wide, with a clean console.

## Setup

- 2026-12-29: added the `grill-me` and `grilling` skills from `mattpocock/skills` to `.claude/skills/`.
- 2026-12-29: clarified `docs/intent.md` with decisions from a `grill-me` session.
- 2026-12-29: wrote `docs/specs.md`, the requirements and design for the MVP. No code yet.
- 2026-12-29: made three dashboard and pipeline mockups (A, B, C) with screenshots in `docs/mockups/`. Mockup B chosen for the dashboard and pipeline (`b-dashboard.html`, `b-pipeline.html`).
- 2026-12-29: wrote `docs/plan.md`, the build plan in eight phases with its risks and tests. No code yet.
- 2026-12-29: reorganized the docs for future changes. `docs/specs.md` is now `docs/spec.md` and describes the whole product; the MVP's intent and plan are in `docs/changes/mvp/`. Earlier entries use the old paths.
- 2026-12-29: pointed `AGENTS.md` at `docs/STANDARDS.md` and added a standards pass to `docs/REVIEW.md`.
