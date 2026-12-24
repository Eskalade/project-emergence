# L1 · Civilisation memory

Record bounded local observations from village play. Show persistent or repeated problems, actual production times and changes after intervention. Preserve the existing economy, saves, objectives, policy gates and active-time rules. Verify split steps, reloads, real campaign timing, mobile and desktop recovery paths. No policy activation or deployment.

## How to play

Open **Memory** beside Chronicle and the selected goal. The summary calls out immediate food and grid pressure. Other shortages need at least two samples before appearing there. Inside, each current finding points to the relevant control. No diagnostic spends anything or changes staffing or policy.

Try **Compare from now** before reassigning workers or queuing an order. Reopen Memory to compare stock, net Food, grid draw and job changes. Change the selected resource to compare another stock against the same moment. End the comparison to take a new baseline. The comparison resets on reload. Saved observations remain.

The stock chart shows amounts held, including purchases, consumption and event gains. It joins observations and the live reading. Its scale follows the highest visible stock. The fraction beside the resource shows current capacity. Goal shortages account for paid batches. A missing upstream order can appear before a missing finished product.

- Each episode is a run of consecutive samples with the same finding. The count is observational. Short interruptions between samples may be missed.
- A cleared finding had at least two hits and is absent now. Pausing starts or changing goals can also clear a finding. The panel does not infer why it cleared.
- The workshop checks one manual head per line before automatic targets. It separates guard and reserve holds from missing inputs. It skips ordinary waits behind running jobs. A pending input delivery can remove the warning before the output arrives.
- Delivery times count from payment through successful deposit, including labour and storage waits. The energy figures cover prepaid Mechanical or Electrical Power. Shared grid draw appears separately. A queued but unpaid order has no start time yet.

## Data and boundaries

Observations begin with an established settlement and use simulation time only. Up to 60 samples at ten-second boundaries and 48 recent manufacturing completions travel with the local save and export. Expired deliveries are trimmed on samples or completions. A full staged-route history with 48 deliveries used 89,840 bytes of JSON. The Chronicle remains the durable record of earned milestones.

The optional HumanCamp.memory version 1 stores stock and capacity, continuous rates, food balance, housing, labour, grid generation, draw and unmet demand, stock targets, queued products, active operator counts, waits, selected objective and unpaid material gaps. Recipe IDs identify production dependencies. Sampled rates exclude discrete rewards. Sparse stock and rate entries default to zero. New village manufacturing orders have an optional startedAt. Preserve older paid jobs without inventing delivery times. Older saves collect observations prospectively. Validate type, counts, resource and product IDs, timestamps, order, boundaries and objective eligibility on load.

The settlement engine samples after scheduling. src/engine/memory.ts bounds and validates records and groups observations. src/ui/EconomicMemory.tsx displays the report. Retain the existing workshop, objective and forestry rules. The history is observational and insufficient for exact counterfactual replay. In particular it does not store a complete state, RNG, all guard parameters or all individual user actions. It grants no new learning or spending authority.

## Playtest evidence

The twelve unseeded cell-to-Mars branches retained F5 arrival times from the same automation checkpoint. Shared workshop took 721 seconds, six lines 355, projects upfront 385, projects staged 370, staged furnaces 346 and reference tables 361.

A further branch removed the Circuits target at the automation checkpoint and tracked the Tracking Array. Sixty seconds after tracking, two Circuits were still missing. Memory identified the missing order on six consecutive samples. From that identical state, restoring the six-Circuit target led to construction after 126 seconds. A player ordering one batch in the queue reached construction after 36 seconds. The manual queue had priority over other targets. This specific result is not a general speed prediction.

Browser playtests followed an input shortage to the Char Kiln. The player prepared Charcoal and an existing target resumed, delivering six Steel in 18 working seconds. The saved record survived reload. A separate staffing comparison showed one more Forager moved net Food from −0.2 to +0.2 per second. The goal journey selected the Circuits recipe without spending until the player queued a batch.

- [Steel shortage on phone](../output/memory/stalled-320.png) and [desktop](../output/memory/stalled-1440.png)
- [After recovery on phone](../output/memory/recovered-320.png) and [desktop](../output/memory/recovered-1440.png)
- [Staffing comparison](../output/memory/staffing-360.png) and [Tracking Array](../output/memory/circuits-360.png)

## Next proposal

L2 is the Council of Elders. Compare food and population forecasts against actual observations on unseen sessions. Show the forecast horizon, uncertainty and misses before considering advisory use. Keep all worker moves manual. Ask players whether the short comparison loop is worth revisiting and whether the summary prioritises the issue they would act on.
