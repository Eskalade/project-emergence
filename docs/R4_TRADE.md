# R4 trade and road freight

This slice of [transport and trade](CIVILISATION_REVIEW.md) follows [manufacturing](R3_MANUFACTURING.md). The settlement has 88 discoveries and 39 buildings. The exchange terms are tuning choices. This is an optional route with a guaranteed delivery, independent merchants and no random loss.

## Playing the route

Learn Pack Trains for 14 Knowledge after Frame Saws. Saw Lumber and build a Trading Post in City → Industry. Each post adds one load per trip, with the usual scaling prices and upkeep. In Industry → Caravan choose one load or the largest feasible shipment. One caravan travels at a time. Choose a partner before dispatch.

| Partner      | Pay per load | Receive    | Base active seconds |
| ------------ | ------------ | ---------- | ------------------- |
| Iron Ridge   | 40 Food      | 4 Iron     | 30                  |
| Kiln Woods   | 24 Stone     | 4 Charcoal | 24                  |
| Forge Valley | 12 Lumber    | 6 Steel    | 48                  |

The first two routes open with the post. Research Cartwrights for 10 Knowledge and build a Freight Cart for 6 Lumber and 2 Iron before discounts. Each adds two loads. The first also opens Forge Valley once Steel Refining is known. That route competes with construction and Machine Parts for Lumber. Kiln Woods offers a way to save Wood at the expense of road materials.

Research Road Building for 12 Knowledge after Cartwrights. Each Stone Road adds 25% of base speed to all future departures. Divide base time by the combined speed and round up to whole seconds. A road built in transit leaves the existing timer unchanged. A Trading Post is still required. Costs and upkeep scale through the normal building rules.

No automatic renewals.

This is an alternative when Charcoal is scarce or the crew is busy making parts. For 8 Iron the village can instead spend 10 Stone, 1 Charcoal and 12 worker seconds locally. Growing enough food to sustain two loads every trip takes 2.67 surplus Food per second. Try both routes before changing the rate.

## Accounting and handoff

The preview and purchase share a calculation. Keep 30 seconds of current population and building demand rounded up in fresh Food at dispatch, ignoring future harvests. Preserved food stays untouched. Later growth or staffing changes can still cause shortages. Only Iron Ridge consumes Food. The caravan requires cargo space at departure. If local production fills storage before arrival the whole cargo waits for room. Spend the imported resource or add storage. Delivery never counts as local manufacturing practice.

Schema 2 accepts an absent caravan. Version 1 always resolves to Iron Ridge. Version 2 stores the partner ID alongside paid loads and remaining active milliseconds. Preserve the fixed terms when changing prices. The trade tests cover reserve boundaries, invalid loads, held output and partial ticks. The manufacturing browser journey continues through trade and reload at 320px.

Next compare player preferences across the three routes. Check whether bulk freight leads to too much repeated dispatching. Markets, rail, waterways, route risk and automation remain proposals.
