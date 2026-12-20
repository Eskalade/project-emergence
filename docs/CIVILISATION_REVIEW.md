# Civilisation review and R roadmap

Review baseline: main c1964b5 (#48). Owner requested documentation and a start on improvements. R1 is the first implementation package. Later mechanics, numbers and ordering are proposals. Keep existing saves, manual spending and staffing, visible active time only, optional policies, no forced reset and no deployment.

## Verdict and evidence

Keep expanding civilisation. First make the existing branches depend on one another. The baseline has 30 building definitions and 80 discoveries. The short origins, village, farming, preservation, fibre, writing, architecture, metallurgy, coppicing, steam, electricity and computing are present. Some are capability upgrades rather than material economies. Human policy learning, trade and space remain future work. The biological experiment is separate.

The reviewer's subjective scores out of ten were concept and potential 9, foundation, opening and technology variety 8, aesthetics 7, strategy, scaling and identity 6, late UI and engagement 5. These are design impressions, not user research. Production build, 271 unit and 65 Chromium tests passed. Scripted origins took 71.5 active seconds, followed by 200 seconds to Meeting Hall on the knowledge route or 275 on the food route. No uninterrupted fresh-to-Fab timing or enjoyment measurement yet.

## R1 findings and acceptance

- **Blocked progression.** Fab costs 40 Concrete (32 with Shared Measures). Mixer and Cement Kiln increased capacity only. All preceding buildings and discoveries plus five minutes gave 0/1567.5. Injecting 40 enabled purchase. The Computing browser test supplied 80. Require a zero-Concrete route through actual production and purchase. Reuse Lime, Stone and fuel in a paid player action. Preserve imported stock and refuse excess output without charging.
- **Double labour.** One spare worker made 10 Fibre and preserved 10 Food in the same six seconds. Include Coppicing. Audit Study jobs after withdrawing staff or adding kilns. Each worker may serve one activity per step. Preserve paid work through pauses and reloads.
- **Fuel rounding.** 0.00001 Wood ran a plant for a whole quarter second and produced 0.25 power. Limit generation, automation and bonuses by paid input, including shared Wood and low grid stock.
- **Descriptions.** Explain that silicon is a prerequisite, electricity is consumed and cement is an intermediate. Avoid promising stock flows for capability-only metals or plaster. Give Lime a use. Check nearby prices and rate displays.
- **Handoff.** STATUS and BACKLOG stopped at D51. Steam and Computing specs describe earlier proposals. Six open PRs at review cover alternative textiles, paid metals, bronze, crop rotation, irrigation and leaning season. Compare against main before integration. Do not blindly merge overlapping work.

## R2 interface brief

The desktop hierarchy, nearby cost cards and dark palette are worth keeping. At Computing the long worker and recipe stack pushes purchasing below the fold. On phones resources alone can fill the first screen. The header still says Human camp and Your village. Dropdown colours clash, and log space could show the next useful milestone.

Desktop sketch for an established settlement:

    EMERGENCE          Industrial Age            People 124/138
    Essentials         City Research Industry   Next milestone
    Food   840 +14/s   Housing                  National grid 2/5
    Wood  1240  +8/s   [House 24] [Flats 4]     Event log
    Materials ▸        Production               Electric Motors
    Power  18/24       [Mill 8] [Quarry 12]     Harvest +140 Food
                       Workers 121 · 3 free

- Reveal City, Research, Industry, Population, Society, Expeditions and Space only when useful. Put batches in Industry with paid inputs, time, crew, pause reason and ready state. Keep active jobs, shortages and available workers visible across tabs.
- Collapsible Essentials, Materials, Manufactured goods, Reserves, Energy, Research and Advanced resources. Pin urgent rows. Keep actual net rates, explicit Full, time to afford and capacity blockers distinct. Compact buttons show name/count, white or red affordability plus accessible text, nearby cost and effect on hover/focus, deliberate touch inspection. Preserve single-tap actions and keyboard access. Theme native controls.
- Derive Camp → Village → Town → City → Industrial City → Modern City → Civilisation → Spacefaring Civilisation from durable milestones. Avoid double rewards on old saves. Let the event log filter production noise and show an optional objective.
- At 320, 390 and 1440 px test deep and new saves, focus order, zoom, touch, no sideways overflow, no layout jump, no lost production on tab change. Measure scroll and taps from a shortage to its remedy before and after. Keep the opening compact.

## Content sequence after repairs

1. **R3 manufacturing.** Extend lime/fuel to cement, stone to concrete, ore and charcoal to iron, processed carbon to steel, powered wood to lumber, steel and power to machine parts. Add a stock only when it has a recurring use. Test prices, labour, storage, manual fallback and backward compatibility. Consolidate duplicated batch rules incrementally.
2. **R4 transport and trade.** Pack animals, sledges, carts, roads, bridges, rivers, sailing, weights, coinage, warehouses, canals, rail, steamships and containers. Trading posts, markets, caravan stations, harbours and freight depots buy access to partners. Export surplus food for scarce metals subject to capacity and reliability. Preview domestic reserves before agreeing to exports.
3. **R5 education.** Link oral tradition and writing to libraries, schools, universities, scientific societies, labs and computation. Retain common Knowledge with engineering, mathematics, medicine, natural science and organisation capabilities. Printing could make libraries amplify schools.
4. **R6 memory.** A chronicle records causes and consequences. Repeated shortages reveal reserve planning, sustained surpluses reveal specialisation, blackouts suggest storage, woodland recovery suggests forestry. Offer alternative paths to avoid rewarding intentional failure or permanently locking content. Mix ambient merchant, deposit, harvest and craft events with occasional river-course decisions (farmland, watermill or wetland) and rare trade, library, pollution, grid and orbital milestones. Avoid mandatory interruptions.
5. **R7 Forestry Office.** Establish manual and strong fixed baselines with delayed woodland recovery first. Observe stocks, fuel demand, labour, recovery and recent shortages. Choose bounded harvest, wait, reduce or rest actions. Let the player select sustainable yield, reserve or fuel objectives. Compare output, shortfalls, switching and woodland health on frozen fresh holdouts. Require reliable gains before opt-in adoption, pause and reversion. Retain D35 safeguards. Later candidates include farming, grid, transport, research, emergency and mission planning.
6. **R8 power.** Expand fuel processing, machine tools, precision parts, railways, factories and mass production. Allocate electricity to motors, homes, refrigeration, industry and labs. Provide priority controls and brownout recovery. Give old investments fresh uses through watermills, mechanical saws, reinforced housing and electric workshops.
7. **R9 information.** Telegraph, electronics, computing, design automation and conditional rules. Give research acceleration useful downstream spending.
8. **R10 aerospace.** Satellites, orbital infrastructure and missions once industrial logistics are fun. Research regional histories before presenting any proposed chain as historical fact.

## Incremental design checks

Keep a useful short action, medium project and long ambition visible. Preserve recoverable scarcity and manual control. Uncapped repeatables need compounding upgrades, storage, discounts and sinks. A base 10 building at 1.15 growth reaches roughly 10 million by copy 100. Check payback at 1, 10, 25, 50 and 100. Revalue earlier buildings and give players competing uses for labour, materials and power.

Consider counting for bulk purchases, records for histories, administration for queues, shared measures for discounts, logistics for batch repeats, bureaucracy for staffing presets, scheduling for production orders and computing for conditional rules. Keep accessibility and essential information available immediately. Hundreds of technologies are a possible scale, never a quota.

Add a fresh-to-latest automated player using legal actions. Report elapsed active time, longest no-choice interval, cap occupancy, repeat clicks, skipped tech, obsolete buildings and alternative routes. Validate reachable producers and prerequisite graphs, conserve labour and inputs, then inspect actual screens. A seeded late checkpoint tests local mechanics only.

References: [Evolve actions and queues](https://github.com/pmotschmann/Evolve/blob/master/src/actions.js#L6408-L6455), [prior source review](EVOLVE_UI_REVIEW.md), [idle cost curves](https://www.kongregate.com/blog/the-math-of-idle-games-part-i), [reviewed engineering and game testing sources](AI_WORKFLOW.md), [industrial proposals](INDUSTRY_ARC.md), [learning evidence](LEARNING_RESULTS.md).
