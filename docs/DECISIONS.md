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
- The particular adaptive-learning algorithm: tabular Q-learning is recommended in IMPLEMENTATION_PLAN, not yet selected by the owner.
- Exact breakthrough qualification, delegation limits/training delivery, respec rules and offline cap. Bounded Living Policies are accepted as a design direction under D25.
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

## Dashboard and Living Policies planning — 14 December 2026

| ID  | Status                                                 | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D24 | Accepted direction; implementation pending             | The owner requested a compact interface inspired by Evolve's structure buttons, resource dashboard and side event log, with an original, more polished identity. They liked the proposed direction and suggested the third Shift detail tier may be unnecessary. Plan one hover/focus detail layer with pinning and accessible touch inspection; exact placement remains a design choice. The standalone mockup is illustrative, not game implementation or balance approval.                                                       |
| D25 | Accepted design direction; mechanics provisional       | The owner likes Living Policies and the first Tidal Shallows / Adaptive Foraging concept: choose a goal, delegate a bounded team, preserve reserve limits, learn context-dependent behaviour, compare candidate with established policy and explicitly adopt. Preserve player control over economy, construction and research. Knowledge should carry forward without mandatory resets. They are open to non-RL alternatives if more enjoyable. Algorithm, costs, timings, training mode and evaluation thresholds remain proposed. |
| D26 | Accepted documentation task; explicit no-code boundary | The owner requested a Markdown implementation plan for bug fixes, UI and the first learning policy, including actual learning mechanics, plus updates to repository context for another agent. They explicitly said “dont code yet.” Authorised work is documentation and planning only. This does not authorise game implementation, deployment, new dependencies or blanket merges; D21 still applies only to subsequently authorised implementation tasks.                                                                       |

See [implementation plan](IMPLEMENTATION_PLAN.md) for evidence, task briefs, proposed algorithm, acceptance checks and the next-agent checklist. The newly recommended simulated-rehearsal training mode is not itself an owner decision.

## Save recovery implementation — 14 December 2026

| ID  | Status                       | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D27 | Accepted implementation task | The owner instructed: “lets start implementing the plan, start with the save and progress loss bugs first” and requested ongoing context updates. This supersedes D26's no-code boundary for P1/R1. Implement save/lifecycle recovery and validation with regression checks. UI redesign, habitat/learning mechanics and offline/accounting changes remain subsequent packages; do not infer approval of their unresolved design choices. Existing D21 merge/CI requirements apply. |

## Active-play timing — 14 December 2026

| ID  | Status                                 | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D28 | Accepted implementation task           | The owner authorised P2 timing/accounting/resource-rate fixes and ongoing context updates.                                                                                                                                                                                                                                                                                                                                                                                              |
| D29 | Accepted; supersedes offline proposals | The owner then stated “actually i dont want offline progress.” Do not award elapsed-time production on load/import/reopen. Active idle play remains possible while the game is visible. The implementation also pauses when the document is hidden and discards suspended callback gaps rather than awarding catch-up; this interpretation was stated in chat. Saved timestamps are metadata, not payout clocks. Offline caps, return rewards and offline-learning plans are withdrawn. |

## Compact dashboard implementation — 14 December 2026

| ID  | Status                       | Decision                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D30 | Accepted implementation task | The owner instructed implementation of P3 based on the mockup: structure buttons, resource dashboard, side event log and ongoing context updates. Includes accessible inspection/pinning, chronological save-compatible activity and responsive layout. Existing passive policies/upgrades remain accurately labelled; Living Policies/habitat mechanics are not part of P3. D29 no-offline behaviour remains in effect. |

## Tidal habitat/manual baseline — 14 December 2026

| ID  | Status                        | Decision                                                                                                                                                                                                                                                                                                                                                                  |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D31 | Accepted implementation scope | The owner authorised P4: build Tidal Shallows plus manual and fixed-policy baselines before adding learning, keeping context current. This authorises the bounded habitat/team/expedition mechanics in P4; exact coefficients remain provisional and subject to playtest. No learner or automatic purchases/research are included. No offline progress remains in effect. |

