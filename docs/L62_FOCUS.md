# L6.2 · Council attention

Owner requested longer Council playtests, less repetitive strategic choices, updated context, merge and deployment. Compare repeated manual decisions with a player-selected focus in active settlement sessions. Check attention cost, outputs, authority, saves and the published site. No automatic purchases, fuel spending or new learning permissions.

## What changed

In Chronicle, select the main action for a single decision or **Use & repeat** to take it and reserve future meetings for similar work. A five-batch order skips smaller jobs, even if they happen to offer the same benefit. Pilots remember the destination and minimum loads. Crew and robot templates stay separate. Seed banks use harvest size and preserving uses batches. A match also has to offer at least the original time or work reduction. Current eligibility, crew and storage checks still run. A repeat never starts work. Fuel conversion is always manual.

The shared 90 active seconds remain the balance limit. The closed Chronicle shows the focus and use count instead of a ticking reminder during repeats. Follow-up uses update the last decision without flooding the log. Stop immediately, or use a different available decision to replace the focus. Cancelling never refunds elapsed work or resets the wait. Repetition may help an eligible long job again after another cooldown.

## Half-hour comparisons

Configured villages had ample food, inputs and storage. The script submitted a paid order when idle and sampled every second for 1,800 seconds. Mixed orders cycled one, one, five batches. The measurements count Council actions only. Ending iron includes ordinary game events. More completed orders consume more inputs.

| Schedule | No Council | First available      | Wait for bulk        | Use & repeat       |
| -------- | ---------- | -------------------- | -------------------- | ------------------ |
| Singles  | 1,230 iron | 1,310 with 20 clicks | No bulk              | 1,310 with 1 click |
| Mixed    | 1,710 iron | 1,822 with 20 clicks | 1,894 with 17 clicks | 1,894 with 1 click |

Frequent use had a real cost in the mixed shift. Reserving meetings for bulk work gained 72 iron over first-available use. The rule removes repeated confirmation while keeping the original opportunity cost. Inspect the [phone](../output/counsel/320.png) and [desktop](../output/counsel/1440.png) controls. Human enjoyment, reaction times and sustained play in a changing economy remain unmeasured.

## Engineering

Session consent uses a symbol on HumanCamp like workshop permission. JSON round trips and worker snapshots discard consent. No save migration. The saved decision remains authoritative for recovery. Evaluate only on active settlement ticks. Leave learner gates and assisted delivery exclusions in place. Regression coverage in counsel.test.ts and heritage.spec.ts includes long sessions, minimum size, stopping, fuel exclusion, reload and clock partitioning.

Next proposed observation is whether people notice when a reserved work type goes idle and choose to redirect it.
