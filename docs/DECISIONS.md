# Decisions

Recorded 13 December 2026. Accepted entries reflect the owner's instructions; proposed entries are not implementation approval.

| ID  | Status                                      | Decision                                                                                                                           |
| --- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| D01 | Accepted                                    | Desktop-browser incremental game inspired by Evolve Idle, with an original identity.                                               |
| D02 | Accepted                                    | Full progression includes cells, complex life, civilisation, technology and space.                                                 |
| D03 | Accepted                                    | Resource management, buying structures and research remain strategic player actions.                                               |
| D04 | Accepted                                    | Many policies and upgrades, including additional effects; start with policy cards and adjustable priorities.                       |
| D05 | Accepted                                    | Bounded adaptation is welcome; the player keeps strategic control.                                                                 |
| D06 | Accepted                                    | Hybrid active/idle play and substantial gradually introduced complexity.                                                           |
| D07 | Accepted                                    | Avoid mandatory prestige; develop alternatives through breakthroughs and delegation. Exact mechanics remain proposed.              |
| D08 | Accepted                                    | Mild setbacks may reduce efficiency or stall growth; ordinary absence should not destroy achievements.                             |
| D09 | Accepted                                    | Grounded science with restrained fiction, researched before major content implementation.                                          |
| D10 | Accepted                                    | Owner directs and playtests; agents handle code and technical work.                                                                |
| D11 | Accepted                                    | Repository name project-emergence, under Eskalade, private.                                                                        |
| D12 | Accepted                                    | Prepare repository documentation on a setup branch and open a PR for review.                                                       |
| D13 | Accepted; selection recorded in AI_WORKFLOW | Use Hermes GitHub guidance and selected strong engineering practices; selected files have been reviewed and pinned for this setup. |

## Follow-up approvals

The owner approved these choices after PR #1 was merged:

| ID  | Status             | Decision                                                                                                                                                         |
| --- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D14 | Accepted           | Biological opening should reach the first settlement in under one hour of ordinary mixed play. Exact pacing must be tested.                                      |
| D15 | Accepted           | A broad policy catalogue with many upgrades/effects; do not restrict the game to a tiny configurable set. Reveal complexity gradually.                           |
| D16 | Accepted           | Compact scientific-dashboard interface: resource columns, building lists, research view and restrained animations.                                               |
| D17 | Accepted           | TypeScript, React, Vite, separate simulation engine, Vitest and Playwright; local saves with backup and import/export.                                           |
| D18 | Accepted           | Use selected Hermes instructions here rather than installing a separate Hermes Agent runtime. Selected files were inspected and pinned during development setup. |
| D19 | Accepted direction | Build the colony economy first, then demonstrate the transition to a civilisation with buildings, jobs and research.                                             |

## M2 opening slice

The owner approved the plan for the M2 opening slice (M2: expand toward 12 base policies and two upgrades each).

| ID  | Status   | Decision                                                                                                                                                                                                                                                                                                                                                              |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D22 | Accepted | Reveal the upgrade tree as earned: a policy prerequisite tree gates tier-2 policies behind their base policy, a deterministic offline-safe milestone event log fires milestones once, and policy upgrades require their base policy plus a milestone event; every upgrade shares the base policy's modifier pipeline and never multiplicatively stacks the same axis. |
| D23 | Accepted | Cost scaling (roughly 1.15x), proportional production coupling and smart auto-allocate form the resource-accounting baseline for the opening.                                                                                                                                                                                                                         |

## Still proposed

- The opening balance for the two-upgrades-per-base-policy structure (upgrade and insight costs, event thresholds), and the detailed opening pacing to fit the under-one-hour budget.
- The exact opening resources, 12-policy/36-node target and detailed first-session timing within the under-one-hour opening.
- The particular adaptive-learning algorithm.
- Breakthrough qualification, delegation, respec rules and offline cap.
- Final title, licence, hosting and broader merge autonomy.

## Approval handling

Repository creation and documentation preparation were authorised; do not reopen those permission questions. Review of this documentation does not silently approve every suggestion. New owner decisions supersede earlier proposals and should be recorded here alongside affected design changes.

## Development setup authorisation

| ID  | Status   | Decision                                                                                                                                                                                                                                                          |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D20 | Accepted | Owner explicitly authorised preparing the development setup and merging it. Includes the scaffold, compatible pinned tooling, automated verification and selected project-local engineering instructions. Does not authorise deployment or blanket future merges. |

## Merge autonomy

| ID  | Status   | Decision                                                                                                                                                                                                                                                                             |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D21 | Accepted | The owner authorised merging approved task branches without per-PR confirmation. Agents open a PR, confirm CI on the head commit, merge it, and verify the remote result. Deployment, hosting, licence, new dependencies and material scope changes still require explicit approval. |

D21 grants merge autonomy, not scope autonomy: work must still fall inside an approved task and its acceptance criteria.