P4 implementation choices within that task: opt-in habitat after a membrane, up to four unassigned individuals, three paid/action presets, explicit reserve floors, a visible seeded phase schedule and a fixed five-second decision rule. These are implementation/balance choices, not separate owner-selected numeric requirements. The baseline is available immediately for comparison; experiencing a full tide cycle is encouraged, not a mandatory timed unlock.

## Learning experiment and exploration roles — 14 December 2026

| ID  | Status                         | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D32 | Accepted implementation scope  | The owner authorised P5: build the actual learning experiment, compare against the fixed baseline, verify useful learned behaviour, keep context current and assess fun using the established design/research. This authorises isolated local Q-learning/evaluation and a minimal experiment inspection panel. It does not justify claiming enjoyment or automatically deploying a failed candidate.                                                                                                          |
| D33 | Accepted progression direction | Asked how basic free exploration should coexist with paid habitat expeditions, the owner selected: “Keep basic exploration; give habitat expeditions unique discoveries and progression.” Keep the basic insight allocation and its earned progress. Habitat-only discovery/project payoffs are the agreed direction for the next design/implementation increment; their exact content, gates and costs are not yet specified. Do not conceal the current economic gap by quietly weakening the legacy route. |

P5's measured candidate gains insight but fails its reliability/score gate and switches excessively. Keep it experimental; no live adoption is implemented. See [experiment report](LEARNING_EXPERIMENT.md) for the protocol and evidence. Simulated rehearsals, versioned Q-learning settings and the expanded 1,000-episode budget are engineering choices within D32, not separately owner-selected numeric balance requirements. No offline training/progress is introduced.

## Habitat progression, smoother learning and conditional adoption — 15 December 2026

| ID  | Status                        | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D34 | Accepted implementation scope | The owner authorised P6: unique habitat discoveries/progression, smoother learned switching, faster training, and live adoption **only if checks pass**, with ongoing context updates. This carries D33's preserved basic exploration and D29's no offline progress/training forward. Implement a bounded habitat payoff, fresh versioned comparisons, explicit reversible adoption and safe rejection; failed models remain experimental. No new dependency, deployment, automatic economy/research control or mandatory reset is authorised. |

P6 implementation choices: three paid tide surveys, a player-funded 80 nutrient / 40 energy / 5 biomass lagoon sidegrade, 15-second learned action dwell, a conservative spending budget, worker-based 1,000-episode rehearsals and stricter paired evidence. These are provisional engineering/balance choices within D34, not separately owner-selected numeric requirements. The reference candidates fail; adoption remains disabled for them. See [P6 results](P6_RESULTS.md) for measured evidence, limitations and the distinction between learned estimates and authored safeguards. Further tuning requires a new untouched holdout; v2's final suite is now known.

## Useful learning repair — 15 December 2026

| ID  | Status                       | Decision                                                                                                                                                                                                                                                                                                                                                              |
| --- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D35 | Accepted implementation task | The owner requested fixing why the learner loses, making it learn useful behavior, using a fresh holdout, preserving adoption checks and updating context. This authorises representation/training repairs and evidence/compatibility work within L2/L3, not weakened baselines, reward inflation, new economy control, dependencies, deployment or offline training. |

Development-selected v3 uses compact episodic policy search to fit seven phase-specific supply parameters from experienced returns. Initial targets are identical across tide phases; learned timing is not seeded from the fixed rule. Ranking prioritizes completed surveys before the unchanged score to honor the existing no-survey-loss goal. These are engineering choices under D35, not new owner-selected game mechanics. All numeric adoption margins/opponents/accounting remain unchanged. Fresh IDs and the pre-final freeze are in [LEARNING_FIX_PLAN](LEARNING_FIX_PLAN.md). Final v3 evidence qualifies sustainable, real-opening and lagoon reference models, while scarce, ample and membrane-only candidates remain rejected. See [LEARNING_RESULTS](LEARNING_RESULTS.md). Do not use these known final IDs for further tuning.

