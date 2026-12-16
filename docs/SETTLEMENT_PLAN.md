# Short origins, then civilisation

D52 extends the human settlement with [Fibre/Yarn/Cloth](TEXTILE_CHAIN.md). This adds optional later workforce/material depth while preserving the short biological route and original village milestones. Current remaining campaign/policy work is listed in STATUS.

D51 continues beyond the original village with [kilns and brick construction](KILN_CONSTRUCTION.md). Existing S1–S6 gates remain; new specific techniques and player-paid production add human depth without a longer biological prologue. D51 also replaces distant inspectors with nearby previews.

D50 supersedes earlier three-copy/storage limits and the claim that the playable village is the end of current content. [Remembering village](REMEMBERING_VILLAGE.md) is the next authorised content slice: scalable economic buildings, connected specific technologies and preserved discovery provenance. Original S1–S6 coefficients below are historical unless still used by the current kernel.

Design and implementation plan · 15 December 2026 · D40–D42

**Implementation status:** D43 authorises S1, D44 S2, D45 S3 and D46 S4; [S1 implementation](S1_CAMPAIGN.md) has passed local verification. S1–S3 are merged. [S4 practical discoveries](S4_DISCOVERIES.md) passes local verification; [S5 guide](S5_TUTORIAL.md) is implemented under D47; [S6 technical refinement](S6_PLAYTEST.md) proceeds under D48, with owner playtest/release pending; exact later costs/pacing are untested. The original D42 planning boundary is superseded for the authorised S1–S4 packages.

**Original planning brief.** D41 confirms that the majority of play belongs in human civilisation. D42 requests this detailed plan and context updates, explicitly without coding. The concrete gates, buildings, numbers and implementation packages below are proposals, not shipped mechanics or tested balance. This plan takes precedence over the old mandatory opening/tutorial proposals where they conflict; historical P1–P7 and learning evidence remain valid for their original rulesets.

D49 follow-up: [Living settlement](LIVING_SETTLEMENT.md) adds storage clarity, bounded repeatable Hearths and events. [Research](DESIGN_RESEARCH.md) proposes experiential differentiation and specifies future historical technology research. Earlier numeric rules below are the original S1–S6 prototype, superseded only where D49 is explicit.

## 1. Task and intended experience

Task: define a short biological prologue, a first human settlement, practical discoveries, contextual onboarding and a safe implementation path. Acceptance: another agent can identify what to build/defer, how the economy remains playable, how progression/tutorial/save transitions work and what requires playtesting. Touch points now: documentation only. Future implementation needs separate authorisation.

The player should quickly move from buying a few biological structures to saying: “I can house more people, but feeding them will use workers I wanted cutting wood. Should I develop farming or improve construction first?” Each discovery should introduce an activity, building or useful capability. Resource management, construction, research and adoption remain explicit player decisions.

Targets to test, not promises: origins roughly3–6 active minutes, first meaningful settlement purchase within30 seconds of arrival, food/research choices within the first5 human minutes, farms within10–15 human minutes and a self-supporting village within20–35 human minutes. The first substantial human milestone should remain under an hour from a fresh start. Do not stretch a short route with timers to meet these estimates. No offline/hidden progress.

## 2. Campaign shape and what gets smaller

| Stage                  | Player experience                                                         | Depth in this package                                |
| ---------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------- |
| First life             | Buy a nutrient producer, an energy converter and a growth structure       | Three structures and a short contextual guide        |
| Complex life to people | Acknowledge a compressed lineage milestone                                | A brief transition, not another economy or tech tree |
| Human camp             | Gather, build shelter, organise work and generate knowledge               | Main playable opening                                |
| Village                | Cultivate food, gather stone, make tools and organise a growing community | First complete settlement loop                       |
| Later civilisation     | Writing, trade, advanced materials, institutions and industry             | A few visible future opportunities; unimplemented    |
| Space                  | Eventual expansion beyond the planet                                      | Full-scope direction retained                        |

