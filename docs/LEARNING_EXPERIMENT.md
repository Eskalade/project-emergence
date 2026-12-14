# P5 learning experiment — protocol, results and gameplay gate

Historical protocol v1 report. Current P6 mechanics, reserved v2 suite and adoption failures are in [P6_RESULTS](P6_RESULTS.md). The results below remain evidence for their original version.

Updated: 14 December 2026. Protocol/learner version 1. Implementation remains local on `feat/learning-experiment`; see [STATUS](STATUS.md) for exact checks and repository state.

## Outcome first

The candidate really learns from experienced transitions and shows a useful temporal effect: including future reward outperforms an otherwise identical immediate-reward learner. On the final 12 held-out scenarios it earns 5.56% more team insight than the authored fixed baseline, winning on insight in 11/12 paired scenarios. It also interrupts more and switches more than twice as often. **The candidate fails the preset comparison gate and is not offered for live adoption.** This is an experimental result, not a claim that the game is now fun or that RL beats all strategies.

The independent legacy free-exploration comparison earns more insight than this paid candidate. The owner has decided to keep basic exploration and give habitat expeditions unique discoveries/progression (D33). That direction resolves the intended roles, but the unique reward/progression mechanics are not implemented by P5. Do not buff a training multiplier or weaken the fixed baseline to conceal this gap.

## What is implemented

- Pure TypeScript tabular Q-learning; no neural network, external AI service, new dependency, scripted learned response or experience-based stat bonus.
- Versioned seeded training jobs, immutable colony snapshots, bounded values/visit tables, explicit observation/action/reward definitions, deterministic save/resume and frozen paired evaluation.
- An optional collapsed Learning experiment panel within Tidal Shallows. Assign a team, start rehearsals, pause/resume, and inspect comparisons. Live manual/fixed operation continues separately. No adoption is performed, even when a particular snapshot clears the numerical gate; P6 remains separate.
- Rehearsals are local accelerated simulations, not elapsed-time rewards. No resources, milestones, history, policy changes or seeds flow from trial state into the live colony. Hidden/closed time does not train or advance the game.
- Episode batching yields to the browser between rehearsals; no artificial waiting timer or resource cost. Evaluation yields between paired scenarios. Pause and reload are supported. Main save and rehearsal data use separate storage keys.

## Frozen protocol

The reference fixture matches P4 diagnostics: five population, four delegated, no structures/biomass, 25 nutrients/15 energy, floors 20/10, steady goal. This isolates the delegated task; it is not a natural opening purchase journey. The UI instead snapshots the actual current colony, including structures, allocations and active passive modifiers. Results can therefore differ.

Training scenario IDs are 0–999; development validation IDs 1000–1011; final holdout IDs 2000–2011. Scenario generator v1 seeds repeatable 30/35/40-second tide phases, chooses a visible initial phase offset at a five-second boundary, and varies nutrient/energy stocks around the frozen snapshot. Every controller in each pair receives an independent clone of the identical starting scenario. The learner sees current phase/countdown and stock cues, never the generator seed, scenario ID or future phase schedule. Training exploration has its own serialized RNG and cannot change the environment schedule.

Each episode covers three tide cycles using the application's quarter-second economy kernel. Each decision persists five simulated seconds. Training episodes are truncations of a continuing foraging task: the last transition bootstraps from its observed next state, rather than falsely treating the colony as dead at an arbitrary rehearsal cutoff. The generic update also handles genuine terminal transitions, with a zero future-value term, verified in a small delayed-credit fixture.

### Observations and actions

Observation key: current phase; current visible countdown rounded to five-second intervals; nutrient surplus bin above the floor (thresholds 10, 25, 50, 100); energy surplus in 2.5-unit bins capped at 40. At most 2,040 observation rows, three action values each. Tables are sparse. The energy/countdown resolution was increased after coarse bins confused situations with meaningfully different future supply.

Actions: Gather, Split, Explore, operating only the delegated team. One-person teams deduplicate Split (equivalent to Gather). The economy enforces payment and protected optional-spending floors at every substep. Partial supply scales both insight and operating cost. Learner preference cannot override those constraints.

### Learning rule and objective

`Q(s,a) = Q(s,a) + 0.1 * (r + 0.95 * max Q(s_next, legal_action) - Q(s,a))`

For genuine terminal transitions, the future-value term is zero. The learner makes 1,000 rehearsals, with seeded epsilon-greedy exploration decaying from 0.30 to 0.08. Greedy inspection/evaluation uses no experimental random action. An observation without an action sampled at least twice uses a labelled fixed-policy fallback. This fallback also defines the untrained comparison; gains must beat that competent starting point, not a deliberately incompetent cold agent.

