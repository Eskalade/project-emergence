# Useful learned behavior — protocol v3, 15 December 2026

D35's learning repair now produces qualified policies in sustainable colonies, the real post-energy-infrastructure opening, and the lagoon. **The numeric adoption checks, strong fixed opponent, economy, score weights, reserve protection and 15-second dwell were not weakened.** Three other reference candidates remain rejected. Passing is scoped evidence from twelve paired scenarios, not universal superiority or a fun claim.

Read the pre-final [plan/reservation](LEARNING_FIX_PLAN.md), [development evidence](evidence/learning-v3-development.json), [alternate-seed development checks](evidence/learning-v3-robustness.json), and [final paired evidence and actual fitted models](evidence/learning-v3-holdout.json). Historical [v2 results](P6_RESULTS.md) and raw data remain intact.

## Why the old learner lost

The v2 observation collapsed very different supplies into one table entry: for example, 300 nutrients and 85 energy versus 300 nutrients and 200 energy have the same old key with the same tide/action/surveys. It could not express different reserve-sensitive responses there. Fragmenting entries by previous action and survey mask also made it relearn similar trade-offs across sparse entries. A thousand short, coarse-state Q-learning episodes did not beat a competent fixed rule reliably. This diagnosis identifies a representational limit, not a proof that tabular Q-learning cannot work here.

The repair changes representation and learning together. Their individual contributions are not fully isolated. A seven-parameter policy uses actual nutrient/energy surplus, current phase and whether the current survey is unfinished. It can share experience across supply levels instead of memorizing hundreds of bins. For each phase, it learns preferred extra nutrient and energy stocks before full-team exploration; it can split at half those preferences. A seventh learned parameter reduces preferences for an unfinished survey. All actions still require the same conservative spending budget. The live controller reads no environment seed, future phase schedule or remaining training horizon.

The policy structure is authored, as are the guard, actions and feedback. **The seven numeric preferences are learned from experienced expedition outcomes.** Initial full-team preferences are 50 nutrients / 50 energy in every phase, with an unfinished-survey reduction20. No incoming-gather/receding-explore solution is seeded from fixed control. Parameter sensitivity and identical-old-key/different-new-response regression checks cover this distinction.

## How the learning works

Version3 uses episodic policy search with cross-entropy updates: try25 nearby parameter sets, run each on the same four training worlds, retain the best five and update the sampling mean/spread. Repeat10 generations: exactly1,000 simulated episodes. Each candidate stays frozen for an entire three-cycle episode, so the feedback includes later benefits of preparing now. Ten updates fit the final model; its18,000–24,000 recorded decision experiences are **not**18,000 parameter updates.

Each generation includes its current mean. Starting standard deviation45, a floor12 to avoid premature collapse, and parameter bounds0–500 are development-selected engineering settings. Candidates first rank by completed available surveys, then by the **unchanged** episode score. This teaches toward the pre-existing no-survey-loss requirement without increasing the survey reward or changing evaluation scoring. Episode score remains team insight +12/new survey − goal-dependent interruption penalty −0.25/switch. Ranking is a training constraint, not a new currency or payout.

Common training worlds reduce luck in candidate comparisons: four unique starts per generation,40 across ten generations, each reused by25 candidate policies. They lie within IDs30000–30999. Development IDs40000–40011 and final IDs190000–190011 are disjoint from training and each other. Default training RNG123456789 was retained before evaluation, not selected using final results. All six reference setups and the settings were frozen before opening the new holdout. No behavior settings were tuned after final inspection.

Development-only ablation fits identical policies using just the first15 seconds' return/surveys. Full-episode versus immediate-only development score:

| Setup        | Whole episode | Immediate-only |
| ------------ | ------------: | -------------: |
| Scarce       |        157.02 |         124.81 |
| Sustainable  |        248.64 |         247.59 |
| Real opening |        251.45 |         251.45 |