### Keep, defer and preserve

- Keep fresh-route Membrane, Energy Ribosome and Colony Cluster as the biological teaching set. The proposed visible names may shorten to Membrane, Ribosome and Colony; stable IDs do not change. This does not endorse the existing ribosome-as-energy-generator description as literal biology.
- Defer the other six biological structures, biological policy/upgrade shopping, required Tidal Shallows entry, all three-survey gates and lagoon funding from the new mandatory route. They must not remain prerequisites for humanity.
- Defer the rehearsal lab and learned-policy adoption tutorial from the required opening. Preserve their engine, measurements and existing saved models. Reuse later only after defining and measuring a human-era problem.
- Keep basic saves, export/import, optional reset, event history, readable rates and keyboard/touch inspection. Do not discard reliability work while cutting content.
- Existing players retain their old colony, surveys, lagoon, policies and rehearsal data. “Removed from the fresh route” is not “deleted from saves”. Compatibility is in section9.

## 3. The biological prologue

New starts retain the current engine's initial stocks and default allocations until a measured balance pass changes them. The extra six biological structures and optional subsystem panels are absent from the default new-route view. New-route purchase/unlock guards must match these chapter gates; do not rely on hiding a button as the only rule. Legacy biological rules and learning fixtures keep their existing content access. Unassigned population still behaves as it currently does; do not quietly change its growth contribution.

| Step                    | Available choice and actual consequence                                                             | Proposed next gate                                       |
| ----------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| First producer          | Buy a Membrane. Nutrients rise; energy spending becomes visible.                                    | First membrane reveals Ribosome.                         |
| First conversion        | Buy a Ribosome. Nutrients finance energy output. The player may buy another membrane if desired.    | Membrane + Ribosome reveal Colony.                       |
| First growth investment | Buy a Colony Cluster. Biomass production supports existing population growth.                       | Owning one of each permanently records Origins complete. |
| Follow the lineage      | Click Continue to humanity when ready. A short caption marks complex life and compressed deep time. | Open the first human camp exactly once.                  |

No population grind, survey completion, knowledge currency, training requirement or arbitrary countdown is added. The player can inspect the completed origins chapter, export, or continue when ready. Tutorial dismissal never blocks the gate.

The one-time transition creates a new human economy with its own starting stock, not a nutrient-to-food exchange. Preserve the biological state as an earlier chapter. No prestige payout, new prestige currency or replay multiplier. The transition preview says that the colony is preserved, human resources start separately and research/building remains player-controlled. Repeated Continue clicks/reloads/imports cannot award another camp or duplicate starting resources. This is a new frontier in one campaign, not a recurring reset loop.

This route needs a real fresh-save playthrough: confirm the current nutrient/energy loop can finance all three purchases without running out of a recoverable resource. If it cannot, propose the smallest explicit starting-stock/cost change, reproduce it and test it; do not silently rebalance the archived experiment fixtures.

## 4. Human arrival and economy rules

A small human community begins beside woodland, forage and accessible stone. No map selection or random advantageous start in the first slice. Its temporary camp is provided; it is not a purchasable building or an upkeep trap.

### Minimal resource set

| Resource  | How it enters                              | What it buys/does                             |
| --------- | ------------------------------------------ | --------------------------------------------- |
| Food      | Foragers, then farmers                     | Supports population; surplus enables arrivals |
| Wood      | Woodcutters                                | Early buildings and infrastructure            |
| Stone     | Stoneworkers after Stoneworking            | Farms and substantial buildings               |
| Knowledge | An assigned observer, later workshop study | Player-selected discoveries                   |
| People    | Slow arrivals while fed and housed         | Whole workers and food demand                 |

Housing is a derived capacity, not a spendable resource. No human energy, money, happiness, tools inventory, water, research slots, construction timers, seasons, disease, combat or crafting chains in this slice. Hide undiscovered Stone/Knowledge rows and irrelevant job controls until unlocked. No worker buys or researches automatically.