## Complete local checkpoint — 15 December 2026

| ID  | Status                   | Decision                                                                                                                                                                                                                                                                                                                                                 |
| --- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D36 | Accepted repository task | The owner requested committing everything and a complete progress summary. Capture accumulated P1–P6/D35 source, tests, context, mockups, screenshots and experiment evidence in one local checkpoint. Routine formatting of the included mockup HTML resolves the prior full-check blocker. This request does not instruct a push, merge or deployment. |

## P7 opening playtest and usability — 15 December 2026

| ID  | Status                        | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D37 | Accepted implementation scope | The owner authorised P7: playtest the opening and improve fun, pacing and clarity, with ongoing context updates. Perform isolated actual UI journeys, fix observed guidance/usability problems and measure pacing. Preserve the economy, saves, player control, no offline progress and strict learning adoption. No new habitats/eras/dependencies/deployment or claim that tests establish enjoyment/the unfinished settlement opening's hour target. |

Scope selected from baseline observations is in [P7_PLAYTEST](P7_PLAYTEST.md). Initial routes reach the lagoon within~1–2 accelerated active minutes, so this pass prioritizes truthful guidance, optional complexity and investment clarity instead of adding rewards or waits. Algorithm/scoring/balance changes would require a new holdout; none are selected for this presentation pass.

## Complete merge and Pages release — 15 December 2026

| ID  | Status                           | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D38 | Accepted repository/release task | The owner explicitly requested committing P7, merging everything to main and deploying GitHub Pages. This authorises publishing the accumulated local history (including the prior owner commits/checkpoint), a reviewed PR merge after exact-head CI, and Pages deployment/verification. GitHub already reports the repository as public. The owner clarified that public visibility is needed for Pages; after explaining that GitHub Free requires public source while paid plans support private source, the existing public repository is retained for this release. This supersedes D11’s private-source requirement for this repository. Do not change visibility without further approval. |

Release outcome: PR #8 merged after exact-head CI; Pages deployed and live-verified. See [release evidence](RELEASE_2026-12-15.md).

## Optional replay reset — 15 December 2026

D39 — Accepted: the owner requested a reset button for browser playtesting, then explicitly requested commit, merge and Pages redeployment after implementation. Add confirmed voluntary replay reset, clearing the current colony, allocation preferences and saved rehearsals. Preserve an exportable pre-reset colony snapshot; cancellation/storage failure must retain current progress. No prestige reward, forced reset, learner/balance change or dependency is included. D21 exact-head CI still applies.

## Quieter UI and tutorial direction — 15 December 2026

D40 — Accepted direction/research request: the owner finds expedition onboarding complex and the interface too wordy. They request a tutorial, concise buttons without inline descriptions or Needs X more text, white purchase text when affordable and red when unaffordable, plus a renewed Evolve game/code/player-feedback review. [EVOLVE_UI_REVIEW](EVOLVE_UI_REVIEW.md) records observed evidence and proposed implementation. Exact tutorial sequence, staged controls and optional short labels remain design recommendations, not tested mechanics. This pass changes documentation only. No new content, economy/learning tuning, offline progress or prestige is implied.

## Human civilisation is the main game — 15 December 2026

D41 — Accepted campaign emphasis: the owner wants the majority of play to focus on the human era: civilisation, constructing buildings and gradually discovering science, inspired by Evolve. They are open to removing content from the current biological phase. Preserve cell-to-space continuity, but treat early biology as a short prologue rather than the main game. This supersedes any assumption that the current habitat/learning milestone must become an elaborate mandatory opening. Exact cuts, timing, human-era sequence and placement of Living Policies remain proposals; existing saves/earned progress must be accounted for before removal. No production content is removed in this discussion.

