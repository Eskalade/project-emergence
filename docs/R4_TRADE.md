# R4 markets, trade and river freight

This slice of [transport and trade](CIVILISATION_REVIEW.md) follows [manufacturing](R3_MANUFACTURING.md). The settlement has 90 discoveries and 41 buildings. The exchange terms are tuning choices. This is an optional route with a guaranteed delivery, independent merchants and no random loss.

## Playing the route

Learn Pack Trains for 14 Knowledge after Frame Saws. Saw Lumber and build a Trading Post in City → Industry. Each post adds one load per trip, with the usual scaling prices and upkeep. In Industry → Caravan choose one load or the largest feasible shipment. One caravan travels at a time. Choose a partner before dispatch.

| Partner      | Pay per load | Receive    | Base active seconds |
| ------------ | ------------ | ---------- | ------------------- |
| Iron Ridge   | 40 Food      | 4 Iron     | 30                  |
| Kiln Woods   | 24 Stone     | 4 Charcoal | 24                  |
| Forge Valley | 12 Lumber    | 6 Steel    | 48                  |

The first two routes open with the post. Research Cartwrights for 10 Knowledge and build a Freight Cart for 6 Lumber and 2 Iron before discounts. Each adds two loads. The first also opens Forge Valley once Steel Refining is known. That route competes with construction and Machine Parts for Lumber. Kiln Woods offers a way to save Wood at the expense of road materials.

Research Road Building for 12 Knowledge after Cartwrights. Each Stone Road adds 25% of base speed to future caravan departures. Divide base time by the combined speed and round up to whole seconds. A road built in transit leaves the existing timer unchanged. A Trading Post is still required. Costs and upkeep scale through the normal building rules.

No automatic renewals.

This is an alternative when Charcoal is scarce or the crew is busy making parts. For 8 Iron the village can instead spend 10 Stone, 1 Charcoal and 12 worker seconds locally. Growing enough food to sustain two loads every trip takes 2.67 surplus Food per second. Try both routes before changing the rate.

## Markets and relationships

Unload one shipment to reveal Market Days (16 Knowledge). A Market costs 18 Wood and 12 Stone before discounts. Each partner remembers delivered loads separately, including loads delivered before the building opens. Only shipments completed since this update count. Older saves have no reliable lifetime delivery ledger.

| Standing  | Loads delivered | Iron Ridge Food | Kiln Woods Stone | Forge Valley Lumber |
| --------- | --------------: | --------------: | ---------------: | ------------------: |
| New       |               0 |              40 |               24 |                  12 |
| Trusted   |               3 |              37 |               22 |                  11 |
| Preferred |               8 |              34 |               20 |                  10 |

A Market activates better terms. Every Market adds one load per trip for Trusted and Preferred partners. Prices stop improving at Preferred. Repeated buildings expand capacity without compounding discounts. Bulk orders count every load to avoid encouraging single-load clicks. No decay or penalty for trying another partner.

## River shipping

After Market Days and deliveries to two distinct partners, learn River Navigation (22 Knowledge). A River Dock costs 12 Wood, 8 Lumber and 2 Iron before discounts and supports four additional loads. A Trading Post and Market are required to ship. One shared river connects the same partners. Forge Valley still needs a cart and Steel Refining.

Dispatch at least two loads per barge. Water trips take 45, 36 or 72 active seconds respectively. Roads only speed up caravans. Use the river for bulk replenishment while a caravan visits a different partner. Each lane reserves one merchant until unloaded. Both use the same storage checks and Food floor.

Balance example: a first dock can send 96 Stone for 16 Charcoal in 36 seconds while a one-road caravan brings back 4 Iron in 24 seconds. Local charcoal costs 24 Wood and 120 worker seconds for the same quantity across four batches. The river saves labour at a substantial Stone cost. Even Preferred steel consumes 10 Lumber per load, more than one standard saw batch. These are tuning assumptions. Compare the opportunity cost of those materials with local production in player sessions.

## Accounting and handoff

The preview and purchase share a calculation. Keep 30 seconds of current population and building demand rounded up in fresh Food at dispatch, ignoring future harvests. Preserved food stays untouched. Later growth or staffing changes can still cause shortages. Only Iron Ridge consumes Food. The caravan requires cargo space at departure. If local production fills storage before arrival the whole cargo waits for room. Spend the imported resource or add storage. Delivery never counts as local manufacturing practice.

Schema 2 accepts absent caravan, barge and deliveries fields. Single barge trips use version 2. Both lanes use version 3 for prepaid orders. Credit the partner once at unload, including after waiting for space. Version 1 always resolves to Iron Ridge. Version 2 stores the partner ID alongside paid loads and remaining active milliseconds. Preserve the fixed terms when changing prices. The trade tests cover reserve boundaries, invalid loads, held output and partial ticks. The manufacturing browser journey continues through trade and reload at 320px.

## Prepaid freight and pacing

Trusted and Preferred merchants accept a finite three-trip order on either lane. The extra button appears when the largest affordable three-trip shipment moves more than a single dispatch. It shows total price, total cargo, remaining export stock and scheduled duration. The whole payment, reserve and total storage check happen on confirmation. Each arrival unloads its share and earns credit separately. If storage fills, the following leg waits until unloading succeeds. No renewals, refunds or additional debits. A later discount affects the next order. Version 3 stores per-trip loads, remaining legs, original trip duration and current time left. Versions 1 and 2 still finish as singles.

### Thirty-minute trade playtest

The scripted [session test](../src/engine/tradeSession.test.ts) compares identical late-game fixtures, each with every discovery enabled, twelve residents, two road segments, a cart, a dock, a market and ample storage. Caravans import Iron and barges import Charcoal. A test driver attempts paid five-batch Steel orders every idle second to isolate dispatch frequency. Only the trade check interval varies. Each check chooses maximum loads and uses prepayment when available in the second run.

| Trade check interval | Single dispatches | With prepayment | Single Steel output | With prepayment |
| -------------------- | ----------------: | --------------: | ------------------: | --------------: |
| 1 second             |               140 |              49 |                1950 |            1950 |
| 60 seconds           |                60 |              46 |                 690 |            1890 |
| 120 seconds          |                30 |              30 |                 330 |            1020 |

No sampled Food shortages. At one-second checks both runs delivered 359 Ridge loads and 249 Woods loads. Distinct seconds requiring dispatch fell from 130 to 48. Base prices, rewards and travel speed remain unchanged. This is a high-supply stress test. Checking trade once per minute still assumes frequent manufacturing input. Next observe a player with tight storage and competing construction goals, especially whether they want smaller prepaid quantities or clearer limits when a contract is unavailable.
