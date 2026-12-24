# From cell to Mars · Gameplay review and roadmap

Reviewed main fd4947c after R10. The owner approved documentation and F1. All later phases are proposals. These results describe an efficient scripted player with advance knowledge. Subjective ratings and hypotheses still need human testing.

## F1 brief

Let a player select an objective and trace production dependencies in the settlement. Persist choices locally, respect manual authority and current prices, show missing inputs and route to the relevant controls. Exercise the stalled Tracking Array, the Mars route, shared inputs, reload and mobile. Touch campaign validation, settlement projections, UI, tests and handoff. No delegated production, economic changes, new training, deployment or subsequent phase in this task.

## Evidence

The review ran 347 unit tests, 12 selected browser regressions and six browser inspections of captured saves. The route used legitimate purchases from a new cell. Active time includes 71.5 seconds in biology. Counts at Mars were 89 of 133 discoveries, 22 people, 17 stock targets, two satellites and one orbital laboratory.

| Milestone                     | Active time |
| ----------------------------- | ----------: |
| Humans                        |        1:12 |
| Village                       |        4:41 |
| Machine Parts                 |       24:04 |
| Semiconductor Fab             |       30:17 |
| Modelling                     |       36:04 |
| Industrial City               |       44:54 |
| Information Age demonstration |       53:06 |
| First satellite launch        |       56:43 |
| Lab launch                    |       59:51 |
| Lunar launch                  |     1:01:21 |
| Mars operational              |     1:05:01 |

One-second samples, excluding the last flight and direct time jumps, show the bottleneck moving from research to manufacturing.

| Phase                         | Knowledge full | Wood full | Workshop busy |
| ----------------------------- | -------------: | --------: | ------------: |
| Camp                          |             0% |       28% |            0% |
| Village to parts              |             0% |       47% |            8% |
| Early industry                |             5% |       67% |           12% |
| Scientific development        |             0% |       84% |           67% |
| Industrialisation             |            57% |       93% |          100% |
| Information                   |            35% |       95% |           99% |
| Aerospace before final flight |            48% |       98% |          100% |

At Mars Food 205, Wood 500, Stone 400, Knowledge 600, Mechanical and Electrical Power 100 each and Computing Power 150 were full. Only one Steel, one Payload and five Parts remained. Seven people had no permanent assignment, though some help with jobs. The route used eight forest deliveries, skipped the Forestry Office and never needed grid priorities.

## Findings and alternatives

- Keep biology short. Introduce memory through brief Chronicle milestones for cells, cooperation and inherited knowledge. The settlement's food, housing and staffing choices are the strongest early interactions. Early waits of 38–55 seconds could introduce observations about arrivals and shortages.
- The village takes about 19 minutes to reach Parts. Apprenticeship waited 107 seconds, Written Records 67, Pottery 54 and Hafted Tools 50. An earlier second Hearth only saved four seconds overall. Keep the technology depth and add mechanical payoffs. Consider Oral Tradition preserving observations, apprenticeship expertise, pottery and fermentation, records enabling comparisons, measurement reducing waste, mathematics forecasting and engineering specialisation.
- Manufacturing, education and power are compelling when new products open institutions. One shared workshop dominates late play. Adding zero, one, two or three Calibration Benches before aerospace yielded 11:55, 7:41, 6:25 and 6:26 respectively including construction. Surface spare labour and congestion. One satellite finished in 10:25. Removing four targets saved only 12 seconds. Removing nine brought the first launch forward but stalled the Tracking Array with zero Circuits after 240 seconds. Show missing intermediates, their sources and automation status.
- Computing has useful sinks in Designs and robots. Add forecasts, historical comparisons, industrial coordination, grid and trade planning. Diversify optional sinks through specialists, expeditions, packaging, construction, institutions and running machines. Test large gradual projects such as libraries, campuses, rail and grid networks, dams, telecoms and a space elevator. Avoid punitive upkeep.
- Fleet switching is promising. A 90-second final flight followed by a log line and speed bonus undersells Mars. Consider a survey revealing ice, minerals, solar potential, atmosphere and landing sites before colonisation.
- Desktop has a clear green theme, compact actions, nearby costs, resource groups and persistent log. At Mars the generic suggestion was Food Storage despite full food. Both event rewards were blocked by full stores. Fibre at zero capacity said Full. At 360px wide, early Industry was 3,951px tall, Information City 5,057px, orbital Industry 6,630px, final Research 4,390px and final Industry 6,552px. Manufacturing started around 1,200px down at Mars. Keep affordable text white and shortages red. Try amber for capped stock, distinct unavailable storage and positive rates in green.
- Subjective review scores out of ten were progression, depth and manufacturing 8 each, pacing, balance, trade and desktop 6 each, distinctiveness 5, mobile, policy impact and replayability 4 each. Biology scored 7, early settlement 8, village 6, manufacturing and education 8, industrial and information phases 7, aerospace 6.5. Overall impression 6.5. These are design judgments from scripted evidence.

