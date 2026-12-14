# P6 habitat progression and guarded adoption — 15 December 2026

Historical protocol v2 report. The current D35 repair and fresh v3 results are in [LEARNING_RESULTS](LEARNING_RESULTS.md). The P6 runner refuses to overwrite this older evidence using newer engine code.

P6 is implemented locally under D34. The habitat has a real, optional progression payoff, switching is smoother, and training is faster. **No measured reference candidate qualifies for live adoption.** The production interface keeps adoption disabled when evidence fails; do not represent the synthetic deployment tests as a successful learned policy.

Read the pre-tuning [contract](P6_PLAN.md), [raw paired evidence](evidence/P6-results.json), and historical [P5 report](LEARNING_EXPERIMENT.md). P5's known holdout was not reused for selection. Protocol v2 was frozen after development diagnostics and before the new final suite was opened. Later validation/fingerprint/UI corrections did not tune behavior; deterministic replays of the same suite are not new independent evidence. Reserve another untouched suite before further tuning.

## What the player can do

Enter Tidal Shallows after a membrane; delegate up to four unassigned individuals. Paid exploration fills one survey for the current tide phase. Each requires eight funded explorer-seconds: a full team needs two uninterrupted seconds, a split team four. Partial operation earns only paid effort. Each survey is capped and logged once. Basic free exploration still earns insight and cannot earn these surveys. Existing habitat saves keep their metrics and start the new surveys empty; no invented retroactive discoveries.

The three discoveries map nutrient pulses, stable currents and the exposed shelf. Together they allow a **manual one-time project costing 80 nutrients, 40 energy and 5 biomass**. No automatic payment or free resource reward. Completing it unlocks the sheltered lagoon without moving the team. You can choose either location:

| Location | Gathering nutrient factor, incoming / calm / receding | Exploration cost factor | Insight factor |
| -------- | ----------------------------------------------------- | ----------------------- | -------------- |
| Shallows | 3 / 1 / 0.25                                          | 1 / 1 / 1.5             | 0.65 / 1 / 1.8 |
| Lagoon   | 1.5 / 1.25 / 1                                        | 0.75 throughout         | 0.8 throughout |

Lagoon gathering is steadier and expeditions cheaper; the shallows offer higher peak insight. This is a different operating environment, not a permanent multiplier or a reset. All figures are provisional game balance, not ecological measurements. Construction, allocations and research remain yours.

A playable opening to try: build a membrane, gather through the incoming pulse, fund an Energy Ribosome to cover operating energy, then use manual/fixed expeditions to survey each phase. Decide whether the lagoon is worth its construction stockpile. Compare locations, or keep basic explorers and ignore the lab entirely. A membrane-only colony is energy-starved; learning cannot repair missing infrastructure. Enjoyment and full opening pacing still require owner playtest.

## Actual learning

The table stores estimated future reward for each visible situation/action pair. Observations include location, tide phase, whether the visible countdown is below 15 seconds, nutrient/energy surplus bins, previous action and completed survey mask. Neither the environment seed nor future phase schedule is observed. Some observations alias different underlying stocks and partial survey effort; this is a known limitation.

There are 1,000 seeded training episodes, three tide cycles each. Training uses IDs 10000–10999; development uses 20000–20011; final evaluation uses 90000–90011. Exploratory actions occur only in simulated training. The live colony receives no trial resources, surveys, history, construction or learned-value updates.

Decisions last 15 seconds. Five-second experience chunks accumulate into the executed action's return. Q-learning updates the selected value by `0.1 × (experienced return + 0.85 × best estimated next value − current estimate)`. Artificial episode truncation retains future value rather than pretending the habitat ends. The three-cycle horizon contains a whole number of 15-second actions with the current five-second phase increments. Training exploration decays from 30% toward 8%. Values and visit rows use copy-on-write; evaluation is frozen and deterministic.

