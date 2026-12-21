# Workshop orders and Production Planning

The owner requested production queues, conditional manufacturing policies, a satisfying unlock, pacing checks and merge. This extends [manufacturing](R3_MANUFACTURING.md) and [trade](R4_TRADE.md). The roster now includes 91 discoveries and 41 buildings. Numbers and unlock placement are provisional.

## Playing the workshop

Use Industry → Manufacturing. Each built facility lets you plan orders even while another recipe is running. Queue up to four future orders alongside one paid job. Pick batch size and whether to spend power. Fill queue repeats that selection in every vacant slot. The displayed recipe price is per order. The workshop debits materials and any power only when each job starts. Inputs remain available for other uses until then.

Try Iron → Steel → Machine Parts with Lumber already stored. A blocked first order waits and holds up later orders and automatic rules. Follow the waiting shortcut to check its reason. Move a prerequisite first, make an immediate order when idle, or remove an unpaid item. Pause starts stops the queue and rules while paid work continues. Direct manual purchases remain available.

After making four Machine Parts and learning Precision Gauges, research Production Planning for 42 Knowledge. Select a material and expand Auto. Choose a stock threshold, optionally protect one standard batch of each input, then explicitly enable the rule. For example, maintain Steel below 30 with a reserve to leave 4 Iron and 2 Charcoal for other uses. The reserve applies to this rule only. Other rules, trade and manual purchases can still use those resources.

Rules use existing facilities, spare labour and normal costs. They start only when idle with an empty queue and stock below the threshold. Eligible materials rotate after each start. Blocked rules yield to others. Automatic orders try five batches for large deficits and otherwise use one, so the final stock can exceed the threshold by less than a batch. If the last batch cannot fit, the rule waits. Powered work and 25-batch setup savings remain active choices. Off stops future starts for one material. Rules start disabled. This is deterministic inventory control.

## Accounting and checks

Schema 2 stores an optional version 1 workshop with an ordered list of unpaid requests, unique stock rules and a pause flag. Active paid orders retain their original format. Each visible 250ms step settles work, arrivals and events before selecting at most one new order. A new job receives no work credit for the tick that paid for it. No offline execution. Old saves have no workshop plan.

The [session regression](../src/engine/tradeSession.test.ts) runs a fully researched, stocked settlement for 30 active minutes per mode. Identical prepaid trade checks every minute delivered 351 Iron Ridge loads and 219 Kiln Woods loads in each run. Two Steelworks had steady spare labour. Manual and queued orders used five batches. Automatic production had a 2,000 Steel target and protected inputs.

| Workshop control                                     | Order actions | Steel completed |
| ---------------------------------------------------- | ------------: | --------------: |
| Immediate manual orders whenever idle and affordable |            64 |           1,890 |
| Immediate manual order at minute checks              |            28 |             840 |
| Fill queue at minute checks                          |            29 |           1,890 |
| One stock rule                                       |             1 |           1,896 |

The initial queue prototype took 65 separate order actions. Filling available slots brought that below half the active baseline. Counts exclude navigation, trade and initial form entry. The six extra Steel are one standard batch. No price or work bonus is attached to automation. Automated sessions establish pacing under high supply. Next observe players with competing construction demands and limited storage, especially when a blocked priority order stops an otherwise useful stock rule.

See the [phone](../output/workshop/orders-320.png) and [desktop](../output/workshop/orders-1440.png) views. Browser coverage includes research, queue changes, pause, reload, target replenishment and disabling a rule. Engine checks exercise payment timing, rule rotation, input protection, validation and saved work.
