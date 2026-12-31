# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: each change has its own folder, with its `intent.md` and `plan.md`. Read only the current change's folder

## Checks

- `npm run check` runs formatting, lint, complexity, types, secrets and all the tests with coverage. It must pass before you finish a piece of work
- `npm run check:quick` is the same without the end-to-end tests
- `npm run format` fixes the formatting

Passing checks don't show that the app matches the spec. Before finishing, take each sentence your change adds to or relies on in `docs/spec.md`, and either point to the test that checks it or check it in the running app.

Don't weaken a rule to make a check pass. If a rule doesn't suit the project, ask first.

Update `docs/STATUS.md` when you finish a piece of work

## Deploy

- At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`
