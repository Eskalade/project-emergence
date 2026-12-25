# L5 · Trade, forestry and energy

Owner requested L5 institutions, fresh playtests, unchanged adoption checks, handoff and merge. Add opt-in route learning to Trade, labour stress rehearsal to Policies and constrained priority forecasts to Grid dispatch. Reuse current trade terms, L1 observations, real settlement steps and forestry histories. No autonomous payments, circuit changes, staffing, offline work or deployment.

## Before testing

Freeze on development cases below 100000. Reserve 941200–941295 for merchant histories with normal and interrupted demand, 942200–942211 and 942300–942311 for ordinary and labour-interrupted forestry, and 943200–943231 for grid shortages. Do not tune on these outcomes. Measure route reward against immediate demand, fastest, and holding, plus missed need, waste and changes. Require 5% gain against each positive baseline, no worse mean harm or paired losses before considering further delegation. Forestry retains every R7 and R7.1 check, every switch including forced pauses and both independent suites. Check energy projections against unchanged live simulation and reject any extra fuel, food risk or Fab loss. L3 and L4 stay unchanged. A passing trial alone never grants authority.

## Using the institutions

**Trade → Merchant Guild** runs inside each available caravan or barge card. Track a goal or create a workshop shortage. Compare the advice to the immediate need, inspect a partner, then decide whether to send. Inspection changes the selected quote only. [Phone](../output/institutions/trade320.png) · [Desktop](../output/institutions/trade1440.png)

**Policies → Forestry Office → competing labour** opens after building a Wood Camp and learning Coppicing. Open the office and record three active minutes. Test whether a backup cutting policy handles losing a worker. The ordinary village fit and fixed switch are unchanged. [Phone](../output/institutions/forest320.png) · [Desktop](../output/institutions/forest1440.png)

**Industry → Power → Energy Authority** appears with two enabled services. Select Food, Knowledge, Workshop progress or Mechanical power. Compare priorities, check displaced output and click to change order. Restore previous priority is available until another priority change or reload. Only the priority is restored. Spent fuel and elapsed production stand. [Phone](../output/institutions/power320.png) · [Desktop](../output/institutions/power1440.png)

## Merchant evidence

An offline contextual bandit uses the ten-minute L1 window. At each historical sample it tries one affordable route using an exploration bonus for little-tested arms. Context includes which cargo was short and whether food was declining. The reward arrives at the first observed sample after transit. It credits the fraction still wanted, double for a direct stock goal, less input share, time, express fuel and blocked storage. Two immediate estimates temper sparse evidence. Historical replays use current prices and available routes. They are simulated opportunities, not a ledger of actual voyages or a forecast of an entire shipping network.

Quotes respect paid trips, current lane availability, standing, minimum loads, storage, tracked inputs and food reserve through the projected trip at current rates. No shipment is recommended without a current deficit. A development test caught an indirect Iron import outranking the requested Steel. Direct stock demand now carries explicit extra value. Changing a single deficit rarely distinguished the policies in development, so the declared final traces include both recurring and changing needs.

| 96 traces each | Bandit total reward | Immediate | Fastest | Hold | Bandit vs immediate nonpositive outcomes |
| -------------- | ------------------: | --------: | ------: | ---: | ---------------------------------------: |
| Ordinary       |               62.53 |     58.32 |   25.40 |    0 |                                 10 vs 16 |
| Interrupted    |               24.38 |     29.20 |   10.27 |    0 |                                 51 vs 46 |

Synthetic traces varied recurring demand, changes of shortage and storage shocks. One decision per trace, scored on the unseen arrival sample. Ordinary reward rose 7.2%, but route changes between adjacent decisions increased from 12 to 15. Under interruption the Guild changed 45 times vs 48 and lost 16.5% in reward. Storage failures were 2 and 3 respectively for both. Worst paired deficits against controls were 2.07 and 1.22. Neither suite qualified. The real engine also exercised a prepaid 12 Lumber shipment delivering 6 Steel after 48s. The charge remained manual.

## Forestry evidence

Fit the regular village thresholds and a competing-labour alternative on all but the last ten six-second frames. The alternative reserves one worker during observed busy periods and every fifth window. Replay the withheld minute five times at recorded staffing and again with that constraint. Scores still charge every change. A forced stop is a change to rest with zero hands when restoring one would allow a cut. The panel never replaces the saved model.

Fresh independent checks compared both quiet and busy histories for Yield, Reserve and Fuel against the unchanged manual, fixed and neutral opponents. Only Reserve passed ordinary seasons on both histories. All six interrupted comparisons failed. For the busy Reserve backup the interrupted score was 391.3 vs 392.3 for ordinary fitting. Of 4.67 changes per season, 1.50 were forced. Failures included switching, insufficient gain, shortages, large paired loss and empty ending stock. No learned adoption.

## Energy evidence

This is constrained scheduling. Reuse the real quarter-second production step including currently paid jobs and temporary boosts. Compare single promotions and cooling-first pairs among enabled services. Never turn on an extra circuit or generator. Reject any step losing food buffer or Fab supply, additional hunger, higher total fuel or no output gain. Recheck the recommendation at confirmation. Priorities still require a manual click. The projection excludes new orders, future deliveries and events.

Single promotions alone produced no acceptable Knowledge improvements during development because cooling lost supply. Keeping cooling first fixed that without changing the checks. On 32 fresh starts varying batteries, backup, fuel, Fabs and paid production, 30 improved and two kept their order. The planner rejected 79 unsafe alternatives. Total additional Knowledge was 338.61 in the 30-second projections across all 32 starts. Compared Knowledge, battery, food and fuel with actual play. A five-batch Motors test also delivered 15 Motors by 30s while the original order was still running. The 320 and 1440 browser journeys showed Knowledge 17.2 → 32.2 at the expense of 30 Mechanical power, then restored the previous order.

## Handoff

No new dependencies, persistent fields, offline progression or autonomous authority. All declared seeds are spent. Use fresh holdouts before any tuning. The results are scripted. Player enjoyment, longer multi-lane trade, real devices and unstable grid loads with new orders remain unverified. Next proposal is L6 Institutional Memory and Chronicle achievements.
