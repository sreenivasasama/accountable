# Plan: dark mode

No new dependencies and no backend, API or database changes. All paths under Files are in `frontend/` unless shown otherwise.

## Files that change

- `src/theme/global.css`: every color becomes a token, with light values on `:root` and dark values on `:root[data-theme="dark"]`, which also sets `color-scheme: dark`.
- `index.html`: a short inline script applies the saved mode before the first paint. It links `global.css` so the dev server has no light flash.
- `src/main.tsx`: drop the `global.css` import.
- New `src/lib/theme.ts`: read, apply and save the mode in `localStorage`. Anything missing, invalid or unreadable means light.
- New `src/components/ThemeToggle.tsx`: a "Dark mode" switch that works with the keyboard.
- `src/components/Layout.tsx`, `Layout.module.css`: the toggle at the bottom of the sidebar, and sidebar colors as tokens.
- `src/components/ui.module.css`, `src/pages/Pipeline.module.css`: replace literal colors and mode-dependent brand colors with tokens.
- `src/lib/stages.ts`: stage fills and text colors point to tokens. `Badges.tsx` and `Pipeline.tsx` need no change.
- `src/pages/Dashboard.tsx`: tiles, axes, gridlines, series, hover boxes, funnel outlines and funnel labels use tokens.
- Tests: new `src/lib/theme.test.ts`, `src/theme/colors.test.ts`, `src/components/ThemeToggle.test.tsx` and `e2e/theme.spec.ts`.
- `docs/STATUS.md`, and `README.md` if it lists features. `docs/spec.md` is already updated.

## Order of work

### Phase 1: record light mode

- Before any code, run `npm run check` to confirm a clean start.
- With a temporary Playwright spec, save baseline screenshots of every screen, one form dialog, one delete dialog, a chart hover box, and error and late states.

### Phase 2: tokens, light only

- Define the tokens and replace every literal color. Brand tokens keep their values; new tokens named by use (text, field, stage, chart) point to them.
- Compare with the baseline. There should be no pixel differences.

### Phase 3: toggle and memory

- Add `theme.ts` and its tests, the toggle, and the script in `index.html`.

### Phase 4: dark values

- Add the dark tokens from section 8 of the spec and the contrast test.
- Check every screen, dialog, message and chart hover box by eye in a real browser, with no console errors.

### Phase 5: proof and wrap-up

- Add the end-to-end test.
- Compare light mode with the baseline again, hiding only the toggle.
- Save `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png` in `docs/changes/dark-mode/`.
- Run `npm run check`, update `docs/STATUS.md`, and delete the temporary spec and baseline.
- After review fixes and before the merge, follow `docs/IMPROVE.md`.

## Risks

- **Light mode drifts.** One brand color often serves as both text and fill. The baseline comparison catches this.
- **Recharts has its own colors.** White funnel outlines and black hover-box text would look wrong in dark mode, so both get tokens with today's values in light.
- **Won and Negotiation look alike in dark mode** (1.45:1). The plan follows the spec. Darkening Negotiation to `#0A5670` in dark mode would help, if you want it.
- **Black dialogs have faint edges** on the dimmed dark page. Judge this by eye in phase 4.
- **Disabled fields** use the page color, the same as enabled fields in dark mode. I propose black fill for disabled ones.
- **Flash of light on reload.** The inline script and linked stylesheet prevent it, and the end-to-end test checks the first paint.
- **An existing color pair may fail the contrast test.** I would report it rather than change light mode or weaken the test.

## Proof

### Unit tests (Vitest)

- Mode defaults to light, including for an invalid saved value or unavailable storage.
- Choosing a mode applies it to the page and saves it.
- The toggle shows the current mode and switches by click and by keyboard.
- Every token has a dark value or is deliberately shared by both modes.
- Text and background pairs reach 4.5:1 in both modes, with the spec's exception for large bold labels.
- No literal colors in components, pages, `stages.ts` or CSS modules.
- The existing tests still pass.

### End-to-end tests (Playwright)

- Light is the default, even when the device asks for dark.
- The toggle is on every screen, including the unknown-address page.
- Turning it on changes page and panel colors, and the choice survives a reload and moving between sections.
- Turning it off returns to light and is also remembered.
- The saved dark mode is applied even before the app's script runs.
- In dark mode, a dialog, a chart hover box and the Won column have the expected colors.
- No console errors.

### Also

- `npm run check` passes.
- Light-mode comparison shows no differences apart from the toggle.
- The four screenshots are saved.
