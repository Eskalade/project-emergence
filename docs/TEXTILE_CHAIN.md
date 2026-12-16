# D52: fibres, yarn and cloth

## Task brief

Task: continue human-era depth with a sourced, playable textile chain and document what remains.
Backlog ref: D50/D51 material roadmap, next work after kiln construction.
Approved by: owner's current “continue” request and ongoing D50/D51 content direction. The concrete slice and all numbers below are implementation-selected, provisional balance.
Acceptance: fed Foragers can collect capped Fibre after its discovery; explicit atomic material payments start saved spinning/weaving jobs; dedicated manually assigned workers progress only while active/fed; output is credited once, ready output is retained if storage fills; real yarn/cloth production reveals techniques; cloth funds useful repeatable buildings with accurate nearby costs; old saves and unknown workers/holdings remain preserved; pure/browser playthroughs and handoff are complete.
Out of scope: human learning, ecology/seasons, trade/metals/later eras, offline production, prestige, dependencies or deployment.
Touch points: typed settlement content, optional validated campaign workers/resources/job, pure economy/processes, compact workforce/production/dashboard, tests/evidence and context.
Branch: codex/textile-chain from main a24a239.

## Selected play contract

- Fibre Processing (16 Knowledge; Twisted Cordage + Basketry; village) lets fed Foragers also gather0.10 Fibre/s each. Food yields do not change. Farms remain the more efficient food choice; Foragers supply the additional material.
- Hand Spinning (24; Fibre Processing) unlocks repeatable Spinning Huts and Spinner assignments. Pay8 Fibre for4 Yarn and30 worker-seconds per batch.
- Loom Weaving (28; Hand Spinning +4 actually spun Yarn) unlocks repeatable Looms and Weaver assignments. Pay4 Yarn for4 Cloth and40 worker-seconds per batch.
- Spindle Whorls (32; Hand Spinning + Clay Preparation +4 spun Yarn) cuts future spinning work30→20 worker-seconds.
- Loom Weights (36; Loom Weaving + Pottery Vessels +4 woven Cloth) cuts future weaving work40→30 worker-seconds.
- Tailoring (32; Loom Weaving +4 woven Cloth) unlocks Field Shelters:4 Wood/6 Cloth, +4 housing each.
- Pack Making (32; Loom Weaving +4 woven Cloth) unlocks Pack Workshops:12 Wood/8 Cloth, +5% Wood/Stone output per copy, additive within this building family and multiplicative with existing techniques.

Spinning Huts cost16 Wood/4 Stone and add one Spinner slot; Looms cost18 Wood/4 Stone and add one Weaver slot. Every economic structure repeats with ordinary1.15 price growth and Shared Measures. Nobody is assigned automatically. Fibre, Yarn and Cloth each start with40 capacity and share existing material-storage multipliers.

One explicit textile job at a time, with1/5/25 batches. Costs/output/work are captured at start; later technique upgrades do not rewrite paid jobs. Kilns and textiles can work concurrently because their assigned crews are distinct. Idle textile assignments do not manufacture without a paid job. Full output later waits safely in the saved job. Optional schema2 fields retain raw old saves; no backfilled stocks, worker redistribution, wall-time payouts or learner changes.

## Historical basis and limits

[UCL/Petrie Museum: textile tools](https://www.ucl.ac.uk/museums-static/digitalegypt/textil/tools.html) describes Egyptian fibre preparation, spliced/twisted yarn and varied production techniques; this warns against claiming a single universal spinning sequence. [Cotswold Archaeology: spindle whorl](https://cotswoldarchaeology.co.uk/museum/spindle-whorl-7/) explains inertia and even yarn twist, with the limits of organic preservation. [ARTEX: textile tools](https://artextiles.org/en/node/189) and [production techniques](https://www.artextiles.org/en/content/production-techniques) distinguish spindle work, looms, weave structures and cultural variation. UCL, Cotswold Archaeology and the ARTEX textile-tools sections were read; the additional production-techniques page is linked as further reading. Coefficients, instant research, local wild-fibre availability, food upkeep and building bonuses are game abstractions, not measured historical yields.

## Remaining campaign work

Current playable depth remains an early human settlement. Following this slice: owner playtests and longer-session balance; preservation and additional material uses; transport/trade/metallurgy and later eras; more varied events; a delayed ecological manual/fixed-policy problem, then genuine human learning with fresh holdouts and unchanged adoption standards. The existing learning journal is provenance, not a human learner. Full cell-to-space direction remains, with most depth in humanity. Pages deployment needs separate authorisation.

## Save and accounting details

Schema2 keeps new Fibre/Yarn/Cloth resources/counters and Spinner/Weaver counts optional. Missing counts read as zero; only a real assignment or production writes them. Required legacy jobs remain required; unknown assignments still consume population and can be released. Saved specialist counts above capacity remain intact; only staffed places work. All known material values and optional produced counters must be finite/nonnegative; worker counts are whole and conserved.

Version1 textileWork captures kind,1/5/25 batches, output, workLeft and inputPaid. Spinning consumes8 Fibre per4 Yarn; weaving consumes4 Yarn per4 Cloth. Canonical validation checks the fixed ratios and bounded remaining work. Starting pays once and forbids a second concurrent textile job. Kiln work remains independent because it uses Study labour, while textiles use dedicated roles. A ready job holds output until space is available and credits once on an active step. New tool research affects future requirements only. No wall clock advances any process.

Fibre production is throttled by actual food fulfillment and capped; its earned counter records real deposited material. Yarn and Cloth counters record actual paid output, not gifts/imported stock. Loom Weaving and Spindle Whorls require4 spun Yarn; Loom Weights, Tailoring and Pack Making require4 woven Cloth. Existing already-known imported technologies keep their benefits. Construction checks/pays every material atomically without fabricating absent zero-cost optional stocks.

## Research interpretation

The UCL/Petrie page describes a particular Egyptian splicing/twisting tradition, not evidence that every society used our progression. The Cotswold example supports whorl inertia and highlights preservation limits; it is a Romano-British object, not an earliest-invention date. ARTEX explains the different operations and warp-weighted looms. Historical loom weights could be clay or stone; our Pottery prerequisite is gameplay sequencing. Resource ratios, work times, housing and hauling coefficients are deliberate simplifications, not measurements.

## Evidence and limits

The pure suite includes10 new cases for workforce/legacy preservation, capped Fibre and unchanged Food, atomic recipes, genuine experience reveals, paused/parallel jobs, saved frame equivalence, retained output, captured upgrades, Cloth construction and malformed imports. Browser evidence includes an actual full chain plus a legacy fixture with excess specialists/future workers/over-cap Fibre. Final full check passes195 units, formatting/lint/types/build; full Chromium56/56 passes in34.1s on isolated4185. These are disposable scripted routes, not a claim of owner enjoyment or fresh-start pacing. The mature-village fixture begins with100 Knowledge and four Foragers; it researches all seven new techniques by120 active seconds, spins/weaves12 Yarn/12 Cloth, builds both material-use structures, and starts a20-Yarn job at160 seconds. Ten active seconds deliberately pause work;120 hidden seconds add no simulation progress. Desktop and320/390px presentation were inspected. Raw actions/final state and captures are in output/textile-chain. Earlier artifacts remain preserved. Exact-head remote CI/merge is recorded by the PR; no deployment is authorised.