## Short origins and first settlement plan — 15 December 2026

D42 — Accepted documentation-only task: the owner requests a detailed shorter biological opening, first human settlement, building/science unlocks, tutorial and updated context, and explicitly says “dont code yet”. [SETTLEMENT_PLAN](SETTLEMENT_PLAN.md) is the current proposal. D40's concise UI and D41's human-era emphasis are confirmed direction; the plan's three-structure route, eight-building/five-discovery roster, rates, pacing, chapter/save schema and package order are recommendations awaiting implementation authorisation and testing. Preserve existing colony saves, historical learning results and D29 no-offline rules. This request does not authorise code, content removal or deployment.

## S1 campaign saves and transition — 15 December 2026

D43 — Accepted implementation task: the owner requests S1 save compatibility and campaign transition from SETTLEMENT_PLAN, preserving existing saves and ongoing context. This supersedes D42's no-code boundary for S1 only. Implement validated schema1→2 migration, protected original-save archival, full-campaign import/export/backup/reset/recovery, an explicit one-time human-camp transition and paused earlier-chapter behavior. Human construction/simulation, shortened-origin presentation, tutorial redesign and learning/balance changes remain S2–S5. No new deployment is authorised. D21 permits merge after exact-head CI.

D43 clarification: during S1 the owner reiterated an Evolve-like brief cell-to-people sequence and most content after human arrival. S1 establishes the saved chapter boundary; its simple camp foundation is not the finished evolution sequence or settlement gameplay. Those remain S2/S3. No species-branch tree or extra biological content is inferred.

## S2 shorter origins and compact UI — 15 December 2026

D44 — Accepted implementation task: the owner requests S2 from SETTLEMENT_PLAN: a short Evolve-inspired biological opening and compact UI, with most depth reserved for humanity, existing saves preserved and context kept current. Implement progressively revealed biological investments, a concise lineage transition, white/red affordable/unaffordable labels and contextual inspection. Existing schema1 and pre-S2 schema2 colonies retain legacy systems. Human production/buildings and full S5 tutorial remain later packages; no learning tuning or deployment is authorised. D21 permits merge after exact-head CI.

S2 engineering interpretation: new campaigns use an additive origin-version marker; old/unmarked or advanced colonies retain legacy access with exact pre-S2 raw archives. The new route has three investments, contextual help and a concise deep-time bridge, not a new species tree. A reproduced five-gatherer energy stall motivates an explicit new-route-only Gather reserves / Resume action using unchanged kernel yields; no resource gift or legacy/learning retune. Human production remains S3.

## S3 human settlement economy — 16 December 2026

D45 — Accepted implementation task: the owner requests S3 food, wood, housing and worker assignments, with existing saves preserved and ongoing context. Implement a pure active-only fixed-step human camp economy, Shelter/Wood Camp, whole-worker conservation, food/storage accounting, housing-gated arrivals, recoverable shortages and compact accurate UI. Use the plan's provisional coefficients as a first prototype; distinguish observations from tested fun/balance. S4 discoveries/advanced buildings, human learning and deployment remain outside scope. D21 permits merge after exact-head CI.

## S4 practical settlement discoveries — 16 December 2026

D46 — Accepted implementation task: the owner requests S4 Hearth, Knowledge and practical discoveries from SETTLEMENT_PLAN, preserving existing saves and ongoing context. Implement player-directed Hearth/Observer, Stoneworking/Cultivation/Toolmaking/Food Storage/Cooperation, specialist buildings/workers, saved production/reveal progress and a permanent village milestone. Use the existing plan’s provisional coefficients and demonstrate both food/housing-first and wood/knowledge-first routes. Resource management, construction and research stay manual. S5 saved tutorial, human learning, later eras, deployment and new dependencies are excluded. D21 permits merge after exact-head CI.

D47 — The owner instructed “continue” after S4 named S5 as next. Authorises saved skippable/replayable contextual guidance, preserving existing saves and manual choices. No balance changes, later content, human learning or deployment. D21 exact-head CI applies.

