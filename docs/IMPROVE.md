# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. The review and the corrections are in the coding agent's sessions, not in the repo, so look there. Compare them with "Seen once" below.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. Then take it off "Seen once". Add each new mistake that has happened only once to that list.
3. Remove anything out of date.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

- dark-mode: an exception was written into a new test so that it passed, without asking.
- dark-mode: a choice made in `plan.md` (black disabled fields) never reached `docs/spec.md`.
