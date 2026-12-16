# Project engineering practices

These are project-local adaptations of the reviewed sources in AI_WORKFLOW.md, not an installed agent runtime. The owner's task scope and AGENTS.md govern permissions.

## Requirements and small milestones

State the concrete player behaviour and acceptance criteria before implementation. Reuse accepted decisions; ask only about consequential unresolved choices. Separate user decisions, proposals and untested balance targets. Keep a milestone small enough to playtest, with explicit exclusions and meaningful checks.

## GitHub work

Inspect the branch, working tree, relevant instructions and open PRs first. Preserve others' edits. Use a task branch; keep commits focused. A PR explains the problem, resulting behaviour, tests and limitations. Verify CI against the current head, merge only with applicable owner authorisation, and confirm the remote result. Never force-push shared work or change visibility implicitly.

## Systematic debugging

Reproduce the problem and capture evidence before changing code. Trace the failure to its origin; compare a working case and test one hypothesis at a time. Fix the cause with a focused regression check when appropriate. Never suppress a diagnostic or weaken assertions just to obtain a green run. If multiple attempted fixes fail, reconsider the model and report what remains unknown.

## Quality review

Review correctness, error paths, maintainability, accessibility and performance in proportion to the change. Prioritise data loss, accounting errors and broken interaction over cosmetic preferences. Explain consequential findings with evidence and a concrete remedy. Keep simulation separate from presentation; avoid speculative frameworks. Use keyboard-accessible controls, readable focus states and reduced-motion support. Measure performance before adding complexity.

## Completion evidence

Run formatting, lint, type checks, relevant tests and the production build. Inspect actual browser behaviour for UI changes. Report failures and checks that could not run. Record the next task and accepted decisions for another agent. Popularity is not proof that a practice is useful; keep only practices that improve this project.

## Game-specific review additions — D49

For changing resources and random events, demonstrate the initial state, actual input and resulting stock/history. Test exact storage/payment boundaries, one-time choice claims, saved RNG/timer continuation and alternate routes before assessing presentation. Inspect the whole phone viewport, not only the event card. Treat replay scripts as evidence of behavior; report enjoyment and balance separately. Keep test saves isolated and retain earlier evidence. These are selected project-local adaptations from the pinned gamedev reviews in AI_WORKFLOW; no external runner, automatic workflow budget, engine switch or delegation instruction is adopted.
