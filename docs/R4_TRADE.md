# R4 first trade route

The first slice of [transport and trade](CIVILISATION_REVIEW.md) follows [manufacturing](R3_MANUFACTURING.md). The settlement has 86 discoveries and 37 buildings. The exchange terms are tuning choices. This is an optional route with a guaranteed delivery, independent merchants and no random loss.

## Playing the route

Learn Pack Trains for 32 Knowledge after Frame Saws. Saw Lumber and build a Trading Post in City → Industry. Each post adds one load per trip, with the usual scaling prices and upkeep. In Industry → Caravan choose one load or the largest feasible shipment. Each load trades 40 fresh Food for 4 Iron. One caravan travels at a time for 30 active seconds. No automatic renewals.

This is an alternative when Charcoal is scarce or the crew is busy making parts. For 8 Iron the village can instead spend 10 Stone, 1 Charcoal and 12 worker seconds locally. Growing enough food to sustain two loads every trip takes 2.67 surplus Food per second. Try both routes before changing the rate.

## Accounting and handoff

The preview and purchase share a calculation. Keep 30 seconds of current population and building demand rounded up in fresh Food at dispatch, ignoring future harvests. Preserved food stays untouched. Later growth or staffing changes can still cause shortages. The caravan requires Iron space at departure. If local production fills storage before arrival the whole cargo waits for room. Spend Iron or add storage. Delivery never counts as local manufacturing practice.

Schema 2 accepts an absent caravan. Version 1 saves paid loads and remaining active milliseconds. Preserve the fixed terms when changing prices. The trade tests cover reserve boundaries, invalid loads, held output and partial ticks. The manufacturing browser journey continues through trade and reload at 320px.

Next playtest the value of a second post against expanding local smelting. Consider competing destinations or slower bulk freight only after that comparison. Transport networks and reliability mechanics remain proposals.
