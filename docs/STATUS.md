# Current status

Dated: 13 December 2026.

## State

Private repository Eskalade/project-emergence. Documentation PRs #1–#4 are merged (setup, approved pacing/direction, agent-workflow plus PR template). The `feat/m1-economy` branch implements the first playable colony economy (milestone M1: economy prototype).

The development environment (Node 24, exact pinned dependencies, lockfile, strict TypeScript, Prettier, ESLint, Vitest, Playwright, GitHub Actions CI, local saves) was merged in PR #3. M1 turns that shell into an actual playable economy: a deterministic simulation engine, typed content, protected saves, and a dashboard the owner can read and drive.

M1 scope delivered:

- Simulation engine (`src/engine/economy.ts`): per-tick production/consumption, purchases with cost/prerequisite/max-count, population allocation (growth/gathering/exploration) with real effects, policy modifiers, biomass-throttled population growth, and clamped negatives.
- Content (`src/content/`): resources, nine biological structures, nine policies across seven families, and allocation definitions, all with stable IDs.
- Saves (`src/engine/save.ts`): schema version, validation and migrations; the UI auto-loads, debounced-saves to localStorage, and supports export/import with invalid-import protection.
- Interface (`src/ui/EconomyView.tsx`, wired into `App.tsx`): resources with net rates, allocation controls, structures with readable costs/upkeep/prerequisites, policy unlocks from insight, and a live "next objective" bottleneck hint.
- Tests: engine unit tests plus three Playwright journeys (shell and full scope, keyboard navigation, and a real allocation + purchase).

## Verification

Local run on Node 24 with the committed lockfile:

- `npm ci` → 193 packages, 0 vulnerabilities.
- `npm run check` → exit 0: formatting clean, lint clean, strict types, 50/50 unit tests, production build.
- `npx playwright test` → 3/3 Chromium journeys pass, no console errors.
- `npm audit --audit-level=high` → 0 vulnerabilities.

CI on `pull_request`/`push main` runs the same `npm ci`, `npm run check`, `npm audit`, and `test:e2e`. These local results are evidence for the branch head; verify the GitHub Actions run on the merged commit rather than trusting this document.

## Next work

A first-colony content expansion (nine structures and nine policies across seven families) completes the opening slice: nutrient, energy, biomass and insight tier-ups (Surface Pilus, Chromatophore, Flagellum, Nucleoid) plus Stress Response, Quorum Sensing, Rapid Reproduction, Selective Uptake and Parallel Experiments. The balance targets for all of it remain proposals, not measurements.

Playtest the M1 economy to tune the proposed balance targets (structure costs, upkeep, allocation yields, insight prices, population growth rate). Balance values and the under-one-hour opening pacing are proposals, not measurements. After a playtest-informed tuning pass, consider M2 (civilisation layer, research, offline progression, a non-reset breakthrough). Do not expand content to hide a weak loop; confirm concrete acceptance criteria with the owner before going beyond M1.

## Limits and handoff

The owner authorised the development setup and its merge, and (D21) merging approved task branches after confirming CI on the head commit; deployment, new dependencies and material scope changes still need approval. M1 is the focused prototype: no adaptive/RL algorithm, no offline progression beyond clock-guarded catch-up, no multiplayer or cloud saves.

## Handoff

- Branch: feat/m1-economy (committed locally; to be pushed and opened as a PR).
- Completed: M1 economy engine, content, protected saves, playable dashboard UI, and tests (see State).
- Checks run: `npm ci` (193 packages, 0 vulnerabilities); `npm run check` exit 0 (format, lint, strict types, 50/50 unit tests, production build); `npx playwright test` 3/3; `npm audit --audit-level=high` 0 vulnerabilities.
- Failures or unverified items: CI not yet observed on the pushed commit.
- Pending approvals: merge of feat/m1-economy after green CI.
- Next concrete task: playtest and tune M1 balance; then confirm M2 scope with the owner.
