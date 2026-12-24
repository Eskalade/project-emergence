# F4 · Public works and mission operations

Acceptance criteria. Two optional staged investments and recurring industrial orders must compete for earned goods. Recheck costs at purchase. Preserve saves, paid work, flight rewards and the unassisted route. Compare time to Mars and activity during flights, test idle and reload behaviour and review narrow and desktop controls. No deployment.

## Playing F4

Open **Industry → Workshop → Public works** or expand the same controls in Space. Pay one stage at a time. Each stage shows the bill and current stocks. There is no deadline or upkeep. Check the charcoal shortcut before committing steel to rail construction.

| Project         | Unlock               | Three deliveries                   | Permanent result                                   | Repeatable order                                                       |
| --------------- | -------------------- | ---------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------- |
| Freight loop    | Railways             | Track, switches, depot             | One shared machine slot, still needs an operator   | Dispatch spares for two Bearings, two Machine Parts and two Briquettes |
| Control network | Programmable Control | Exchanges, servers, workshop links | One additional robot with an existing Control Room | Tune robots for two Circuits, one Design and one Relay                 |

Each service adds 50% speed to its matching staffed or robotic orders across all lines for 90 working seconds. A single clock advances once per 250 ms tick with eligible work, regardless of the number of lines. It pauses without food, operators or active work. One service at a time. End it early to switch and forfeit the balance, or let it expire and renew manually. No automatic spending.

Each paid flight allows one optional task for one Design and four Computing Power. Refine the course to shave a quarter off remaining ticks, rounded up to the next tick, or send data to supply a completed network in place of its usual materials. The second choice leaves arrival time intact. Leaving a flight alone earns its original reward.

### Mars

Survey windows open at 90, 60 and 30 seconds remaining. Shorter flights can open them early. All stay available after arrival. Scan a site once and switch freely among unlocked research programmes. Only one gives its 25% speed benefit at a time.

- Ice radar supports Briquettes, Steel and Iron.
- Mineral scanning supports Rails, Machine Parts and Bearings.
- Solar mapping supports Designs, Processors and Circuits.

The landing sites, remote data applications, production bonuses and timing are game abstractions. The findings are fictional. There is no colony simulation.

## Evidence and balance

The unseeded route starts at the cell and branches at the same automation checkpoint as F3. Times in seconds include purchases and the final flight. The two F4 routes both commission both networks, buy one freight service, start five batches of charcoal during the first satellite flight, refine the four pre-Mars flights and complete three scans before Mars arrival.

| Strategy                                                                   | First launch | Mars launch | Arrival |
| -------------------------------------------------------------------------- | -----------: | ----------: | ------: |
| Shared workshop                                                            |          217 |         625 |     715 |
| Six specialist lines                                                       |           90 |         274 |     364 |
| Lines and both projects before rocketry                                    |          150 |         329 |     419 |
| Lines and one stage of each project after each of the first three launches |           90 |         293 |     383 |

The staggered route keeps the first launch early and buys permanent infrastructure and surveys for 19 seconds beyond the specialist sprint. Commissioning everything before rocketry costs another 36 seconds. A first attempt depleted charcoal and stalled Booster production. A separate attempt to buy all stages after the first launch left too few Designs for immediate guidance. This is why the UI shows held amounts and links low fuel to Kilns. The test deliberately exercises player intervention. Waiting alone cannot replenish every input.

These results support spending during flights, with a faster path for players skipping optional projects. A short sprint underestimates any long-run return from robot capacity. Test manual renewal fatigue and low-labour choices with players before adjusting prices. F5 is proposed for technology interactions, responsive events and milestone rewards.

## Engineering

Optional HumanCamp.works version 1 and an optional orbit flight task preserve previous saves without conversion. Campaign validation checks stages, unlocks, time bounds, focus, survey windows and task eligibility. Existing backup, import and active-time rules apply. projects.ts owns offers, charges, mission actions and speed factors. settlement.ts shares machine and robot pools, advances service time and applies speed. PublicWorks.tsx presents the same state in both locations. Existing F1 objectives remain unchanged.

Regression coverage lives in projects.test.ts and manufacturingRoute.test.ts. The browser journey in projects.spec.ts builds the loop, uses data, reloads mid-flight, scans after arrival, changes focus and checks the fuel shortcut at both widths. [Phone](../output/projects/mission-320.png) and [desktop](../output/projects/mission-1440.png).
