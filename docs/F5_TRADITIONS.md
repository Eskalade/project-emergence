# F5 · Settlement traditions

Acceptance criteria. Earn distinct Chronicle rewards through technology and settlement history. Preserve old saves, paid work, player control and the unassisted route. Offer choices that address current pressures without replacing pending events. Test switching, storage, actual production, seeded timing, reloads, narrow layouts and the campaign comparison. No deployment.

## Playing F5

Open **Chronicle** in a village. A tradition appears when at least one of its technologies is known. The card lists the effect and the remaining requirements. A check marks an earned reward. The summary shows the active tradition and number available. The first adoption is free. Switching costs 12 Knowledge and leaves earlier options available. These are provisional costs and effects.

| Tradition        | Technology pair                         | Evidence                                                | Reward while active                                                                                        |
| ---------------- | --------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Teaching circles | Shared Teaching and Apprenticeship      | Village established                                     | +0.06 base Knowledge/s for each Observer paired with a Study worker, subject to supply and science bonuses |
| Sealed crocks    | Pottery and Fermentation                | Finished preservation or two lean periods with recovery | New preservation batches cost no Wood. Food, labour and storage still apply                                |
| Closed furnaces  | Shared Measures and Steel Refining      | Produce eight Machine Parts                             | Recover one Charcoal per Steel batch on delivery, limited by free storage                                  |
| Through freight  | Freight Railways and Electric Telegraph | Deliveries from three partners                          | Express trips use one Briquette each, including prepaid trips                                              |
| Reference tables | Written Records and Mathematics         | Complete Books with a Library                           | A Library and School pair doubles Design speed. Flight tasks use Computing Power alone                     |
| Planetary atlas  | Engineering and Deep Space Navigation   | Complete Mars and all three surveys                     | All three groups receive the survey speed bonus. The original focus resumes when switching away            |

Reward conditions describe game abstractions. The furnace rebate represents improved fuel use. Reusing tables abstracts repeated calculations. The atlas shares findings across fictional programmes. No real-world performance claims are implied.

## Event rules

The existing active-time event schedule and seeded generator remain in use. At a draw, an established village can receive one of six offers.

- Thin provisions when fresh Food runs low with no preserves.
- An open lesson when Observers and Study workers have Shared Teaching and Knowledge is below half capacity.
- Cold furnaces when Steelworks have fewer than four Charcoal and no batch in progress.
- A quiet Fab when Electrical Power falls below five.
- Tools in demand when multiple manufacturing orders coincide with fewer than four Machine Parts.
- A clear signal during a flight after Computer-Aided Design.

An offer requires at least one affordable option with room at draw time. Check again on selection. Declining is free. No pending decision is replaced. Ordinary events get a turn between responses when available. Established villages with a Meeting Hall exclude automatic windfalls that would add nothing. If nothing qualifies, wait a minute before checking again. A full store can still block an old offer after it appears.

## Playtest evidence

The unseeded campaign test plays from a cell to the automation checkpoint once, then compares twelve paths. Times below are seconds from that checkpoint to Mars arrival. All staged paths also finish both F4 projects and scan all three sites.

| Strategy                                                          | Seconds |
| ----------------------------------------------------------------- | ------: |
| Shared workshop                                                   |     721 |
| Single specialist lines, range across six branches                | 588–705 |
| Six lines                                                         |     355 |
| Six lines and upfront projects                                    |     385 |
| Staged projects during flights                                    |     370 |
| Staged with Closed furnaces, skipping the five-batch charcoal run |     346 |
| Staged with Reference tables                                      |     361 |

The foundry strategy finished with seven Charcoal. Its 24-second advantage includes a change in fuel ordering. Reference tables initially only doubled Design speed, which left arrival at 370 seconds. Removing the Design charge from flight tasks saved four Designs in direct charges and brought arrival forward nine seconds. Both paths earned and switched to Planetary atlas after landing. A separate paired opening trial from the same village reached first Parts at 1,319 settlement seconds with Teaching circles versus 1,376 without. These are scripted outcomes. Different reserves and choices can change the ranking.

Broadly rerouting all windfalls changed the forestry comparison's wood supplies. Limiting redirection to established Meeting Halls restored both forestry history checks without changing the tests or adoption thresholds. Later unlocks tied to record keeping also delayed the staggered route behind the upfront strategy. The Meeting Hall fits the existing point at which village stock management starts.

## Maintenance

The optional HumanCamp.tradition ID is validated against earned requirements. Eligibility derives from durable discovery, production, Chronicle and mission evidence. Existing saves need no conversion. No duplicate reward ledger, automatic adoption, policy activation or offline progress. Costs are checked on click. A paid trip or food order retains its original payment. Production speeds and Steel recovery use the current tradition.

See engine/traditions.ts, engine/campEvents.ts and content/campEvents.ts under src. The UI reuses Chronicle, trade and flight previews. Regression tests cover switching, blocked delivery, trade pricing, survey coverage, all six pressures, pending events and the campaign. Browser checks choose twice, reload a pending fuel offer and buy a single reward at [320 px](../output/traditions/choices-320.png) and [1440 px](../output/traditions/choices-1440.png).

Next proposed L1 is shared local history, observations and economic diagnostics. Measure which shortages recur and whether switching feels meaningful before introducing advice. No policy receives authority to select a tradition or spend on an event.
