# R8 · Industrialisation and power

Owner request under [R8](CIVILISATION_REVIEW.md). Connect processing, precision work, rail and electric mass production to the existing village. Preserve saves, paid orders, manual work and fixed controls. Verify resource conservation, priority and recovery, connected progression, phone and desktop. Merge on green CI. No deployment.

## Playing the expansion

The 11 new discoveries add nine repeatable buildings and four workshop products. Existing queues, powered starts and stock targets work with the new recipes. Costs, service rates and the industrial timescale are game rules. They do not model real energy conversion or a single historical order.

| Route                                                           | Decision and payoff                                                                                                                        |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Mechanical Saws                                                 | Combine a Sawmill with Machine Tools for 1.5× sawing, or 2× with the Chronicle Watermill.                                                  |
| Precision Turning                                               | After Precision Gauges, convert 2 Machine Parts and 1 Steel into 6 Bearings at a Machine Shop.                                             |
| Fuel Compaction                                                 | Spend 2 Charcoal at a Fuel Press for 8 Briquettes. Choose electricity or expedited land freight.                                           |
| Factory System                                                  | Production Planning and Precision Turning unlock Factories. Each adds one Motor slot and 25% base speed on 5× and 25× orders.              |
| Electric Drives                                                 | Use 2 Bearings, 2 Parts and 2 Iron to make 3 Motors. Fit Motor Halls, Cold Stores or Assembly Lines.                                       |
| Rail Rolling and Freight Railways                               | Steam and Steel lead to Rolling Mills. Convert 4 Steel and 2 Lumber to 8 Rails. Road Building and Precision Turning open Freight Stations. |
| Mass Production                                                 | Rails and Motors equip Assembly Lines that speed up ongoing orders. Ordinary work continues through outages.                               |
| Urban Wiring, Mechanical Refrigeration and Electric Instruments | Add Reinforced Apartments, Cold Stores and a power option for staffed Laboratories.                                                        |

Each Freight Station adds four loads and one unit of base speed alongside carts and roads. Express doubles land speed for 2 Briquettes per trip paid at departure. Three trips cost 6. The quoted travel time rounds up to a whole second. Already paid trip times, prices, cargo and barge routes remain intact. Stations abstract track, engines and rolling stock on the existing land lane.

## Grid dispatch

[Phone](../output/industry/dispatch-320.png) · [Desktop](../output/industry/dispatch-1440.png)

Industry shows Grid dispatch once an Auxiliary Generator or an eligible service exists. The optional version 1 grid defaults to no enabled loads and no backup. Click a service to enable or disconnect it. Use ↑ to give it first priority among services. The panel shows supply, draw, storage, time to depletion and per-service power delivered/requested. An enabled backup consumes up to 0.2 Briquettes/s per generator for 2 Electrical/s until the battery is full and demand is met.

Fabs keep their existing opening-stock draw. Reserve the next step of Fab demand from incoming supply before allocating the rest in order. The last served circuit can run partially. Lower priorities recover automatically. Fuel and grid allocation advance only during active simulation.

| Service       |            Electrical/s | Benefit                                                                       |
| ------------- | ----------------------: | ----------------------------------------------------------------------------- |
| Industry      |      1 per working line | +100% workshop speed per line, multiplicative with bulk and mechanical boosts |
| Motors        |            0.5 per hall | +1 Mechanical/s until the store fills                                         |
| Refrigeration |  0.5 per occupied store | Reduce food demand by 20% for up to 10 people per store                       |
| Homes         | 0.25 per occupied block | +50% output for up to two Observers per block                                 |
| Laboratories  |     0.5 per staffed lab | +0.5 Knowledge/s per lab before modifiers                                     |

Apartments retain ten housing and Cold Stores retain 60 Food capacity without power. Brownouts affect benefits only. No new forestry adoption or automatic staffing.

## Playtest

The unseeded manufacturing route starts from the first cell. The first attempt depleted Charcoal before a Rolling Mill. A Kiln Woods shipment plus a local burn allowed steel, fuel and parts to share supply. Added a charcoal sourcing hint. With Mechanical Saws, settlement time reached modelling at 2092s, Factory at 2264s, Freight Station at 2520s and the last new building at 2622s. The expansion took 530s on this route, within a provisional ten-minute regression budget after modelling. This is a scripted route, not an estimate for a new player. The branches can start earlier.

Two ten-minute sessions collected Lumber and Knowledge every second with the same eight-Lumber target and one Power Plant. Industry first yielded 595 Lumber and 420.125 Knowledge. Labs first yielded 563 Lumber and 566 Knowledge. Event gains are included. The advantage depends on upstream supply. Check whether players actively reprioritise after building a second plant.

Regression tests cover fractional fuel, Fab recovery, idle motors, paid trade, automatic orders, caps, legacy saves and reload mid-dispatch. Chromium exercises a brownout, priorities, express shipment, motor production, backup recovery and reload. Enjoyment still needs human feedback. Next proposal is [R9 information](CIVILISATION_REVIEW.md).