## Roadmap

| Phase | Scope                                                                                                                                                                                                                              |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1    | Selected objectives, live missing materials and dependency navigation                                                                                                                                                              |
| F2    | Sticky compact dashboard and navigation, pinned resources/buildings, progressive Trade, Policies and Space tabs, collapsible categories, mobile panels, optional obsolete suggestions, consequential events above routine messages |
| F3    | Gradually separate metallurgy, timber, precision, education, electronics and aerospace lines with equipment, labour and energy limits                                                                                              |
| F4    | Recurring uses, projects, alternative strategies and pacing                                                                                                                                                                        |
| F5    | Technology interactions, responsive events and milestone rewards                                                                                                                                                                   |
| L1    | Shared local history, observations and economic diagnostics                                                                                                                                                                        |
| L2    | Council of Elders forecasts food and population pressure                                                                                                                                                                           |
| L3    | Artisan Guild learns production priorities against strong baselines                                                                                                                                                                |
| L4    | Explanations, comparisons, reversible delegation and override                                                                                                                                                                      |
| L5    | Merchant Guild, Forestry Office and Energy Authority                                                                                                                                                                               |
| L6    | Institutional Memory, Chronicle achievements and emergent civilisations                                                                                                                                                            |
| L7    | Optional succession, new environments and inherited experience                                                                                                                                                                     |
| X     | Surveys, lunar industry, orbital construction, autonomous probes, Mars settlement, interplanetary trade and independent institutions                                                                                               |

## A civilisation that remembers how it learned

Introduce each institution through a recurring player problem. Observe during normal play, surface a finding, offer an experiment, explain measured trade-offs and ask before delegation. Keep Manual, Observe, Advise, Delegate and Override distinct. No automatic research, construction, expansion or purchases. Show the comparison horizon, completion time, shortages, idle time and power cost. A rejected model stays advisory. Never fabricate improvement.

Start with the Artisan Guild. Record stock fractions, targets, rates, labour, power, queues, shortages, project deficits, dependencies and production times. In an isolated local worker, replay recent situations and generated variants. Test discretised Q-learning over legal choices of intermediates, final products, reserves, batch size, authorised robots, waiting or deferring to fixed rules. Reward project completion and useful progress. Penalise shortages, waste and needless changes. Enforce reserves as hard constraints. A Relay order may earn delayed credit through Circuits, Processors and Payloads. Compare against current rotation, lowest-stock, dependency-aware and fixed objective schedulers, manual and untrained controls. Freeze before fresh paired holdouts including interruptions. Preserve [forestry checks](R71_FORESTRY.md) and separately document domain metrics. Better means alone never justify live control. Forestry Reserve passed standard worlds but failed interrupted switching. Investigate forced pauses without excluding switches.

Use forecasting for the Council, historical thresholds for forestry, contextual bandits for merchant routes, observed discoveries for the Academy, constrained scheduling for energy, coordination for computing and logistics simulation for space. A forest economy could export wood for metals while a mining economy learns to import food before population growth.

Archive demonstrated outcomes, conditions and failures in the Chronicle. Let maritime, industrial, scholarly, stewardship, automated or orbital identities emerge from history. Optional successor settlements could inherit prior behaviour and experiment sooner, then re-evaluate locally in river, mountain, island, arid, forest, resource-poor or extraterrestrial settings. Keep the original playable. No mandatory reset or blanket multiplier.

## F1 implementation and handoff

After establishing a village, use **Choose goal** above the settlement tabs. Select an available building, revealed discovery, desired workshop stock or unlocked mission. The pinned information panel also offers a building or research shortcut. Replacing or clearing the one tracked goal changes no orders, staffing or purchases. An active goal supersedes generic advice while food warnings remain available.

- Buildings track the next count at current scaled prices. Research completes on discovery, missions on arrival. Stock is a live threshold that can become unmet after spending. Readiness never spends.
- Expand **Supply chain** to inspect held versus required amounts. A row includes demand from intermediate recipes as well as the final purchase. For a Tracking Array without discounts, four Relays go to construction and another two produce a missing batch of Circuits. Crediting held stock, paid output and batch surplus only once prevents double counting.
- Follow a shortage to select the product, locate a facility or open the relevant job or staffing panel. Unpaid queues provide no guaranteed output. Automation hints describe current rules. A guard or blocked queue can still delay delivery.
- The projection is a material estimate using standard manual recipes, Wood firing and current conditions. It excludes optional speed costs, robot surcharges, future competition, prerequisite construction and earlier missions. It offers no guaranteed finish time. Pre-launch conditions come from Flight Control. Flight timers use the paid save state.
- Save data is optional on HumanCamp. Keep the planner read-only. Never treat tracking as authorisation to spend, change priorities or train. Later F2 can improve browsing and navigation, and L3 can use the selected goal as an explicit training objective if approved.