Reward is **team-attributable insight earned minus interrupted exploration time × penalty** (steady 0.4, discovery 0.1, reserves 0.8). No reward for unrelated structure output, gaining experience, stockpiling forever or transferring simulated resources to the real colony. No potential shaping or switching bonus was needed for the first evidence of learning. Raw ending stocks and switches are reported so the score cannot hide their costs. The reserves goal currently emphasizes interruption avoidance, not a guarantee of accumulating a large extra stock buffer; further goal design is needed before live adoption.

The future-value term can make gathering useful even when that decision earns no immediate insight, because supplies support later exploration. The gamma-zero ablation uses identical scenarios, RNG, training budget and reward with no delayed credit. Its lower outcome is measured evidence of temporal learning in this environment, in addition to the update-unit test.

Reference: [Watkins and Dayan, Q-learning, sections 1–2](https://www.gatsby.ucl.ac.uk/~dayan/papers/cjch.pdf). This source supports the update and definition of sequential learning. It does not validate our reward, finite training budget, coarse state representation, game balance or enjoyment. No convergence guarantee is claimed.

### Comparison controllers

1. Frozen trained candidate.
2. Untrained candidate using the explicit fixed fallback.
3. The original fixed reserve-aware policy, unchanged.
4. Always Gather.
5. Always Split.
6. Always Explore.
7. Legacy basic exploration, using the same individuals moved out of the delegated team into the existing free Exploration allocation. Population accounting and other activity are preserved. Its attributable insight uses the same base/allocation bonuses as the economy; expedition costs are zero by design. This is an additional whole-economy diagnostic, not a training action or a disguised cost reduction for the learned controller.

No evaluation updates learned values, RNG, visit counts or live state. Outcomes include insight, supply interruptions, paid operating costs, ending supplies, minima sampled every logical substep, switches, fallback decisions and per-phase action counts. Results show the sample size and per-pair differences; no invented confidence percentage is used.

### Gate selected before final holdout inspection

Candidate requires at least 3% more mean insight than fixed, no more than two additional mean interruption seconds, and more than 5% internal score improvement over the untrained fixed fallback. A better insight count alone is insufficient. These are provisional promotion criteria, not proof of safety or fun. Live adoption is absent in P5 regardless of the verdict.

## Reference results

Three cycles per scenario; 12 holdout scenarios, average duration 306.25 simulated seconds. Values rounded only for presentation.

| Controller                        | Team/route insight | Interrupted seconds | Nutrients spent | Energy spent | Switches |
| --------------------------------- | -----------------: | ------------------: | --------------: | -----------: | -------: |
| Learned candidate                 |             114.40 |                2.80 |          204.84 |        81.94 |    42.67 |
| Fixed policy / untrained fallback |             108.37 |                0.00 |          187.00 |        74.80 |    19.25 |
| Always Gather                     |               0.00 |                0.00 |            0.00 |         0.00 |     0.00 |
| Always Split                      |             105.02 |               14.84 |          201.58 |        80.63 |     0.00 |
| Always Explore                    |               4.04 |              300.43 |            7.50 |         3.00 |     0.00 |
| Legacy basic exploration          |             122.50 |                0.00 |            0.00 |         0.00 |     0.00 |

Learned minus fixed insight per pair: +6.142, +1.668, −1.748, +9.333, +6.560, +7.126, +3.900, +11.200, +2.543, +13.878, +1.520, +10.224. One scenario loses. Mean candidate internal score 113.28 vs fixed 108.37: +4.53%, below the 5% gate. Mean candidate ending stocks: 310.80 nutrients / 19.76 energy vs fixed 434.48 / 34.25. Spending these buffers can constrain the next purchase, so do not describe the candidate as a free improvement.

Development validation: full learner score 113.69 versus gamma-zero learner 98.00 (+16.0%); full learner insight 114.92 vs gamma-zero 104.41. Full learner gathers roughly 29.8 of 61.25 decisions per rehearsal; gamma-zero gathers roughly 6.4 and mostly splits. This is consistent with learning to prepare for later exploration. These are observed patterns, not a claim that an organism consciously plans or that every gather action has a proven causal explanation.

The reference final holdout was inspected after selecting observation resolution and training settings. Later changes only improved reporting, sampled minima more precisely, and added the legacy diagnostic; learning dynamics and the fixed baseline were not retuned against holdout outcomes. Future algorithm changes need a newly reserved holdout before selection; the current one is now known and cannot be represented as fresh evidence again.

## Failed approaches retained as evidence

- 40 episodes with coarse energy/countdown bins: development score 107.75 vs fixed 111.15. Behaviour changed without a useful gain.
- 200 episodes with the same coarse representation: score 82.38; more data alone did not fix aliasing.
- 200 episodes with somewhat finer bins and shorter discount horizon: score 96.36.
- 1,000 episodes with still-coarse energy/countdown bins: score 106.23.
- Current visible countdown and finer energy representation: development score 113.69. This is why the original 20–40 episode budget was expanded, not hidden behind a fake learning timer. On the development machine, the full browser rehearsal/pause/reload/comparison test completed in about 6–7 seconds in the tested browser; use current test results for updated timing rather than treating this as a portable performance guarantee.

No neural network, broad framework, reward multiplier or baseline weakening was introduced to force a win.

## Save and execution boundaries

`emergence/rehearsal/v1` stores the versioned snapshot, context fingerprint, sparse Q values, visit counts, episode/update counters and independent exploration RNG. Save every ten episodes and on explicit pause/visibility/pagehide where available. Rehearsals are atomic episode units; a crash between checkpoints can lose up to nine rehearsals but cannot change the main save. Completed comparisons can be recomputed deterministically from a frozen job after reload; this is repeated evidence from the same suite, not a new independent sample.

Validation rejects bad versions, oversized serialized jobs/tables, invalid observation keys, nonfinite values, malformed counts and invalid colony snapshots. Context changes in structures, allocations, passive policies/upgrades, team, floors, goal or whole-population band flag stale evidence. Exact starting stocks and population are frozen in the snapshot; natural stock drift is not falsely presented as a new evaluation. No deployment button means a stale candidate cannot silently affect the live colony.

## Fun and player-authority assessment

What is promising: better future-aware timing is observable; preparing can beat immediate discovery; infrastructure, reserves and goal choices still matter. The player can run a quick rehearsal while continuing construction, inspect losing outcomes, and retain trusted fixed behaviour. No click grind, paid training currency, reset or mandatory retraining was added.

What fails the current quality bar: too much action switching for a small gain, lower construction buffers, occasional interruptions, and no distinct expedition progression reward yet. The fixed policy is often a better practical choice. Do not market this as a finished Living Policies feature or automatically hand control to the model.

Owner playtest checklist:

- Can you explain the difference between a learned response and a reserve safeguard?
- Does the result change a purchase, reserve or exploration decision?
- Does comparing candidates feel like a useful experiment rather than a required administrative chore?
- Would you prefer the candidate's extra discovery enough to accept its smaller buffers and interruptions?
- Can you ignore the lab, keep manual/fixed control and still make satisfying progress?

Next scope: define one habitat-only discovery/project payoff while retaining basic insight exploration (D33); reduce learned switching through a versioned dwell/switching-cost design and retest on a new holdout; only then implement P6 adoption/reversion. Preserve the economy and do not erase legacy achievements. The owner's enjoyment remains unmeasured until they play; passing tests cannot establish it.

## Observed opening play sequence and UI check

A browser play-through built a membrane, delegated four gatherers through the 35s incoming pulse, bought the energy-conversion structure, then explored through 30s calm water. Stocks after the pulse were roughly 323 nutrients / 36.6 energy. After the conversion purchase and exploration: about 251 nutrients / 64.1 energy / 19.2 insight. Energy rate changed from negative to positive after construction. These are observed diagnostic values with normal population growth, not playtested balance promises. They confirm that a useful infrastructure decision remains outside the policy's authority.

A separate actual opening snapshot (one membrane, four delegated, approximately 50/50 starting supplies and biomass-enabled growth) produced a candidate with 16.38 vs 14.83 insight, passing the relative fixed comparison; basic exploration still produced 122.50. Both fixed/candidate ended near zero energy because a membrane's operating demand exceeds this team's gathering income. The lab now explicitly warns when a candidate ends below reserve due to base-colony demand. A model cannot solve missing infrastructure by learning alone. Relative comparison success is therefore neither global economic viability nor readiness for live adoption. The report was cross-checked against the serialized frozen job and the engine; the UI's seven-controller totals agree.

Desktop and phone report layouts were inspected; the result table scrolls inside its own container on narrow screens. The actual 1,000-rehearsal plus 12-pair report completed in roughly 5.9 seconds on this development machine, without a fake waiting period. This is one local measurement, not a portable runtime guarantee. No browser page errors were observed.

Final verification note: 108 unit tests and all 15 Chromium journeys passed on the completed build, including checkpoint/reload and live-resource isolation. The full browser lab journey varied from ~6.5s in earlier runs to 58.3s on the final run; that journey includes training, pause/reload and evaluation, not just learner computation. The separate manually measured report took ~5.9s. Runtime variability remains a performance follow-up before P6; do not promise an instant or fixed-duration training experience. There is no artificial delay in the implementation.