Return = earned team insight + 12 per newly completed survey − interruption seconds × goal penalty (0.4 steady / 0.1 discovery / 0.8 reserves) − 0.25 per action change. Scores cannot be spent. Goal weights and survey bonus are authored game objectives. The guard, survey-aware fallback, rewards and lagoon yields are **not learned**; the action-value estimates are.

Before choosing an action, an authored conservative budget checks whether current surplus covers 15 seconds of whole-colony operating demand plus maximum possible expedition cost. It assumes no future income and bounds population growth; it does not query future tides. Gather remains available. One-person teams cannot choose a duplicate split action. Experienced actions require two visits; unfamiliar situations use guarded survey-aware fixed rules. Every quarter-second, actual exploration still pays from stocks above the owner's floors. Purchases/upkeep can cross those floors; optional expeditions cannot spend protected supplies.

## Fresh comparison results

Means over the 12 final matched scenarios. Each fixture has five population, four delegated, zero biomass, steady goal, floors 20/10 and otherwise zero allocations/policies/upgrades. Scarce starts 25/15 nutrients/energy, ample 300/200, membrane-only diagnostic 75/40 with one membrane. Starting supplies and tide timing vary by scenario. These are diagnostic fixtures, not complete playthroughs.

| Fixture / controller               |  Score | Insight | New surveys | Interrupted seconds | Switches |
| ---------------------------------- | -----: | ------: | ----------: | ------------------: | -------: |
| Scarce: candidate                  | 140.92 |  108.92 |        3.00 |                0.00 |    16.00 |
| Scarce: survey-aware fixed         | 143.45 |  113.49 |        3.00 |                0.00 |    24.17 |
| Scarce: untrained guarded fallback | 145.45 |  112.47 |        3.00 |                0.00 |    12.08 |
| Ample: candidate                   | 209.23 |  175.40 |        3.00 |                0.00 |     8.67 |
| Ample: survey-aware fixed          | 218.67 |  184.48 |        3.00 |                0.00 |     7.25 |
| Membrane-only: candidate           |  18.56 |    5.77 |        1.08 |                0.00 |     0.83 |
| Membrane-only: survey-aware fixed  |  29.20 |   10.64 |        1.58 |                0.06 |     1.67 |

All nine comparisons are retained: learned, untrained guarded fallback, original fixed reserve rule, stronger survey-aware fixed rule, established policy, gather, split, explore and basic free exploration. A compatible established model is replayed through the real live runtime, including quarter-second population-triggered fallback. With no compatible existing model, established equals survey-aware fixed. Each starts from an identical clone for that scenario, and each pays ordinary upkeep. The original fixed rule remains diagnostic; live fixed control now prioritizes unfinished funded surveys before its original buffer logic.

The scarce candidate switches about 34% less than the stronger fixed baseline, with no interruptions, but its score is 1.8% worse. The ample candidate is 4.3% worse on score and switches more than its allowed margin. The membrane-only candidate also loses surveys/insight and ends at about 0.18 energy, below the protected floor from base demand. **All fail adoption.** Basic free exploration has zero expedition costs and zero surveys; its free insight role is deliberately preserved.

Delayed credit changes outcomes: full versus gamma-zero development score is 144.36 vs 142.23 (scarce), 209.06 vs 203.88 (ample), and 15.02 vs 15.02 (membrane). This is real sequential learning with modest measured benefit over its myopic ablation in two fixtures. It does **not** outperform the stronger authored fallback; do not claim the new learner is useful enough to replace fixed play. Reduced thrashing and absence of shortages also depend on the authored dwell/budget safeguards.

## Adoption, fallback and saves

Only a complete frozen v2 candidate can be explicitly adopted after all gates pass: 5% mean score gain over both survey-aware fixed and established control, at least their survey yield and 95% of their insight, interruptions ≤ baseline +2 seconds, switches ≤ baseline +1, every ending above protected floors, and no paired score loss beyond 20% against either comparator. No relative-only exemption for an unsustainable colony.

Evidence must cover exactly the reserved 12 IDs, finite paired metrics, 1,000 completed episodes, consistent visit/update counts and matching model checksum. An untrusted `improved` flag cannot authorize deployment. A development report cannot authorize it. Main saves validate any active/previous model and evidence. Checksums detect accidental corruption; they are not anti-cheat signatures.

