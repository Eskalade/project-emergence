# R7.1 · Settlement forestry

Owner brief: personalise forestry advice from active settlement history, account for competing jobs, reduce switching and test on fresh holdouts. Touch forestry, settlement, saves, Industry, tests and handoff. No deployment, staffing changes, hidden training or automatic adoption.

Before tuning, reserve 91600–91611 for original five-minute R7 seasons and 91700–91711 for additional labour stress. Training uses 71000-series practice and local observations. Develop on 92000–92011 and 92100–92111. Freeze before final inspection. Keep the R7 opponents, score, six-second decision clock, switching counter and every check in compare unchanged. Require both suites, never pool away a failure. Compare also to old R7 on identical worlds. Document failures. Previously opened worlds are regression evidence only.

## Freeze before evaluation

Two five-minute full-engine histories from recordSession, one quiet and one with three Power Plants and five sawmill jobs. Fit 24 real history replays with evenly spaced starting points and wraparound plus 12 standard and 12 interrupted practice seasons. Each additional stress world has a 32% chance per six seconds of reserving one worker, identical across controllers. For fitting only, deduct six extra points per switch, four per shortage second and the gap below 20 ending Wood. Keep prior values on ties. No change to evaluation score, opponents or rejection reasons. A switch penalty alone lost too much supply in development. Even the selected learner had a quiet Fuel ending failure in development. Keep advice manual.

Freeze all behavior now. Compare both village traces and all goals to R7, fixed and manual on each reserved suite.

## How to play

Open Industry → Coppicing → Forestry Office. Existing offices start recording on the next active tick. Previously saved practice tables stay usable. After two active minutes choose **Train from village history** for the selected objective. You can retrain after another two minutes of observations per goal. The village model replaces that goal's practice advice without enabling automation. Fixed control remains opt-in. See [phone](../output/forestry/local-320.png) and [desktop](../output/forestry/local-1440.png).

The local save keeps up to 150 six-second windows (15 active minutes), an incomplete window, total count and last fit per goal. No retroactive reconstruction, background collection or external data. Each window tracks opening stock and capacity, average potential production, fuel demand, regrowth loss, time spent on competing jobs, minimum crew available and estimated non-fuel withdrawals. Between ticks only net losses are visible. Same-tick gains can hide purchases. Queued orders are measured separately. Replays approximate the original settlement, repeating short records and moving withdrawals to window ends.

An office gives preserving, fibre and active manufacturing jobs first access to spare workers even mid-harvest. Paid cuts retain progress on a labour shortage. Without an office the original assignment order is unchanged. The history learner fits the same seven thresholds as [R7](R7_FORESTRY.md). Changing only crew availability during busy windows changed the fitted Reserve policy in the controlled test.

## Held-out results

Two reference villages recorded five active minutes each. The busy one used three Power Plants and five lumber orders, spending 60 Wood outside fuel and sharing workers for 60 seconds. The first job used the last spare hand. An arrival at 45 seconds freed another worker for subsequent jobs. Both histories were evaluated on the same 12 standard and 12 additional interrupted worlds per controller. Each number is a five-minute mean. The switch columns compare original R7 advice to history-trained advice.

| Village | Goal    | Standard switches | Interrupted switches | Standard score vs fixed | Interrupted score vs fixed |
| ------- | ------- | ----------------- | -------------------- | ----------------------- | -------------------------- |
| Quiet   | Yield   | 3.3 → 2.9         | 5.3 → 5.2            | 345.5 vs 334.7          | 321.3 vs 315.2             |
| Quiet   | Reserve | 4.4 → 3.3         | 6.1 → 5.1            | 448.2 vs 414.1          | 399.0 vs 379.6             |
| Quiet   | Fuel    | 4.4 → 2.8         | 5.8 → 4.3            | 355.8 vs 345.9          | 312.1 vs 294.5             |
| Sawmill | Yield   | 3.3 → 3.3         | 5.3 → 5.3            | 343.9 vs 334.7          | 324.4 vs 315.2             |
| Sawmill | Reserve | 4.4 → 3.5         | 6.1 → 5.4            | 448.3 vs 414.1          | 401.3 vs 379.6             |
| Sawmill | Fuel    | 4.4 → 2.8         | 5.8 → 4.8            | 355.3 vs 345.9          | 327.4 vs 294.5             |

Only Reserve passed standard checks in both villages. Both failed interrupted manual switching. Yield and Fuel missed standard score margins, and interrupted scenarios included empty endings. Quiet Fuel also lost to neutral under interruptions. Lower switching can sacrifice output or readiness. In that case R7 scored 328.8 vs 312.1 for local training. No automatic learned control. Do not infer universal benefit or enjoyment from the scripted traces.

The forestry tests exercise actual settlement histories, both comparison suites, changes in worker availability, saving and retraining. All final IDs above are now known. Reserve new holdouts before further tuning. Next proposal is to distinguish forced labour pauses from avoidable changes in the learner's observations while continuing to score every switch and preserve the existing gates.
