# Current status

Dated: 14 December 2026.

## State

Private repository Eskalade/project-emergence. Documentation PRs #1–#4 are merged (setup, approved pacing/direction, agent-workflow plus PR template). The `feat/m1-economy` branch implements the first playable colony economy (milestone M1: economy prototype).

The development environment (Node 24, exact pinned dependencies, lockfile, strict TypeScript, Prettier, ESLint, Vitest, Playwright, GitHub Actions CI, local saves) was merged in PR #3. M1 turns that shell into an actual playable economy: a deterministic simulation engine, typed content, protected saves, and a dashboard the owner can read and drive.

M1 scope delivered:

- Simulation engine (`src/engine/economy.ts`): per-tick production/consumption, purchases with cost/prerequisite/max-count, population allocation (growth/gathering/exploration) with real effects, policy modifiers, biomass-throttled population growth, and clamped negatives.
- Content (`src/content/`): resources, nine biological structures, nine policies across seven families, and allocation definitions, all with stable IDs.
- Saves (`src/engine/save.ts`): schema version, validation and migrations; the UI auto-loads, debounced-saves to localStorage, and supports export/import with invalid-import protection.
- Interface (`src/ui/EconomyView.tsx`, wired into `App.tsx`): resources with net rates, allocation controls, structures with readable costs/upkeep/prerequisites, policy unlocks from insight, and a live "next objective" bottleneck hint.
- Tests: engine unit tests plus three Playwright journeys (shell and full scope, keyboard navigation, and a real allocation + purchase).

### M2 — policy prerequisite tree, milestones and upgrades

Branch `feat/m2-policies-upgrades` (committed locally). Extends the first-colony opening so policies read as earned rather than always-on.

- Policy prerequisite tree: tier-2 policies (Selective Uptake, Quorum Sensing, Rapid Reproduction, Parallel Experiments) require their base policy first, forming a prerequisite path through the opening.
- Milestone event log: deterministic, offline-safe milestones (`first_energy`, `population_10`, `nutrient_surplus`, `energy_surplus`, `first_reproduction`, `population_20`, `insight_50`) fire once on a foreground tick or offline catch-up when a resource/structure threshold is crossed; surfaced in a new panel.
- Policy upgrades: two upgrades per base policy (18 total), each applying a distinct `PolicyModifier` key so a policy's own upgrades never multiplicatively stack the same axis; a subset is gated behind a milestone event. Upgrades flow through the same modifier pipeline as base policies.
- Resource accounting: proportional production coupling, ~1.15x cost scaling and smart auto-allocate, keeping rates, costs and allocation yields consistent.
- Saves: additive schema — `upgrades`/`events` are optional and normalised in `migrateSaveData`, preserving legacy saves with no progress loss.
- UI: an Upgrades panel (base-policy label, event gate, cost), prerequisite/event gating shown on policies, and a milestone log.

## Verification

Local run on Node 24 with the committed lockfile:

- `npm ci` → 193 packages, 0 vulnerabilities.
- `npm run check` → exit 0: formatting clean, lint clean, strict types, 85/85 unit tests (save 21 + engine 57), production build.
- `npx playwright test` → 3/3 Chromium journeys pass, no console errors.
- `npm audit --audit-level=high` → 0 vulnerabilities.

CI on `pull_request`/`push main` runs the same `npm ci`, `npm run check`, `npm audit`, and `test:e2e`. These local results are evidence for the branch head; verify the GitHub Actions run on the merged commit rather than trusting this document.

## Next work

Retune and re-verify the opening under the new policy/upgrade dynamics and confirm the under-one-hour opening pacing (an approved gate). The balance targets for the two-upgrades-per-policy structure, event thresholds and insight prices remain proposals, not measurements; they must be tuned from a playtest. After playtest-informed tuning, consider the remaining M2 layer (additional habitat conditions, research, offline progression, a non-reset breakthrough). Do not expand content to hide a weak loop; confirm concrete acceptance criteria with the owner before going beyond the current M2 increment.

## Limits and handoff

The owner authorised the development setup and its merge, and (D21) merging approved task branches after confirming CI on the head commit; deployment, new dependencies and material scope changes still need approval. M2 so far is the opening-slice content layer: policy prerequisite tree, milestones and two-upgrades-per-base-policy, on top of the M1 economy. No adaptive/RL algorithm; offline progression remains clock-guarded catch-up.

## Handoff

- Branch: feat/m2-policies-upgrades — squash-merged into `main` as #7 (branch deleted).
- Completed: M2 opening-slice policy prerequisite tree, 18 policy upgrades gated by policy+milestone, deterministic milestone event log, ~1.15x cost scaling and proportional coupling with smart auto-allocate, additive save-schema upgrades/events, and UI panels for upgrades and milestones. (M1 and M2 are now on `main`; verify the merged GitHub Actions run rather than trusting this document.)
- Checks run: `npm ci` (193 packages, 0 vulnerabilities); `npm run check` exit 0 (format, lint, strict types, 85/85 unit tests, production build); `npx playwright test` 3/3; `npm audit --audit-level=high` 0 vulnerabilities; CI `verify` green on the merged commit #7.
- Failures or unverified items: opening pacing needs playtest confirmation.
- Pending approvals: none for #7. Next scope changes still need owner approval (deployment, new dependencies, material scope).
- Next concrete task: playtest and tune the M2 opening balance (upgrade/insight/event thresholds, cost scaling, pacing) to proposal level, then confirm the remaining M2 layer (habitat conditions, research, offline progression, non-reset breakthrough) with the owner.
