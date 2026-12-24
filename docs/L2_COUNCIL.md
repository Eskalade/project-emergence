# L2 · Council of Elders

After village establishment, preview the next minute of food and population and compare a manual staffing experiment. Keep the forecast conditional, measure misses before giving advice, preserve old saves and leave decisions to the player.

Acceptance uses 64 held-out starts (LCG seed 823751, varying fresh food, reserves, workers, housing and arrival progress) against 60 seconds of actual play. Compare with capped constant net production and unchanged population. Include disruptions separately, check save continuity and exercise controls at 320 and 1440 px.

## Playing the Council

Open Council of Elders beside Chronicle. The summary shows immediate pressure at the current rate. Compare the next minute with one more or fewer food worker. When nobody is free, the preview names a non-food job to borrow from if possible. Check the lost output of that job separately. Use Review workers or Review shelters to make changes yourself.

In the browser rescue, six people had 4.6 food left. One forager meant hunger in 23 seconds. Two meant 16.6 food after a minute. Moving one back into industry later can be a useful risk when storage is full. The other interesting case is growth at break-even. With eight people, two basic foragers, full food and an arrival one second away, the ninth mouth brings stores down to 114.1 after a minute.

[Mobile](../output/council/320.png) · [Desktop](../output/council/1440.png)

## Forecast contract

This is a rules-based projection. It replays the settlement step and current preservation job for 240 quarter seconds on a private branch. This includes food upkeep, reserves, housing, arrival resets, starvation pressure and clinical protection. It skips random events, trade, future purchases, workshop and other job progression and policy moves. Changing power loads can change cooling. Timing is in active simulation seconds. A low past error cannot guarantee the next result.

The live preview follows edits. At each whole active minute after establishment the simulation scores the previous prediction against actual fresh food and population, then records a new one. Deliberate rescues count as misses too. No offline ticks. Optional version 1 HumanCamp.council keeps a pending call and ten completed comparisons. Old saves start empty. Validation checks time alignment, continuity, finite nonnegative food and positive integer population. The display uses mean absolute errors in natural units and shows when evidence is unavailable. No learning, advice score, spending or delegation.

## Scripted evidence

- 64/64 unchanged-job scenarios matched end population and fresh food. There were 23 increases and eight decreases. The steady baseline got 33/64 population outcomes right with 69.25 total absolute food error (1.08 per minute on average). This checks consistency with shared rules on varied starting conditions. It does not measure generalisation to human decisions.
- In the intervention test the recorded call predicted zero fresh food. A new forager left 16.8. The preview changed immediately and the recorded miss survived a mid-minute save. The 320 and 1440 px journeys also checked a blocked farm, manual rescue, reload, scoring and releasing a worker.
- All twelve cell-to-Mars routes retained prior completion times. The last ten recorded calls per route had zero food or population error. These related routes share early history and stable late economies, so they are weak evidence about volatile play.
- Next human test should check whether players spot an unsustainable arrival and voluntarily free a worker for another project. Watch whether the distinction between recorded and live calls is clear. Human enjoyment remains unverified.