Delayed feedback matters substantially in the scarce case; it does not add a meaningful advantage everywhere. Changing experienced fitness ordering changes fitted parameters; the starting policy is phase-neutral. These checks establish real feedback-driven behavior, not a timer or multiplier. Policy search is an RL formulation described in the primary references in [RESEARCH](RESEARCH.md); those sources do not validate our custom coefficients or finite results.

## Fresh final results

All figures are means of the same12 final worlds per controller. The world generator, three-cycle horizon, resource accounting and nine controllers are unchanged. Established control replays a compatible saved model through the real runtime; with no existing model, it equals survey-aware fixed. Additional adoption must beat both. The original fixed reserve rule, static actions, basic exploration and neutral untrained policy remain visible diagnostics.

| Setup         | Learned score | Strong fixed score |    Gain | Learned / fixed insight | Surveys, learned / fixed | Switches, learned / fixed | Qualified                          |
| ------------- | ------------: | -----------------: | ------: | ----------------------: | -----------------------: | ------------------------: | ---------------------------------- |
| Scarce        |        153.13 |             142.36 |   7.57% |          120.42 /112.11 |                  2.92 /3 |                  9.17 /23 | No: survey loss                    |
| Ample         |        229.98 |             220.90 |   4.11% |          195.73 /186.61 |                     3 /3 |                   7 /6.83 | No: gain below5%                   |
| Sustainable   |        246.59 |             220.11 |  12.03% |          212.15 /185.92 |                     3 /3 |                6.25 /7.25 | Yes                                |
| Real opening  |        251.29 |             223.70 |  12.34% |          216.04 /189.28 |                     3 /3 |                   3 /6.33 | Yes                                |
| Membrane only |         15.10 |              33.47 | −54.88% |             6.31 /12.15 |               0.75 /1.83 |                0.83 /2.17 | No: supply/progression/performance |
| Lagoon        |        157.23 |             104.51 |  50.45% |          157.44 /106.03 |                     0 /0 |                0.83 /6.08 | Yes                                |

All candidates had zero optional-expedition interruption seconds. That depends on authored budgeting as well as choices; do not credit the safety guarantee to learning. Each qualified candidate also meets ending-floor, paired-regression and established-policy checks. Full failure strings/individual outcomes are retained; the scarce candidate missed one survey in one world and is correctly rejected despite its higher mean score.

Fixtures: scarce25 nutrients/15 energy; ample300/200; sustainable100/70 with membrane+ribosome; membrane-only75/40; lagoon100/70 with membrane+ribosome and already-completed surveys. Those diagnostics have five population, four delegated, zero biomass and no other allocations/modifiers. The real opening instead starts from the actual initial colony, purchases a membrane, delegates four gatherers, advances35 active seconds, then purchases a ribosome. It retains normal biomass/population growth, earned stocks and history. No synthetic starting resource grant was needed to produce that setup.

The unchanged fixed rule gathers on incoming tide even in the lagoon, where conditions are flatter. This explains much of the large relative lagoon gain; it is not a claim of sophisticated new ecological reasoning. The neutral policy using the same new structure already scores155.14 there, versus learned157.23. Likewise, real-opening neutral247.56 versus learned251.29 means most of its fixed-relative gain comes from representation/controller structure. **Sustainable neutral232.85 versus learned246.59 gives a further5.90% gain attributable to training within that structure.** Do not attribute the entire fixed-relative12–50% improvement to fitted values.

Alternate training RNG42 and987 were checked only on development data, without replacing the default seed. Both sustainable models pass at about248.53/248.68 score versus220.35 fixed. Both scarce models improve score but lose surveys and fail. This supports a useful sustainable-colony behavior and exposes scarce-supply fragility; it does not establish training reliability for every build/team/goal.

## What it looks like to play

Build a membrane, gather through the first incoming pulse, and buy energy infrastructure. Manual/fixed controls remain immediately available. Start a short rehearsal for the colony you have built. The candidate may learn, for example, a larger buffer before exploring during incoming water and a smaller one when receding-water insight is valuable. Which buffers emerge depends on the colony and experience; they are visible under **What the candidate learned**. These are preferences above your protected reserves, not permissions to spend below them.

