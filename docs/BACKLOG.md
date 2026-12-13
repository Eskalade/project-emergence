# Backlog

This is the task source of truth until explicitly migrated to GitHub Issues. All implementation tasks below are proposals awaiting approval.

## M0 — Project foundation

Status: documentation prepared on docs/project-foundation; pending review.

Acceptance: repository remains private; project direction is recorded; agents can identify accepted decisions, current status and next tasks; local document links resolve.

## M1 — Economy prototype

Proposed scope: a small desktop interface, nutrients/energy/biomass/population introduced gradually, several purchasable biological structures, manual allocations and four fixed policy cards. Include reliable saving and a clear next objective. Confirm exact resources before coding.

Acceptance:
- Purchases and upkeep reconcile with displayed production.
- Player can diagnose a bottleneck and choose between investment routes.
- Policies visibly affect behaviour; manual strategy stays authoritative.
- Save/load and invalid-import handling preserve progress.
- A short playtest can compare at least two reasonable strategies.
- Resource accounting and purchase edge cases are verified.

Sequence: approve setup → engine/content foundation → playable purchase/allocation loop → policy interactions → saving → playtest and tuning. Do not expand content to hide a weak loop.

## M2 — Complete opening slice

Proposed scope: expand toward 12 base policies and two upgrades each, additional habitat conditions, research, offline progression and one non-reset breakthrough. Counts are adjustable targets.

Acceptance: multiple viable strategy profiles; upgrades add meaningful effects; the first breakthrough preserves progress; idle return is understandable and safe; forecasts explain uncertainty.

## M3 — Complex life and early civilisation

Proposed scope: specialisation, larger-scale organisation, settlement economy, jobs, buildings and technology. Preserve a meaningful relationship between earlier biological choices and later civilisation development.

Acceptance: transition introduces new decisions and reduces repetitive micromanagement. It must not simply rename the opening resources.

## M4 — Industrial and space civilisation

Proposed scope: energy systems, supply chains, research institutions, logistics, planetary conditions and expansion. Research each system and agree on scope before implementation.

## Supporting tasks before M1

- Review and pin selected external instructions; record provenance and conflicts.
- Confirm dependency versions, numerical range and save format.
- Decide first milestone acceptance and expected session pacing.
- Propose build/test commands and CI configuration for approval.

## Later decisions

Actual adaptive learning should be a bounded experiment after fixed policies work. Multiplayer, accounts, cloud saves and paid services are outside the first playable scope.