### Starter balance worksheet — proposed, all untested

- Start:6 people,60 food,20 wood,0 stone,0 knowledge; temporary camp housing6.
- Initial assignment:2 foragers,1 woodcutter,3 unassigned. Show the initial assignments clearly; later reassignment is manual. Unlike existing biological growth, unassigned humans produce nothing and still eat.
- Food demand0.10/person/second. Forager output0.40/person/second. Starting food net is therefore +0.20/second, not a hidden deficit.
- Woodcutting0.25/person/second, rising to0.40 after the first Wood Camp. Stoneworking0.16/person/second. Observer0.08 knowledge/second; workshop study0.16/person/second, with one workshop study slot in the slice.
- Initial storage:120 food,100 wood,80 stone,50 knowledge. At cap, extra production is discarded; show the cap in the resource detail and mark Full succinctly. No decay/spoilage. Required single purchases/research fit baseline caps. Granary changes food capacity only; do not make it a hidden prerequisite for all progression.
- Arrivals: one person after45 continuously qualifying active seconds when housing is free, food stock is at least10 and current net food is nonnegative. No food payment, fractional people, randomness or real-world absence clock. Qualification loss resets the timer; reload preserves already-earned active progress. New people start unassigned. Recheck eligibility per person, never exceed housing.
- Shortage: no deaths, building loss or undoing discoveries. Pause arrivals. Foraging/farming continue at full efficiency. Other workers operate at the proportion of food demand actually met, with no artificial minimum. Same-step food production may satisfy same-step food demand under a documented settlement accounting order. Consumption cannot exceed available stock plus that production; all flows use the fixed250ms boundary. This is a proposed settlement-specific rule, not a silent change to old biology/trial accounting.
- If all workers are reassigned and food collapses, the visible Food low status and one-action link to food jobs provide recovery. At zero food, reassigning workers to foraging always remains available and costs nothing.
- Base forager and woodcutter roles have no job-cap limit. Stone Camp/Farm add their specialist slots; Hearth/Workshop each support one observer/study slot. A person can hold exactly one role. Assigning a second specialist requires a free slot and an unassigned worker; blocked actions do not move somebody else silently.
- Purchases and discoveries are immediate and atomic; prices for repeatable buildings scale by1.15 per copy before rounding up per resource. Hearth, Wood Camp, Workshop, Granary and Meeting Hall are one-off in this slice. Housing, farm and stone capacity remain expandable. Costs below are first-copy costs.

These coefficients establish a concrete prototype to evaluate. They are not acceptance assertions that a particular run must take a fixed number of seconds.

## 5. Buildings: every unlock has a job

| Proposed ID / button              | Revealed by   | First cost        | Concrete effect and player reason                                                                                                                                                       |
| --------------------------------- | ------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| human.shelter / Shelter           | Human arrival | 12 wood           | +2 housing. More people become possible; food demand will grow.                                                                                                                         |
| human.wood_camp / Wood Camp       | First Shelter | 10 wood           | Woodcutters work at0.40 instead of0.25/person/second. Faster infrastructure competes with early study. No free workers.                                                                 |
| human.hearth / Hearth             | First Shelter | 8 wood            | Opens one Observer slot and Discoveries. A place for shared practical knowledge; no passive knowledge without a worker.                                                                 |
| human.stone_camp / Stone Camp     | Stoneworking  | 15 wood           | Opens2 Stoneworker slots. Costs no stone, avoiding a circular dependency.                                                                                                               |
| human.farm / Farm                 | Cultivation   | 18 wood +6 stone  | Opens2 Farmer slots at0.65 food/person/second. No food without assigned farmers. Food labour becomes more efficient.                                                                    |
| human.granary / Granary           | Food Storage  | 16 wood +8 stone  | Food capacity120→300. Supports a larger buffer and longer active idle intervals; not a production multiplier.                                                                           |
| human.workshop / Workshop         | Toolmaking    | 24 wood +12 stone | Opens one Study slot at0.16 knowledge/person/second and enables the next construction branch. Existing Hearth study remains available.                                                  |
| human.meeting_hall / Meeting Hall | Cooperation   | 30 wood +20 stone | Records Village established and reveals the next civilisation projects. First purpose: opens explicit next-frontier selection; no automatic spending or unexplained productivity bonus. |

