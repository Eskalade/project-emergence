# S3 human settlement

Implemented under D45, 16 December 2026. This is the first playable human economy, following the [short origins](S2_ORIGINS.md) and [campaign save contract](S1_CAMPAIGN.md). S4 research/buildings, S5 saved tutorial, human learning and deployment are excluded. Numbers are prototype coefficients, not measured fun or historical claims.

## Player loop

The starter camp retains six people,60 Food,20 Wood, six housing, two Foragers and one Woodcutter. Three people wait for manual assignment. Everyone eats, including idle people. Build a Shelter for room, choose food security versus wood labour, then improve woodcutting. New workers never assign themselves.

| Rule        | Current prototype                                                |
| ----------- | ---------------------------------------------------------------- |
| Food demand | 0.10 per person per active second                                |
| Foraging    | 0.40 food per assigned worker per second                         |
| Woodcutting | 0.25 wood per worker;0.40 after Wood Camp                        |
| Shelter     | 12 wood first copy, +2 housing; ceil(base ×1.15^owned)           |
| Wood Camp   | 10 wood, one copy, requires Shelter; no free production          |
| Storage     | 120 Food,100 Wood; excess new gains discarded                    |
| Arrivals    | One unassigned person per45 continuously eligible active seconds |
| Eligibility | Spare housing, Food stock≥10, sustainable food net≥0             |

Housing is capacity, not a worker purchase. Qualification loss resets arrival progress. Each arrival changes food demand; eligibility is reconsidered. This slice ends openly after Wood Camp rather than showing unavailable research controls. The later Hearth/Knowledge choice is intentionally absent until S4, so this is a foundation rather than a complete long-term game.

## Accounting and clocks

The pure kernel uses250ms steps with saved remainderMs. Foraging runs fully; same-step food plus stock meets population demand. Food never goes negative. Non-food work receives the proportion actually fed; at zero food and zero foragers, wood stops. No person, building or discovery is lost. Free reassignment to foraging always permits recovery. Rates are actual next-step stock deltas, including storage and shortages; gross production/upkeep appear in optional resource details. produced.food records gross simulated food, including consumed/overflow food, rather than imported or initial stocks.

One visible active chapter runs. Human play freezes biology and its learner; returning freezes humanity. Hidden/closed/suspended time produces no resources, arrivals or training. Imports/recovery/reset reset the elapsed boundary. Worker edits and purchases keep the active clock running. Deterministic partition/save-resume equivalence is tested.

## Saves and compatibility

Schema2 and existing storage keys remain. Optional human history adds up to60 validated entries; absent history remains accepted. All pre-existing fields remain separate from biology. Full export/import, backups, reset snapshot, corruption recovery, unsupported-version protection and single-tab ownership retain their established paths.

Old over-cap stocks are never clamped away: additional gains wait until below capacity; food deficits spend existing surplus normally. Higher saved housing remains usable. Unknown buildings/discoveries, Stone/Knowledge, future assignments and tutorial state are preserved. Future assignments can be released, but have no new production. Biological policies/models never become human policies. Raw schema1/pre-S2 originals remain protected.

## Evidence and limits

- `npm run check`: formatting, lint, strict types,153 unit tests and build passed.
- Chromium:36/36 journeys passed in28.1s using an isolated4177 preview. Seven new kernel tests and five new browser journeys cover costs, worker conservation, caps/old stocks, actual rates, arrival eligibility, shortages, deterministic save/resume, chapter clocks, export/reset/import, touch and phone widths.
- Existing exact-preservation browser comparisons pause time, while new production tests explicitly advance it. One initial fake-clock startup race was corrected by waiting for the mounted colony before advancing the archive timer.
- [Phone capture](../output/s3/camp-phone.png) inspected;320/390px overflow assertions pass. Older evidence images retained unchanged.
- No owner save used. Scripted tests establish accounting and interaction, not enjoyment or human pacing. No new independent learning qualification or deployment claim. Exact-head remote CI/merge is recorded by the PR/git history.

Next: S4, when requested, adds Hearth, Knowledge and practical discoveries from [SETTLEMENT_PLAN](SETTLEMENT_PLAN.md), preserving manual construction/research and shortage recovery. Do not fill this small slice with more biological gates.
