# S4 practical discoveries and village

16 December 2026 · D46. Extends the [S3 settlement](S3_SETTLEMENT.md), following the [campaign save contract](S1_CAMPAIGN.md) and [settlement plan](SETTLEMENT_PLAN.md). S5 saved tutorial, human learning, later eras and deployment are excluded. Costs/yields are prototype game rules, not historical facts or proven balance.

## Playable choices

After a Shelter, choose Wood Camp for construction throughput or Hearth for Knowledge. A Hearth opens one Observer slot; without an assigned person it produces nothing. Knowledge buys only discoveries, explicitly chosen by the player. No research, construction or worker movement happens automatically.

| Discovery    | Opportunity                             | Knowledge | Unlock       |
| ------------ | --------------------------------------- | --------- | ------------ |
| Stoneworking | Hearth/Observer capability              | 3         | Stone Camp   |
| Cultivation  | Stoneworking and30 gross Food produced  | 6         | Farm         |
| Toolmaking   | Stoneworking and8 gross Stone produced  | 8         | Workshop     |
| Food Storage | Cultivation                             | 5         | Granary      |
| Cooperation  | Cultivation and population has reached8 | 8         | Meeting Hall |

New opportunities remain revealed after spending supplies or reassigning workers. Discovered choices move to a collapsed list, stay inspectable and cannot charge twice. Reveal conditions use capability, cumulative production and population achievement rather than current held Food/Stone. No stock-to-achievement conversion occurs when importing a rich camp. Imported explicit earned counters and discoveries are retained as progress.

| Building     | First cost                           | Effect                                  |
| ------------ | ------------------------------------ | --------------------------------------- |
| Hearth       | 8 Wood, after Shelter                | 1 Observer slot at0.08 Knowledge/s      |
| Stone Camp   | 15 Wood, after Stoneworking          | 2 Stoneworker slots at0.16 Stone/s each |
| Farm         | 18 Wood +6 Stone, after Cultivation  | 2 Farmer slots at0.65 Food/s each       |
| Workshop     | 24 Wood +12 Stone, after Toolmaking  | 1 Study slot at0.16 Knowledge/s         |
| Granary      | 16 Wood +8 Stone, after Food Storage | Food capacity120→300                    |
| Meeting Hall | 30 Wood +20 Stone, after Cooperation | Village capability                      |

Hearth/Workshop/Granary/Hall are one-off; Stone Camp/Farm repeat with ceil(base×1.15^owned) per resource. Existing Shelter/Wood Camp rules remain. No building supplies free workers or passive production. An Observer plus a staffed Workshop gives0.24 Knowledge/s at full food supply; studying competes with material/food labour.

The permanent **Village established** milestone needs a Meeting Hall,8 people, at least one Forager/Farmer and nonnegative sustainable Food net. It records once; later food deficits or reassignment do not undo it. Neither Workshop nor Granary is required. Optional Beyond the village names future possibilities honestly, without unavailable continuation buttons or claiming later content exists.

## Accounting and compatibility

Food demand remains0.10/person/s, including idle people and saved excess assignments. Foragers/Farmers work fully through shortages. Wood, Stone and Knowledge use the actual food fulfillment ratio from the same250ms step. No deaths, lost buildings or negative stocks; free foraging remains the recovery route. Actual rates use next-step deltas; caps are120/300 Food,100 Wood,80 Stone and50 Knowledge. Higher legacy holdings remain; only new overflow is discarded.

Specialist buildings determine productive capacity and new-assignment limits. Valid old saves with too many assigned specialists retain their workers; only available slots produce. The UI shows current/capacity and permits releasing the excess. Saved unknown roles remain releasable. Existing legacy biological state, originals, policies, models and rehearsal artifacts remain separate and untouched.

Schema2/key names remain. Optional validated settlementProgress adds a boolean revealedDiscoveries map, integer populationPeak and boolean villageEstablished. Missing metadata is accepted, then earned conditions are recorded during actual steps/successful actions. Unknown reveal/discovery/building IDs are preserved. Optional history retains its existing60-entry limit; construction, discovery and village events are chronological and bounded. Counters record simulated gross production, including consumed/discarded gains, rather than initial/imported stocks.