D48 — Owner requests “go on” after the S5 handoff identifying S6 next. Authorises measured opening playtests and focused pacing/clarity fixes with preserved saves/context. No deployment, new era or human learner. Owner enjoyment/comprehension needs actual feedback; do not infer it from scripts. D21 CI/merge requirements remain.

D48 feedback: the owner has not yet played the new settlement. This pass can establish correctness/readability and prepare a first playthrough; it cannot claim owner fun or comprehension acceptance.

D49 — Owner reports the settlement feels good to play and requests differentiation/game-design research, relevant AI gamedev repositories applied appropriately, explicit storage-cap feedback, balanced repeatable Hearths, varied occasional events and an interesting future upgrade direction. Implement the concrete local refinements, preserve saves and record the broader proposals. No deployment is inferred. D21 CI/merge applies.

D49 future direction: technologies should be more specific and have intermediate practical steps, teaching how people developed techniques. Research historical dependencies and regional variation before implementing future eras; separate evidence from a simplified game sequence. This is future research/design direction, not permission to add every proposed technology now.

## Deep incremental civilisation — 16 December 2026

D50 — Accepted direction and continued implementation: the owner rejects a three-Hearth ceiling and confirms unbounded repeatable economic construction, a deep and expanding set of specific connected human technologies, and “the civilisation that remembers how it learned.” Study Evolve’s interconnected systems and continue content/refinement in tested slices. The owner agrees with the mastery/uncertainty theory as a design direction, not a claim of proven enjoyment. This supersedes D49’s three-copy implementation and its future-only boundary for this next technology slice. Keep player-directed economy, preserved saves, no mandatory prestige, no offline progress and strict later learning adoption checks. Exact technology effects and balance remain implementation choices to test. D21 permits exact-head-CI merge; no deployment authorised. See [current slice](REMEMBERING_VILLAGE.md).

## Nearby costs and continued content — 17 December 2026

D51 — Owner requests Evolve-style contextual costs and minimal structure effects without scrolling to a distant inspector, instructs source review and implementation, then continued code/content work. Implement anchored hover/focus details and explicit pinned/touch actions without accidental spending or layout movement. Preserve prices, saves, manual economy and learning checks. Continue D50’s connected technology direction in a subsequent tested slice. D21 exact-head CI/merge applies; deployment is not authorised. See [tooltip brief](NEARBY_COSTS.md).

D51 continuation — Implementation-selected slice under the owner’s D50/D51 continuing-content instruction: paid Kiln firing and brick construction, with a research/production labour tradeoff, actual completed-batch experience revealing Masonry, six connected techniques and four repeatable buildings. See [contract and provisional balance](KILN_CONSTRUCTION.md). No new Clay currency, job category, dependency, human learner, mandatory reset, offline work or deployment is introduced. This is not an additional owner choice of exact numbers.

## R1 — Civilisation review and first repairs

The owner requested documentation of all findings, recommendations and UI work, then a start on implementation. [Roadmap](CIVILISATION_REVIEW.md). Begin with Concrete reachability, labour conservation and partial fuel. The instant recipe, prices and crew priorities are provisional implementation choices. No deployment, dependency or automatic approval of every proposed later feature. D21 applies.

## R2 — Settlement UI overhaul

Owner requested R2 following the [review](CIVILISATION_REVIEW.md) with compact, usable late play. [Implementation choices](R2_SETTLEMENT_UI.md) include panel thresholds and milestone labels. Preserve direct player control, existing saves and active-only time. No later-era implementation or deployment is inferred. D21 applies.

## R3 — Manufacturing and industry

The owner requested implementation of the [manufacturing plan](CIVILISATION_REVIEW.md), meaningful material uses, playability and current handoff files. [R3](R3_MANUFACTURING.md) records implementation choices, including the ore abstraction, shared setup and paid jobs. No change to deployment, no trade authorisation or new dependencies. D21 applies.