When all comparisons pass **and current conditions match**, Adopt evaluated policy becomes available. Adoption is explicit and frozen: no random online experiments or automatic economy/research control. Manual buttons take over immediately, and reversion remains available. Build/team/goal/floor/location/ruleset changes or unsupported population restore fixed control with a log entry. Supply drift after adoption is allowed; initial adoption/re-adoption requires the evaluated supply range. An experiment can remain unqualified, and the owner can progress through surveys/lagoon using manual/fixed play.

## Compatibility, safety and execution

Main save schema remains1. Version2 table models/evidence are still validated and preserved; old context fingerprints pause safely after the rules change rather than rejecting the colony. New rehearsals use `emergence/rehearsal/v3`; both v1/v2 artifacts are untouched. Mid-candidate/mid-generation checkpoints preserve sampled parameters, partial feedback, population and RNG so resumed learning is deterministic. Pause/discard/hidden-page behavior remains worker-based with no offline training. Abrupt-close checkpoint limits remain as documented in P6.

The existing evidence field `trainingUpdates` is retained for compatibility; v3 binds it to actual experienced decisions and separately requires exactly10 completed fitting generations,1,000 episodes and the full-episode objective. It does not invent21,000 fitting steps. Checksums bind parameters, objective and counters to evidence. Immediate-only ablation models cannot be adopted. All **performance/safety thresholds** are unchanged and covered individually at their boundaries. Failing/development/stale/corrupt reports cannot authorize deployment.

The measured sustainable model, rather than synthetic positive test data, is used for a full live/trial accounting equivalence check and browser adoption/reload/takeover flow. Synthetic tests remain labelled and test corrupt/boundary paths only. No runtime dependencies were added. Reference training took roughly1.5–2.9 seconds locally; full browser training remains responsive. Fitted jobs are around1.6–2.0KB in these fixtures. Timing depends on build and hardware.

Reproduce development with `node scripts/evaluate-learning.mjs`, alternate-seed diagnostics with `--robustness`, or frozen final evidence with `--holdout`. Final replay repeats known evidence and must not be used for tuning. The historical P6 runner now refuses to overwrite v2 evidence with newer engine results; the v2 learning/model source snapshots are retained in `docs/evidence/protocol-v2-source/`.

## Remaining limits

The current final suite is now known. Any further behavioral tuning requires a new reserved holdout. Scarce-supply survey consistency and the below5% ample-supply gain remain open; do not relax the gate to accept them. The policy family is deliberately small and partly observable, so it can miss better strategies. Qualified models can trade construction stockpiles for insight: the gate protects the chosen resource floors, not every future purchase budget. The reference goal is steady; other goals/teams are not established by these results. Twelve paired worlds and a few training seeds are limited evidence. Owner fun/pacing playtest is still needed; more reward and passing tests cannot establish enjoyment. See [STATUS](STATUS.md) for literal checks and handoff.

## Verification and handoff

Final source:119/119 unit tests, ESLint, strict types/build, and18/18 Chromium journeys passed. The browser uses the actually qualified sustainable model to verify explicit adoption, persistence across reload, automatic fallback after reserve settings change, and immediate manual takeover. Worker pause/resume/discard/hidden behavior, isolation, old rehearsal retention, save safety and habitat progression remain covered. First adoption-browser run found a learned-habits table overflow at narrow widths; scoped header wrapping fixed it, then the full suite passed. The final phone screenshot was inspected and320px/390px overflow assertions pass.

Scoped Prettier,78 local documentation targets and git diff checks pass. The earlier full-check blocker was resolved in the D36 complete checkpoint by formatting the now-included mockup HTML files; the fresh full npm check passes. No remote CI/merge/deployment success is claimed. Current branch/state, remaining failures and next task are in STATUS.