Each new building gets a short discovery log entry. On-button text is just its name/count; white when affordable, red when short of resources. Hide future prerequisites rather than rendering a wall of red locks. Owned one-off structures show a check and move to a collapsed Built list; ownership is still inspectable.

Do not require all eight building types for the village milestone. Proposed endpoint: Meeting Hall owned, population at least8, and at least one assigned Forager/Farmer. Record completion permanently when these conditions coincide with nonnegative food net; later reassignment does not revoke it. Granary and Workshop are useful optional investments, not checklist padding. There are two meaningful early approaches: expand houses/food first or improve wood/knowledge throughput first. Verify both before declaring them balanced.

## 6. Practical discovery rather than a wall of research

Use **Discoveries** in the early settlement; the eventual Science interface can grow out of it. Building a Hearth reveals it and Knowledge. Available discoveries are deterministic opportunities, not random unlock drops. The player explicitly spends Knowledge; prerequisites are permanent achievements/cumulative production, not resources held at the instant a prompt appears. Knowledge has no other spending sink in this slice.

| Proposed discovery | Reveal condition                                                | Cost        | New capability                      |
| ------------------ | --------------------------------------------------------------- | ----------- | ----------------------------------- |
| Stoneworking       | Hearth built and Observer available                             | 3 knowledge | Stone Camp and stone economy        |
| Cultivation        | Stoneworking and at least30 food produced in this human chapter | 6 knowledge | Farms and Farmer work               |
| Toolmaking         | Stoneworking and at least8 stone produced                       | 8 knowledge | Workshop and faster organised study |
| Food Storage       | Cultivation                                                     | 5 knowledge | Granary                             |
| Cooperation        | Cultivation and population has reached8                         | 8 knowledge | Meeting Hall and village milestone  |

Food/stone counters exclude starting stocks, imports that merely set high stocks and any biological resources. They are saved monotonic achievements earned through actual simulation; research remains unlocked once revealed. The food prerequisite should normally be satisfied by ordinary play before Cultivation is affordable. If this becomes a wait gate in testing, reduce/remove it rather than adding a tutorial paragraph.

Stoneworking is a prerequisite so the Farm's stone cost cannot deadlock the food branch. The Hearth cannot require Knowledge. Stone Camp cannot require Stone. Workshop is not required to earn its own research cost. Cooperation needs only8 people, reachable with the starter camp and one Shelter. Basic foraging remains viable before and after farming; don't make Cultivation a disguised starvation deadline.

After Stoneworking, show Cultivation and Toolmaking when eligible, making “free workers through farming” versus “reach new knowledge faster” a real choice. Avoid displaying every distant technology. The detail panel contains costs, a single effect line and any unmet prerequisite; there is no Needs X more sentence on the button.

Writing, pottery, trade, irrigation, masonry, metalworking, schools and institutions are later candidates, not extra requirements for this package. Meeting Hall reveals a small next-project preview (for example Record keeping / Exchange / Better construction) without pretending those systems already work. When this slice is shipped alone, label its boundary honestly and let the economy continue; no dead Continue button.

## 7. The tutorial is a thin layer over real play

One contextual prompt at a time; usually12 words or fewer. Place it beside its target and point/highlight once. No modal tour, repeated objective sidebar, compulsory Next clicks or automatic purchases. Costs/effects use hover/focus/tap; deeper explanations use Help. Native mobile inspection retains an explicit purchase button. Never rely solely on colour: preserve meaningful accessible names/disabled states and readable cost information in details.

