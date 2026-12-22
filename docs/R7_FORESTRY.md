# R7 · Forestry Office

Owner brief under [R7](CIVILISATION_REVIEW.md): add an optional village office after Coppicing, compare manual and fixed management with fitted policies, playtest and merge after CI. Scope covers settlement, saves, UI, tests and handoff. No offline play, deployment, automatic staffing or purchases.

## Protocol before trials

Train on synthetic active woodland seasons 71000–71023. Develop on 72000–72011. Reserve 83100–83111 for final paired comparisons after freezing behavior. Keep tide learning untouched. Compare a manual rhythm, a stock and demand forecast rule, untrained policy and fitted policy. Measure useful Wood, shortfall seconds, decisions changing, ready woodland time and terminal stock. Require at least 5% mean score gain over fixed and manual, improvement over neutral, at least 95% useful output, no more than two extra shortage seconds or one extra switch on average, positive ending reserves and no paired loss beyond 20%. No adoption on failure. Changing behavior after final inspection requires a fresh holdout.

## Development freeze

Initial low-pressure seasons produced zero shortages for everyone. Development now exercises 18–73 starting Wood, 0–1 fuel/s and withdrawals of 0–28 every 30s. Six-second decisions, five-minute seasons, one-second rehearsal resolution. The manual reference checks every 30s below 55. Fixed forecasts net stock through a full cut and budgets for regrowth, pressure and recent shortages. Learned and neutral use the same guard and 25 Wood hysteresis. Fit three triggers by two coordinate sweeps, using all 24 season returns per candidate. Freeze forestry.ts before viewing 83100–83111. No preselected winner.

On 72000–72011 Fuel fitted 40/90/80 vs neutral 40/40/40. Score 339.0 vs fixed 303.6 and neutral 312.1. Yield missed the margin and Reserve switched too often. Additional development blocks 72012–72059 and training 73000 showed inconsistent gains. Do not infer universal superiority.

## V1 outcome and second experiment

Initial three-trigger version. On 83100–83111 all three failed. Yield scored 319.2 against fixed 319.6, Reserve 425.2 against 410.5, Fuel 333.4 against 332.2. Reserve improved output but reduced ready time from 185 to 95.5 seconds. No live adoption. Net drift aliases high and low regrowth costs. Test an explicit regrowth cost feature and learn the continuation gap instead of imposing 25. Keep scoring, opponents, gate, seasons and manual rules unchanged. Use 48 training seasons, inspect 72000–72059 and reserve fresh 84300–84311 before opening them. This is the last experiment this pass.

Freeze v2 after development. Fuel passed 3/5 blocks. Yield missed the fixed margin, Reserve often switched too much. Seven targets include two regrowth-cost bands split at 0.3 lost Wood/s and a continuation gap. Only release passing goals.

## Playing the office

Industry → Coppicing → Open Forestry Office in an established village with a Wood Camp and Coppicing. Pay 20 Wood and 16 Knowledge once. Starts manual. Half cuts use 6 worker-seconds for 10 Wood and 12s regrowth. Full cuts use 12 for 20 and 24s. Original manual batches of 100 and 500 remain. Enable fixed explicitly, change goals to pause or take manual control. A started job finishes normally. The office never hires, buys, researches or assigns workers. No second cut until recovery. If storage fills, finished Wood waits for room.

[Phone](../output/forestry/office-320.png) · [Desktop](../output/forestry/office-1440.png)

Train once per goal on demand. The local episodic policy search tries alternative thresholds over the same 48 five-minute seasons (71000–71047), keeps the best mean whole-season return for each parameter and repeats. It fits growing, steady and stressed stock triggers for light and heavy regrowth losses plus an extra allowance for continuing a cut sequence. The learned table starts neutral. Changing training worlds changes the fitted Fuel table. Space, crew, recovery, food, recent empty stores, net harvest viability and emergency half cuts are authored constraints or signals. Steam automation contributes to supply but only staffed output slows during recovery.

The version 1 optional office saves the objective, fixed toggle, last cut, shortage window and fitted tables. Training is a bounded synchronous button action. No offline training or save migration. Rehearsals are deterministic synthetic seasons shared across villages. Recommendations react to current village conditions. They do not fit the player's personal history. Scores cannot activate a model from imported data.

## Final paired trials

The rehearsal estimates usable Wood as demand served plus closing minus opening stock. Add a bonus for seconds neither working nor regrowing (Yield 0.22, Reserve 0.08, Fuel 0.32) and for Reserve add 0.45 per second at 50+ Wood. Subtract one per switch and two per unmet-demand second (six for Fuel). Ready time is a proxy for woodland rest. No permanent ecological damage is simulated. Shortage includes unfilled simulated orders. Compare scores only within a goal.

| Goal    | Manual | Fixed | Neutral | Learned | Wood fixed → learned | Short seconds | Ready seconds | Switches fixed → learned |
| ------- | -----: | ----: | ------: | ------: | -------------------- | ------------- | ------------- | ------------------------ |
| Yield   |  317.2 | 324.3 |   324.0 |   332.8 | 291.4 → 307.7        | 0.3 → 0.1     | 172.5 → 130.8 | 4.5 → 3.5                |
| Reserve |  390.3 | 398.8 |   381.7 |   423.6 | 283.0 → 311.6        | 0.3 → 0.1     | 194.5 → 109.3 | 3.6 → 4.5                |
| Fuel    |  331.7 | 337.3 |   345.5 |   349.9 | 269.7 → 297.5        | 0.8 → 0.1     | 233.0 → 175.3 | 2.4 → 3.2                |

84300–84311 are now known. Yield missed the 5% margin against both baselines. Fuel missed it against fixed. Reserve passed on score but exceeded manual switching (4.5 vs 2.8). All remain advisory. No learned takeover or reversion path ships for failed candidates. The untrained Fuel policy already avoids many shortages. Credit only the additional improvement over neutral to training.

A full-engine ten-minute stress script with five Power Plants and 10 Wood requested every 30s missed three withdrawals with the manual rhythm. Fixed and a scripted player following advice missed none. Fixed ended with 37.2 Wood and 107 ready seconds, advice with 84 and 22. This illustrates the risk of tying up spare workers. These are scripted comparisons, not human enjoyment data.

Reproduce with the forestry unit suite and coppicing browser spec. Next experiment should model competing workshop labour and learn a steadier Reserve policy. Reserve new evaluation worlds before tuning. Require successful evidence, context checks, explicit adoption, pause and reversion before enabling learned automation. R8 power remains a separate proposal.