## R4 — First caravan

Interpreted the request to continue after R3 as the next bounded [trade slice](R4_TRADE.md). The reserve, price and route are implementation choices open to playtesting. Wider logistics, other roadmap phases and deployment remain separate.

## R4 — Partners and roads

Owner explicitly approved merging #52 and subsequent work, and requested trading partners, carts and roads. Continue D21 exact-head checks. Merge permission does not include deployment. Partner prices and the revised research split in [R4](R4_TRADE.md) are balance choices.

## R4 — Markets and river shipping

Owner requested markets, merchant relationships, waterways, shipping, balance checks, current context and merge. [R4](R4_TRADE.md) records the implementation choices including delivered-load standing, a shared river and simultaneous shipments to distinct partners. Prices and thresholds are provisional. No deployment requested.

## R4 — Sustained trade playtest

Owner requested longer playtesting, balance and UI refinements, context updates and merge. The [three-trip option](R4_TRADE.md) is a pacing adjustment based on scripted comparisons. All spending remains manual. No standing orders or deployment.

## Workshop orders and automation

Owner authorised production queues, conditional manufacturing policies, an automation upgrade, playtesting and merge. [Workshop orders](WORKSHOP_ORDERS.md) records the chosen unlock and safeguards. Only player-configured manufacturing rules can initiate recurring purchases. No automatic building, staffing, research or trade renewals. No deployment requested.

## R5 — Education

Owner requested the [R5 roadmap](CIVILISATION_REVIEW.md), additional manufacturing and automation, playtesting, updated handoff and merge. [R5 education](R5_EDUCATION.md) records implementation choices and provisional balance. Common Knowledge and explicit workshop targets remain. R6 and deployment are separate.

## R6 — Chronicle

Owner requested the [R6 roadmap](CIVILISATION_REVIEW.md), discoveries driven by play, playtesting, handoff updates and merge. [Chronicle](R6_CHRONICLE.md) records provisional thresholds, costs and river effects. Research stays manual. R7 and deployment remain separate.

## R7 — Forestry Office

Owner requested the [R7 roadmap](CIVILISATION_REVIEW.md), useful learning, playtests, context updates and merge. [Forestry results](R7_FORESTRY.md) record provisional prices, synthetic seasons and conservative acceptance tests. No learned forestry candidate qualified for live control. Keep manual takeover and opt-in fixed automation, with advisory learning only. No deployment or R8 approval.

## R7.1 — Settlement history

Owner requested forestry learning from settlement history, labour competition, less switching, fresh comparisons without weaker adoption checks, context updates and merge. [R7.1](R71_FORESTRY.md) records implementation choices and mixed evidence. Both stress and standard suites are required. Learned policies stay advisory. No deployment requested.

## R8 — Industrialisation and power

Owner requested [R8](CIVILISATION_REVIEW.md), including factories, fuel processing, railways, playtesting, context updates and merge. [Industry](R8_INDUSTRY.md) records implementation choices and provisional timings. Services and backup are opt-in. No change to forestry adoption. Deployment and R9 remain separate.

## R9 — Information age

Owner requested electronics, computing and automation under [R9](CIVILISATION_REVIEW.md), with playtesting, context updates and merge. The [implementation notes](R9_INFORMATION.md) distinguish the chosen resource floors, consumable Designs and scheduling trade-offs from the brief. Costs and pacing remain provisional. No change to forestry adoption or deployment approval.

## R10 — Aerospace

Owner requested [R10](CIVILISATION_REVIEW.md) including satellites, orbital infrastructure, missions, playtesting, context updates and merge. [Aerospace](R10_AEROSPACE.md) records the chosen implementation and provisional balance. Deployment and further expansion remain separate.

## F1 — Selected objectives

Owner requested the [full gameplay review and roadmap](GAMEPLAY_REVIEW.md), F1 objectives and production dependency tracking, playtesting, handoff and merge. One active goal, standard recipe estimates and village availability are implementation choices. No permission for automated spending, deployment or later roadmap phases is implied.