| Situation                           | Example prompt                                       | Completion evidence                                                |
| ----------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------ |
| Fresh origins                       | Build a Membrane.                                    | The actual purchase succeeds.                                      |
| Nutrient producer owned             | Make energy with a Ribosome.                         | Ribosome is owned.                                                 |
| Two producers owned                 | Build a Colony to support growth.                    | Colony is owned; Continue appears.                                 |
| Human arrival                       | Build a Shelter for more people.                     | Shelter owned; housing visibly increases.                          |
| First Shelter                       | Move a spare worker to woodcutting.                  | Player assignment, or already-sufficient assignment.               |
| Wood Camp newly available           | Build faster, or gather knowledge at a Hearth.       | Player chooses either investment; do not require both.             |
| Hearth owned                        | Assign an Observer to gain Knowledge.                | Observer/Study assigned, or Knowledge already produced.            |
| 3 Knowledge and discovery available | Discover Stoneworking.                               | Discovery purchased; Stone Camp revealed.                          |
| Stone Camp built                    | Assign a Stoneworker.                                | Stone production occurs.                                           |
| Cultivation eligible                | Discover farming, or improve your tools first.       | Either branch purchased; skipped branch never blocks the tutorial. |
| First Farm                          | Move a Forager to farming.                           | A Farmer assigned; food net visibly updates.                       |
| Housing full, later                 | Build a Shelter to welcome more people.              | Housing room exists; explain arrival in resource detail.           |
| Food deficit                        | Food is falling. Assign more food workers.           | Actual next-step food rate is nonnegative.                         |
| First village                       | Your village is established. Choose what comes next. | Permanent village achievement recorded.                            |

Tutorial state: stable step/version IDs, completed actions, dismissed flag and replay flag. Recompute the next applicable prompt from real current state so out-of-order construction, voluntary skipping, scarcity or an imported advanced save never traps the player. A shortage hint can temporarily replace the normal prompt; resume it when the shortage ends. Do not nag every tick or treat a fluctuating rate as a permanent achievement.

Skip hides guidance, not gameplay controls or unlocks. Help → Replay tutorial reopens applicable explanations without resetting resources, achievements or research. Reset starts a fresh tutorial as part of a confirmed whole-campaign reset. Existing advanced biological saves get one unobtrusive entry explaining the shorter route; no forced replay. Human saves with Tutorial skipped stay skipped across reload/export/import. Science notes and full engine/trial details remain accessible without compulsory reading.

## 8. How it stays interesting

The repeatable decision is how much food security and housing to fund before freeing workers for materials/knowledge. Buildings visibly change the available work; discoveries open useful routes; the settlement silhouette/compact chapter header can reflect completed capabilities without requiring a map builder. Foragers do not become invalid on the first Farm. Knowledge has a real labour opportunity cost. Housing is not automatically good if extra arrivals consume the surplus.

The player should spend active time making changes, then observe a comprehensible economy while it remains visible. Avoid constant tide prompts or needing to revisit a menu after every purchase. No offline return bonus, mandatory prestige, click grinding, starvation deaths or timed penalties.

**Living Policies are deferred, not discarded.** A later candidate is a food-reserve policy that changes a bounded delegated team's already-unlocked work under changing supply. The player would understand the manual choices first. This slice has no seasons or stochastic food problem, so do not force RL onto it merely to expose the existing lab. A later experiment needs a real temporal trade-off, a competent fixed baseline, isolated training, fresh holdouts and unchanged-strength qualification; human context is incompatible with archived tidal models. It must never build houses, pick research or spend construction budgets on its own.

## 9. Save and chapter compatibility before content removal

The current schema1 stores a biological EconomyState with five fixed resource IDs; it is not a human economy with renamed labels. Food/Wood/Stone/Knowledge need separate typed content and state. Proposed schema2 adds campaign/active chapter and a human state while preserving the full original biological economy, model slots, metrics, history and content IDs. Do not turn biomass into wood or copy a tidal policy into a new role. Avoid building a generic engine for every future era before this concrete case exists.

