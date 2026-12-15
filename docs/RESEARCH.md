# Research and provenance

Sources below informed planning. Reading a source or a relevant section does not mean its entire contents were audited or all conclusions adopted.

## Science-to-game record

Before implementing a major mechanic, record: mechanism; sources; evidence/confidence; simplification; fictional extension; player-facing explanation; gameplay effect; balance assumptions. Write original descriptions. Check licences before reusing code, text, figures or assets.

Do not treat evolution as an inevitable ladder to intelligence. The game follows a designed fictional lineage. Microbial regulation and evolutionary adaptation are not automatically modern reinforcement learning.

## Initial references

| Source                                                                                                  | Use                                               | Limit                                                  |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------ |
| [Evolve](https://github.com/pmotschmann/Evolve)                                                         | Genre reference and civilisation scope            | No source code copied; README/repository inspected     |
| [Sutton and Barto draft](https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf) | Policy, reward and learning definitions           | Relevant introductory sections; draft edition          |
| [Playing to Wait](https://doi.org/10.1145/3173574.3174195)                                              | Idle-game taxonomy, planning and interface design | Descriptive research, not proof our game is fun        |
| [The Math of Idle Games](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i)            | Production/cost growth and balancing              | Industry design guidance                               |
| [Energy and Metabolism](https://openstax.org/books/biology-2e/pages/6-1-energy-and-metabolism)          | Introductory energy economy                       | Simplification requires review; no text/assets copied  |
| [Microbial adaptation paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9974493/)                         | Exploration/specialisation inspiration            | Model findings are not universal biological rules      |
| [Chemotaxis overview](https://en.wikipedia.org/wiki/Chemotaxis)                                         | Orientation and source discovery                  | Verify implemented mechanisms against stronger sources |

## Research queue

Early: sensing, metabolism, reserves, cooperation, phenotypic variation and specialisation.
Later: ecology, nervous systems, institutions, energy conversion, manufacturing, computation, propulsion and planetary environments.

Balance values, content counts and timing in DESIGN are proposed gameplay choices. They are not scientific measurements.

## Living Policies planning references — 14 December 2026

- [Watkins and Dayan, Q-learning (1992)](https://www.gatsby.ucl.ac.uk/~dayan/papers/cjch.pdf): sections 1–2 inspected for the action-value update, sequential reward and finite discrete formulation. Supports the proposed algorithm description, not the custom game reward, finite-sample performance, fun or a convergence guarantee for coarse observations and changing conditions. No source code copied. Detailed proposal: [IMPLEMENTATION_PLAN](IMPLEMENTATION_PLAN.md).
- Evolve source inspected for UI patterns: [layout and messages](https://github.com/pmotschmann/Evolve/blob/master/src/index.js), [responsive columns and key mappings](https://github.com/pmotschmann/Evolve/blob/master/src/vars.js), [action details](https://github.com/pmotschmann/Evolve/blob/master/src/actions.js), [resource breakdowns](https://github.com/pmotschmann/Evolve/blob/master/src/resources.js), [popover positioning](https://github.com/pmotschmann/Evolve/blob/master/src/functions.js). These are moving source references, not pinned imports; no implementation/assets copied. Default Shift mapping observed as a purchase multiplier, not evidence for our proposed expanded-details interaction.

### Required before habitat implementation

The Tidal Shallows environment, expedition nutrient/energy costs, behavioural memory and sensing are proposed game abstractions. Complete a scoped biological science note before authored habitat content ships: real mechanisms, authoritative sources, simplifications, fictional extensions and plain-language descriptions. Do not imply microbes consciously optimise a reward score, or that a Q-learning algorithm is a faithful biological model.

Review existing “Energy Ribosome” wording against real function before any display-name correction. The mockup's “Energy converter” is only a proposal; retain stable content IDs and save compatibility. No new biological claims were validated by this planning task.

## Tidal Shallows P4 science note — 14 December 2026

Mechanism: tides replenish intertidal pools with seawater and nutrients while changing exposure and local conditions. Source: [NOAA, What is a tide pool?](https://oceanservice.noaa.gov/facts/tide-pool.html), especially descriptions of high/low tide conditions and nutrient delivery; inspected directly during P4. Confidence: high for this broad mechanism, not for the game's rates. [NOAA on estuary changes](https://oceanservice.noaa.gov/facts/estuarychange.html) also describes nutrient flushing and variable conditions; search excerpt inspected only.

Simplification: the game compresses the tide to three repeatable phases. The default seed yields 35 seconds incoming, 30 seconds calm and 40 seconds receding. A habitat team gathers or explores; resource costs and insight represent gameplay abstractions. These are not measured microbial yields, a claim that real tides follow this short cycle, or evidence that receding water universally increases scientific discovery.

Fictional extension: a player-directed colony reserves shared nutrient/energy stocks and follows a centrally authored foraging rule. Real microbial sensing does not imply conscious planning, modern RL or a central expedition budget. No such biological claim is made by this fixed baseline. A Nature Microbiology chemotaxis paper was discovered in search but direct access failed; it is not used as evidence for implemented details.

Player explanation: incoming water supplies a gathering opportunity; calm water is stable; exposed pockets at receding tide offer a game-specific discovery opportunity at higher operating cost. Fixed rules are automation. All coefficients, team limits, buffer thresholds and tide durations are provisional balance targets. No third-party code, text or assets were copied.

## P5 learning evidence — 14 December 2026

Re-read [Watkins and Dayan, Q-learning](https://www.gatsby.ucl.ac.uk/~dayan/papers/cjch.pdf), sections 1–2, for experienced state/action/reward updates and discounted next-state value. This supports the implementation's identity as sequential RL. Its convergence theorem does not establish convergence in this finite, aggregated-state game, and does not validate our objective or game enjoyment. No source code was copied.

The project-specific [experiment report](LEARNING_EXPERIMENT.md) records observation resolution, truncation/terminal semantics, RNG separation, reward attribution, fixed/static/legacy baselines, gamma-zero ablation, untouched holdout selection and subsequent limitations. These are measured simulations of this version, not biological evidence or a claim that more reward means more fun. The report includes a playtest checklist and rejects the candidate for live adoption despite its insight gain.

## P6 mechanism and learning limits — 15 December 2026

The existing NOAA tide-pool mechanism above remains the broad ecological inspiration. Survey labels, charting a lagoon, its lower expedition costs, compressed phase timing and every yield/cost are game abstractions/fiction, not new scientific measurements. A centralized team and tabular Q-learning are computational gameplay models, not a claim that microbes chart maps or consciously maximize an internal score. No new biological inference is needed for this sidegrade; the inherited “Energy Ribosome” terminology still needs a separately scoped science wording review with stable IDs preserved.

[P6_RESULTS](P6_RESULTS.md) separates learned values from authored reserve budgeting/fallback/dwell, and reports full versus gamma-zero development outcomes. Two fixtures show modest delayed-credit benefit over their myopic ablation; none beats the strong authored baseline enough for deployment. Raw matched metrics and failure reasons are retained. This supports an actual RL implementation, not a claim of useful superiority, convergence or fun. A fresh holdout must be reserved before further behavior tuning. No third-party code/assets or new dependency was copied.

## Episodic policy search follow-up — 15 December 2026

Read Deisenroth, Neumann and Peters' [Policy Search Review](https://www.ias.tu-darmstadt.de/uploads/Site/EditPublication/PolicySearchReview.pdf), introduction and model-free exploration/evaluation sections, and Szita/Lorincz's [modular Pac-Man policy-search paper](https://arxiv.org/abs/cs/0610170). These describe parameter-space exploration with episode returns as reinforcement learning and the use of cross-entropy optimization for compact policies. They support the algorithm category, not our game's finite performance, coefficients or fun. Our interpretation: seven learned reserve/survey parameters allow stock-sensitive generalization while whole-episode feedback credits preparation. Policy structure, spending budget and search procedure are authored; the parameter values are learned. No code/assets copied. Development/final evidence and limitations are recorded separately; no convergence or universal superiority claim.

## P7 observational limits — 15 December 2026

[P7_PLAYTEST](P7_PLAYTEST.md) records actual isolated UI routes with accelerated active waiting and separately measured worker latency. This is an agent usability/accounting check, not a human-subject study or proof of enjoyment. Different routes use different investment timings, so their frontier times are not causal evidence for one controller. No new biological mechanisms, output coefficients, scoring/adoption thresholds or training behavior were introduced. Prior references remain background; owner playtest feedback is still needed for the fun/expansion gate.

## D42 origins and settlement science-to-game record

Sources reviewed on15 December2026: [Smithsonian human evolution](https://humanorigins.si.edu/education/introduction-human-evolution), [Smithsonian Tools & Food](https://humanorigins.si.edu/human-characteristics/tools-food), [OpenStax regional agriculture](https://openstax.org/books/world-history-volume-1/pages/8-1-populating-and-settling-the-americas). These support separating long biological evolution from much later agriculture, the importance of tools/food processing and diverse regional development. No source establishes the plan's economic coefficients or unlock order.

[SETTLEMENT_PLAN](SETTLEMENT_PLAN.md) explicitly treats the lineage jump as fiction/time compression, the first three structures as abstractions and the settlement tree as one designed route. Hearth does not mean humans first invent fire after housing; Stoneworking means organised local production, not humanity's first stone tool. Knowledge points, arrivals, output/cost/storage numbers and work slots are untested game simplifications. Brief optional Help carries the science; no upstream prose/assets are copied. Human policy learning is deferred until a meaningful temporal problem and new evaluation protocol exist.