The existing full-campaign export/import, backups/reset recovery and single-writer ownership remain in use. Only the visible active chapter advances; no closed/hidden/suspended production, arrivals or training. Visibility resets the elapsed boundary, so assertions about resumed production count actual subsequent quarter-second steps. Imports reset elapsed time without awarding timestamps. Clock ownership and biological learning algorithms/gates are unchanged.

## Interface

Show only meaningful resource rows/jobs/buildings/opportunities. Buttons use name/count (discovery names only), white/red affordability, accessible state and one optional detail panel. Keyboard focus/hover inspect; touch inspects before an explicit purchase. Costs check every material. Completed one-off details say Built instead of quoting an impossible next-copy price. Jobs display specialist capacity. Science context stays optional in Help; no forced S5 tutorial is introduced.

## Playtest observations and evidence

Two disposable fresh browser routes use only real purchases/assignments, including the71.5-second origins path. Virtual time is accelerated; waits are sampled in5-second increments. These are route demonstrations, not speed records, balance comparisons or owner enjoyment measurements.

| Scripted route       | Choices                                                                                   | Human active time to village | End state                            |
| -------------------- | ----------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------ |
| Food/housing first   | Extra Shelter/Forager; Cultivation→Food Storage→Cooperation; skips Workshop and Wood Camp | 300s                         | 10 people,165 Food, Granary buffer   |
| Wood/Knowledge first | Wood Camp; Toolmaking/Workshop before Cultivation; skips Granary                          | 210s                         | 8 people,82.25 Food,0.24 Knowledge/s |

Both complete while biology stays frozen; neither needs every building/discovery. Study-first delays the first Farm (175s versus135s), then earns Knowledge faster. Food-first has spare people and a larger food buffer. The food-first script has a100s gap between final purchases; the other route’s longest action gap is60s. Those waits and optional Granary value need S5/S6/owner pacing review; no timer padding or coefficient retune was made merely to match the original10–15-minute farming estimate.

Raw decisions/states: [food/housing](../output/s4/food-housing-observations.json), [wood/Knowledge](../output/s4/wood-knowledge-observations.json). Captures: [discoveries desktop](../output/s4/discoveries-desktop.png), [food-first phone](../output/s4/food-housing-phone.png), [study-first phone](../output/s4/wood-knowledge-phone.png). Desktop/phone captures inspected; both320/390px overflow assertions pass.

`npm run check` passed formatting, lint, strict types,161/161 unit tests and the production build. Final Chromium suite41/41 passed in28.8s using an isolated4178 preview. All133 local documentation links/anchors resolve; global formatting and diff checks pass. Exact-head remote CI/merge is recorded by the PR/git history. Eight new pure tests cover research/prerequisites/stock isolation, specialists, scarcity, multi-resource atomic purchases, caps/counters, saved milestone/reveals, malformed additive metadata and partition/save equivalence. Five browser journeys add both full fresh branches, exact old-save preservation/malformed-import isolation, touch research and hidden/import timing. Existing old-stock assertions now inspect real Stone/Knowledge dashboard rows instead of the S3 placeholder disclosure. Legacy model/migration/reset/recovery journeys remain intact.

No owner save used; no new dependencies, biological rebalance, human learner, independent learning holdout or deployment. S5, when requested, should add the saved skippable/replayable guide over these real capabilities, with one short objective and no automatic purchases.

S4 CI follow-up: initial run49598545429 passed all code/audit checks and40/41 browser journeys but failed Escape after touch research on Linux Chromium. Reproduced locally by blurring the newly disabled research button; the inspector only listened inside its own view. It now registers a cleaned-up window key handler while the settlement is mounted, so Escape also works after focus returns to the document. The original close assertion is retained and explicitly exercises body focus. The strengthened regression and full41/41 browser suite now pass locally in28.8s; full check again passes161 units. Exact-head CI follow-up is recorded in the PR.