## F2 — Settlement interface

Owner requested [F2](GAMEPLAY_REVIEW.md), compact desktop and mobile controls through late play, playtesting, context updates and merge. [Interface notes](F2_INTERFACE.md) record layout thresholds, device-local pins and measurements. No expansion of policy authority, save schema or deployment permission.

## F3 — Parallel manufacturing

Owner requested industrial specialisation, parallel manufacturing, playtesting, handoff and merge. [F3 notes](F3_LINES.md) record the chosen six sectors, routing, shared limits and provisional economy. No additional automation authority or deployment.

## F4 — Public works and mission operations

Owner requested recurring industrial demand, infrastructure projects, meaningful activities during missions, playtesting, handoff and merge. [F4](F4_PROJECTS.md) documents implementation choices and provisional balance. No automatic upkeep, new policy authority or deployment.

## F5 — Technology interactions and milestone rewards

Owner requested F5, responsive events, playtesting, handoff and merge. [Traditions](F5_TRADITIONS.md) records the six selectable rewards, event conditions and provisional balance. No additional policy authority, deployment or later phase is approved.

## L1 — Civilisation memory

Owner requested local history, observations, economic diagnostics, playtesting, handoff and merge. [L1 notes](L1_MEMORY.md) record sampling, comparison and display choices. This phase does not grant forecasting, training, automatic spending, delegation or deployment authority.

## L2 — Council of Elders

Owner requested the Council, food and population forecasts, playtesting, context updates and merge. [L2 notes](L2_COUNCIL.md) document the chosen minute horizon and manual experiments. Further training, delegation and deployment remain separate decisions.

## L3 — Artisan Guild

Owner requested manufacturing priority learning, fixed comparisons, playtesting, context updates and merge. [L3 report](L3_GUILD.md) records the implementation choices, independent tests and trade-offs. Goal tracking itself never starts an experiment. No automatic purchasing, rule changes, deployment or L4 delegation approved here.

## L4 — Policy explanations and delegation

Owner requested explanations, comparisons, reversible delegation, manual overrides, fresh tests without weaker checks, handoff and merge. [L4 evidence](L4_DELEGATION.md) records the chosen scope and failed learned safety screen. Fixed schedules require explicit player approval. No deployment approved.

## L5 — Trade, forestry and energy

Owner requested the Merchant Guild, Forestry Office and Energy Authority, fresh playtests, unchanged adoption checks, context updates and merge. [L5 results](L5_INSTITUTIONS.md) record the chosen comparisons and limitations. No new delegated authority or deployment.

## L6 — Institutional memory

Owner requested institutional memory, Chronicle achievements, emergent civilisations, playtests, context updates and merge. [L6 memory](L6_MEMORY.md) records the selected thresholds and optional tradition switches as implementation choices. No successor campaign, reset, additional policy authority or deployment approved.

## L6.1 — Decisions from experience

Owner requested deeper strategic use of memories, varied settlement playtests, context updates and merge. The manual interventions and shared wait in [Council decisions](L61_COUNSEL.md) are implementation choices. No new policy authority or deployment.

## L6.2 — Council attention and release

Owner requested longer Council playtests, less repetitive decisions, context updates, merge and deployment. [Council focus](L62_FOCUS.md) records the selected matching rules and measurements. The deployment approval covers this release on the existing GitHub Pages site.

## L6.3 — Changing priorities

Owner requested evolving settlement tests, unobtrusive idle cues, easier switching, updated context and merge. [Changing priorities](L63_REPEATS.md) records the 45-second grace and session controls as implementation choices. No deployment or new policy authority.

## L6.4 — Intermittent production

Owner requested testing and refining Council idle alerts across intermittent late-game production, context updates and merge. [Timing evidence](L64_CADENCE.md) records implementation choices and limitations. No deployment or additional policy authority.
