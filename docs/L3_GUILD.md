# L3 · Artisan Guild

Owner requested L3 in the gameplay roadmap. Build a local, opt-in manufacturing experiment in the Workshop. Use real recipes, retained L1 observations, current staff and the tracked project. Learn both run sizes and priority strategies. Show the first legal order and comparison evidence. Preserve manual queues, guards, saves and active time. Delegation belongs to L4.

## Evaluation contract

Before evaluating freeze the fitted values. Compare capped mean time to supply a project over 300 active seconds with rotation, lowest stock, dependency first, objective first, a setup-aware scheduler, manual singles and untrained dispatch. Include completion counts, shortage waits, idle time, order changes and power. A blocked or unfinished run costs the full horizon. Report ties and losses. Test paired interruptions. Development seeds below 100000, final independent seeds 641900 through 641995 with and without interruption. No adoption or deployment. Run engine, campaign and browser checks. Use a fresh set after further tuning.

## How to play

After Production Planning, track a stock, building or launch goal with a manufacturing shortfall. Open Industry → Workshop → Artisan Guild, finish outstanding orders and choose Train Guild. Inspect selects the product and batch. Use the separate power button for ⚡. Rehearsing or inspecting never starts a job. Compare trials to see time, waits for inputs, idle time, switches, power and surplus. A reserve, an unfinished line, a queue or missing operators can prevent a suggestion. Rehearse again when the economy changes. Training stops when the page hides. Results live in the panel, with no save migration or offline work.

[Mobile](../output/guild/320.png) · [Desktop](../output/guild/1440.png)

## What learns

- A dedicated local worker builds an isolated, single-line rehearsal from the tracked direct costs, recursive recipe deficits, stock, storage, current crew, food fulfilment, workshop speeds, power, rule order and reserves. It reuses the latest twelve L1 snapshots when staffed conditions allow (idle, unpaused, no queue, nonnegative food balance) and prior matching single-run delivery times where available. Historical inputs use today's goal and facilities. Twenty synthetic variants perturb speeds and supply rates. No settlement writes.
- This is two-stage tabular reinforcement learning with exhaustive simulated actions. Discretise goal products, remaining runs, setup ratios, mechanical power and legal openings. Try a legal single or five-run opening, with or without prepaid mechanical power. Only existing robotic rules permit robot costs. Respect per-recipe guards and reserves. After the opening, test continuation rules for final goods, upstream dependencies, short jobs or extra inputs for bulk, with different batching thresholds and optional power banking.
- Terminal reward gives 100 for completion or up to 20 for partial progress, minus elapsed seconds, 0.05 per idle second, 0.25 per surplus batch, 0.1 per switch and 0.1 per shortage wait. Estimate continuation values by sample means. Back up the best continuation value to each opening and choose the highest. An intermediate can therefore win on later completion. Unseen states fall back to setup-aware dependencies. Waiting is forced when blocked. This is a small finite-horizon model with a second decision fixed for the remaining run.
- Freeze before 24 fresh local speed and supply variants, half interrupted. Guild leads requires finishing the current projection and all trials, beating the fastest fixed strategy by more than 0.1s and avoiding extra power, waits or more than 0.01s extra idle. Otherwise show the fixed plan and the learned alternative. Switches and excess remain visible. This is a recommendation filter only. Separate L4 safety work remains necessary.

## Frozen comparison

Initial development lost to dependency-first (110.8 vs 109.5 seconds). Improved unseen-state fallback, continuation choices, targeted bulk and power banking. Strengthened controls with setup-aware, power banking and bulk planning. Froze before the declared holdout. Train on 3,200 generated workshops, then test 96 new starts for Machine Parts, Rails, Bearings and Books twice. A paired interruption pauses work for 15s and halves later background supply. All completed within 300s. These figures are rehearsal seconds, rounded.

| Schedule       | Normal | Interrupted |
| -------------- | -----: | ----------: |
| Guild          |  93.88 |      108.88 |
| Setup aware    |  95.73 |      110.73 |
| Dependencies   |  97.37 |      112.37 |
| Bank power     |  99.06 |      114.27 |
| Bulk plan      | 100.12 |      115.27 |
| Untrained      | 106.84 |      121.84 |
| Objective      | 108.08 |      123.08 |
| Manual singles | 108.08 |      123.08 |
| Lowest stock   | 108.25 |      123.25 |
| Rotation       | 108.88 |      123.88 |

Each condition had 26 wins, 60 ties within 0.01s and 10 losses versus setup aware. Worst loss 11.29s. Thirteen starts used the unseen-state fallback. The Guild used 8.60 vs 8.44 power, switched 2.47 vs 2.20 times and overproduced 0.29 vs 0.25 batches. Mean idle was equal at 0.42s normally and 15.42s interrupted. Both had 0.08 and 0.18 shortage waits respectively. The roughly 1.9% normal time advantage is modest. No delegation.

## Actual settlement checks

- Played all schedules in the real quarter-second engine for a 24 Bearings example. The trained opening saved power on Lumber for Parts and Bearings. Guild finished in 86s, bulk plan 87s and rotation 90s. Browser journeys at 320 and 1440 px trained in the worker, checked costs remained untouched and manually started Lumber.
- Separately used the player-sized fit in 24 new camps (782041–782064) and executed each sequence through real purchases. Raw learned paths averaged 85.40s, setup aware 91.59s and rotation 104.08s. Displayed plans averaged 86.67s. All 24 displayed plans were fixed because the best rule can vary per settlement. Nineteen matched within 0.1s in rehearsal, three faster candidates used extra power. The Bearings demonstration is a development example, not representative of win frequency.
- Rotation is a goal-filtered round-robin simulation with access to power. Manual singles is scripted. Neither represents measured human play. Rehearsals omit live parallel competition, future grid changes, random events, higher batch sizes and autonomous purchases. They use fixed rates, five-second shortage retries, approximate powered timings and pooled prepaid power units. The initial tests do not establish long-chain space or robot performance. No change to forestry or its gates.
- All listed seeds are spent. Before L4 use new paired volatile workloads with sustained concurrent demand and test switching, cost and tail losses. Ask players whether seeing an equal-time plan or saving power helps them decide. Human enjoyment remains open.