The build, allocations, passive policies/upgrades, team, goal, floors and location must match. A cached ruleset fingerprint covers balance content; algorithm changes must bump the protocol. Population must remain inside the actually evaluated envelope, and adoption/re-adoption requires supplies inside evaluated starting ranges. Natural stock drift after adoption does not force retraining. Changing the build/settings/location or leaving supported population conditions pauses learned mode and logs restoration of fixed control. Unknown observations fall back safely without claiming confidence.

A qualified live model is frozen, with no random exploration. Manual buttons override immediately. Revert restores a compatible previous evaluated model only inside its adoption envelope; otherwise it restores the prior manual/fixed mode. Main schema remains 1 with optional validated additions; missing legacy progression initializes without losing prior metrics. Separate rehearsal key is `emergence/rehearsal/v2`; v1 data is preserved. Isolated trial state is never copied back into live progress.

## Performance and execution

A v1 CPU profile identified `structuredClone` as the dominant cost (about 3.64 seconds self-time). Same-protocol measurement before/after redundant-copy removal:

| Work              |   Before |    After |
| ----------------- | -------: | -------: |
| 1,000 v1 episodes | 5,178 ms | 1,478 ms |
| v1 comparison     |   372 ms |    98 ms |

The development score remained exactly 113.68823505894811 in that equivalence probe. This isolates a ~3.5× training speedup from changing gameplay. v2 initially measured 1.62 / 1.64 / 2.31 seconds training and 151 / 163 / 223 ms evaluation for scarce / ample / membrane fixtures. Current replay timings are in the raw file; hardware/load affect them. The full browser pause/reload/report journey measured about 3.4–3.5 seconds in two early P6 runs, versus P5's observed 6.5–58.3 seconds. This is local evidence, not a universal promise.

A module worker now does training and evaluation. It yields after roughly 12 ms batches (one episode/comparison is atomic), posts checkpoints every 25 episodes, and evaluates one matched scenario per turn. The interface handles controls/save rendering separately. Pause/discard are acknowledged at a worker boundary; discarding removes only the v2 rehearsal, preserving the colony and v1 artifact. stale scheduled generations cannot restart a paused/replaced job. Hidden/pagehide signals pause, and returning requires explicit resume. Unmount terminates the worker. No time-based/offline progress is awarded. Abrupt close can lose up to 24 completed rehearsals since the last checkpoint plus an unfinished episode, never colony resources. Evaluation restarts its deterministic set on resume/reload; it does not retrain the frozen model.

Run `node scripts/evaluate-p6.mjs` to reproduce all reference comparisons and the development-only myopic ablation. This overwrites the local raw report, not game saves, and repeating it does not create a fresh holdout. No new dependency/service was introduced.

## Remaining quality work

The learner still loses to a competent authored policy. Next, inspect state aliasing/credit assignment and design one clear decision where adaptation earns a practical advantage, using a newly reserved holdout. Do not weaken the fixed baseline, nerf basic exploration, inflate survey reward to manufacture a pass, or add a compulsory training grind. The lagoon is a bounded sidegrade, not a complete habitat campaign. Owner playtesting should check whether this investment changes a satisfying decision, whether manual/fixed play remains sufficient, and whether the compact panel needs further compression before adding more habitats.

Final application verification: 117 unit tests, ESLint, strict types/build and all 17 Chromium journeys passed. The final pause/reload/report journey took 3.5s; the separate manual-control/hidden-pause/v1-retention/discard journey took 3.9s. A first project browser fixture failed because unassigned growth spent its exact five-biomass budget; assigning its fifth individual correctly resolved the fixture without changing payment accounting. Desktop/phone screenshots were inspected, with 320px/390px overflow checks. Full npm check is still blocked by the two pre-existing unformatted mockup HTML artifacts. Repository state and the next task are recorded in [STATUS](STATUS.md).