Migration procedure to implement and test:

1. Read and validate schema1 through the canonical loader. Preserve the original raw save separately before the first schema2 write. Storage failure leaves the existing save playable/exportable; never overwrite it with a partial migration.
2. Mark imported pre-update colonies as Legacy origins, preserve their earned progress and offer Continue to humanity immediately. They do not have to buy the new three-structure sequence or complete a lagoon. No automatic transition or irreversible deletion.
3. Continue records a one-time campaign flag and creates exactly one starter camp. Biological state remains inspectable/exportable as an earlier chapter. The old tidal lab may remain behind a clearly labelled Legacy colony view; if playable, its engine advances only when that chapter is explicitly active and visible, and human progression pauses. Switching cannot run two economies, duplicate workers or leak trial rewards.
4. Retain separate old v1/v2/v3 rehearsal keys during migration. A fresh-route tutorial does not expose them. Old contexts can be inspected only with their original biological snapshot; adoption into the human economy is rejected as incompatible. No automatic human training/adoption is implemented.
5. Extend export/import, validation, previous-save backup, pre-reset snapshot, corruption recovery and Web Lock ownership to the full campaign. Old-format exports still load. Reject unsupported newer schemas non-destructively. New-game reset explicitly clears the whole campaign and rehearsal data only after confirmation; previous-colony export becomes a previous-campaign export with both chapters.
6. Track active250ms remainder, deterministic counters and arrival/tutorial progress in saves. Reload/hidden time gives neither production, arrivals nor training. Reading an old backup must not duplicate the transition reward.

Do not remove source modules or legacy views until migration and recovery are verified against actual archived fixtures. Preserve measured v1/v2/v3 research artifacts as historical evidence; scope new accounting tests to new content. Balance changes to origins must not be represented as a fresh validation of old learning results.

## 10. Small future implementation packages

These are task briefs ready for authorisation, not coding permission from this document. Keep separate reviewable branches and exact-head CI per D21. No new dependencies are necessary by default.

| Ref | Outcome / scope                                    | Depends on                   | Acceptance and likely touch points                                                                                                                                                                                                                  |
| --- | -------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | Campaign schema and one-time frontier transition   | Implementation authorisation | Validate/migrate/export/import/reset/recover schema1/2; preserve old models/history; prevent duplicate starts. save.ts, gameStorage, lifecycle UI, typed campaign state and regression fixtures. No new balance.                                    |
| S2  | Short origins and compact shared purchase UI       | S1                           | Fresh route shows three relevant structures progressively; names/counts and white/red affordability; inspector/touch/keyboard works; legacy saves retain old access. EconomyView, styles, content filters, guide. Playtest the three-purchase path. |
| S3  | Human camp kernel: food, wood, shelter and workers | S1                           | Pure fixed-step simulation, conserved whole workers, housing/arrivals, bounded storage, atomic purchases and recoverable shortage. New settlement content/engine + minimal human view; no discovery tree yet.                                       |
| S4  | Hearth, Knowledge and practical discoveries        | S3                           | Player-chosen research, saved reveal counters, Stone Camp/Farm/Granary/Workshop/Hall, optional branch order and persistent village milestone. No learner or automatic purchases.                                                                    |
| S5  | Contextual tutorial, disclosure and playtest       | S2/S4                        | Skippable/replayable saved guide; old/advanced imports do not replay from step1; one objective; no inline deficit prose; short science/help; fresh and alternate-route human playtests.                                                             |
| S6  | Measured opening refinement and release            | S1–S5                        | Owner tests the actual route; evaluate pacing/readability/agency; correct demonstrated stalls with documented balance changes. Merge only after exact-head CI; deployment requires applicable owner authorisation.                                  |

S3 can be designed independently of origin presentation, but do not spawn agents or parallelise shared-state edits without explicit approval. No later eras, policy training, combat, weather or production-chain sprawl belong in these packages.

## 11. Validation and balancing gates

Document-only planning checks: formatting, local links/anchors, consistent IDs/dependencies and explicit proposal status. Do not invent app test results for an unimplemented design.

Future meaningful checks:

- Canonical save validation/migration, invalid import isolation, backup/pre-reset recovery and concurrent-tab ownership across both chapters. Preserve legacy achievements/model evidence byte-equivalently where fields are not intentionally normalised.
- Single successful campaign transition despite rapid clicks, reload after partial progress, repeated import and recovering a pre-transition backup. At any point starting grants only one camp for that campaign state.
- Fixed-step/frame-partition/save-reload accounting equivalence, cap overflow, production/upkeep contention, worker conservation, specialist slots, housing, arrival timer and zero-food recovery. No building without its full cost; research and milestone counters cannot be farmed from imports.
- Two complete fresh runs: food/housing first and wood/knowledge first; also deliberately spend starting wood on a different valid order. Every required resource remains recoverable with free reassignment; no circular unlock. Optional Workshop/Granary can be skipped without faking village completion.
- Tutorial skip/replay/out-of-order actions, partial migration, advanced save, reset and narrow phone screens. Affordability changes without stale colour or excessive spoken updates. Costs/details accessible to keyboard, touch and screen readers; no accidental touch purchase.
- Record active time, actual decisions/purchases, visible words on matched screens, idle stretches and confusing moments. Aim for a useful decision or new capability every30–90 seconds during the early human slice; this is an initial pacing hypothesis, not a mandatory timed reward schedule.
- Human feedback: can a new player explain Food net, why another person costs food, what a Farm needs and how Knowledge competes for workers without opening a long guide? Can they name a worthwhile investment choice? Scripted success alone does not establish fun.

## 12. Science and fiction boundary

The playable lineage and deep-time jump are fiction/time compression, not a claim that evolution inevitably produces people. The first biological trio is a resource-management abstraction, not a literal description of cellular organelle function.

Practical technologies, food processing and human social learning inspire the settlement. Tools and controlled fire long predate farming; the game starts with people already capable of basic tool use and fire, so Stoneworking here means organised local stone production, not the first-ever invention of a stone tool. Hearth means a shared settlement institution, not inventing fire after housing. [Smithsonian: Tools & Food](https://humanorigins.si.edu/human-characteristics/tools-food).

The compressed transition spans enormously different timescales; human evolution and the beginnings of agriculture are distinct processes. Avoid presenting the short route as historical chronology. [Smithsonian: Introduction to Human Evolution](https://humanorigins.si.edu/education/introduction-human-evolution).

The fixed settlement tree is one designed route, not a universal ladder all cultures must follow. Agriculture developed through different regional traditions; no civilisation is inherently more intelligent or worthy. [OpenStax: Populating and Settling the Americas](https://openstax.org/books/world-history-volume-1/pages/8-1-populating-and-settling-the-americas).

Knowledge points, arrival timers, uniform yields, cost scaling, storage caps and the proposed Hearth study role are game simplifications. Put optional science context in Help; do not restore long explanatory paragraphs to every button.

## 13. Decisions to evaluate, not silently broaden

Recommended first prototype: the three-structure prologue; one fixed human site; the eight-building/five-discovery roster above; no human learner yet; full preservation of legacy biology. Exact costs/rates/timing and whether Workshop/Granary arrive early enough to be attractive need playtesting. If the prologue still feels like an obstacle, propose a first-start Skip origins option that records no bonus rather than adding more biological mechanics. That option is not yet selected.

S1 is now implemented under D43; see its contract, STATUS and PR for verification. S2 supplies the short route and S3 the playable camp; S4 now adds practical discoveries; S5 now supplies saved contextual guidance; S6 pacing/owner review follows when requested; do not ship only hidden controls on top of the unchanged mandatory expedition gate.
