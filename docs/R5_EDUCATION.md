# R5 education and scientific manufacturing

Branch codex/r5-education from 28dd0c2. The [education roadmap](CIVILISATION_REVIEW.md) now has 11 discoveries and eight repeatable buildings. The settlement totals 102 discoveries and 49 buildings. All fields use Knowledge. This optional branch leaves earlier Computing, trade and biology gates intact.

## From teaching to publishing

Learn Shared Teaching, Writing Materials and Scribe Training and build a Library. Research points to missing institutions once their prerequisite discoveries are known. Learn Papermaking, build a Paper Mill and manufacture 12 Paper. A School takes six Paper and unlocks Printing. Spend six more Paper on a Printing Press. These are base prices before Shared Measures. Each School opens a Study position. Printing adds 10% Study output for each School paired with a Library.

Learn Higher Learning after building a Press. Spend four Books plus Wood and Stone on a University for two Study positions, 100 Knowledge capacity and access to five independent fields. All five can eventually be learned. Research shows pairing bonuses, staffed labs and a collapsible list of acquired fields.

| Field           | Practical effect                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mathematics     | Each Library and School pair now adds 20% Study output.                                                                                                                               |
| Medicine        | Each Teaching Clinic stores 25 extra Food. Starvation pressure accumulates at 1 / (1 + 0.25 per clinic), with the time extension capped at four clinics. Food demand stays unchanged. |
| Organisation    | Each University paired with a Market adds one road load. Barge capacity stays unchanged.                                                                                              |
| Natural Science | Farmers produce 15% more when at least one worker is actually studying. Enables Peer Review.                                                                                          |
| Engineering     | Stoneworkers produce 15% more. Precision Gauges also enables manufacturing Instruments at Instrument Works.                                                                           |

Peer Review unlocks Scientific Societies. Each adds an Observer position and, when paired with a University, another 15% Study output. A Society, Engineering and Precision Gauges enable Experimental Methods. Spend three Instruments on a Laboratory plus two Books, or a Calibration Bench plus six Lumber. One batch of four Instruments cannot fund both, even with Shared Measures.

A Bench lets another spare worker join a manufacturing job. It cannot replace a facility or create labour. Each Laboratory adds one Study position and up to 0.2 base Knowledge per second, limited to one lab per available Study worker after kiln work. Computational Modelling requires a lab, Mathematics and Transistor. Running Semiconductor Fabs raise the matched lab contribution to 0.6, proportional to available power. Normal food and computing modifiers still apply.

## Workshop and saves

| Per batch        | Cost                        | Output        | Worker seconds | Optional Mechanical Power for triple speed |
| ---------------- | --------------------------- | ------------- | -------------: | -----------------------------------------: |
| Paper Mill       | 10 Wood                     | 12 Paper      |             12 |                                          4 |
| Printing Press   | 6 Paper and 2 Wood          | 4 Books       |             18 |                                          6 |
| Instrument Works | 2 Machine Parts and 1 Steel | 4 Instruments |             24 |                                          8 |

The [workshop](WORKSHOP_ORDERS.md) supports existing batch discounts, saved queues and opt-in stock rules for all three recipes. Three or more rules collapse under Manage targets. Start with targets of 12 Paper and 8 Books. Set the Paper target higher for Societies and Clinics. Leave Machine Parts for factories by keeping the Instruments reserve on. Automatic jobs still pay normal material costs and use no power.

Existing schema 2 saves default absent stocks to zero. The product registry drives storage display, construction prices, validation of paid orders, queued recipes and rule count. Institutions are permanent prerequisites on top of research requirements. Direct changes to stock never grant a discovery. No offline time, auto-building or deployment.

## Playtest evidence and limits

- [Full campaign](../src/engine/manufacturingRoute.test.ts) starts with a cell, uses legal purchases and no seeded reserves. The previous powered Fab still arrived at 1,739 settlement seconds. Seven automated targets supported the extended route. The first University arrived at 1,870 settlement seconds, Computational Modelling at 2,094. With the 71.5-second prologue those are about 32 and 36 minutes respectively. The script pursues Computing first, which is optional for most of education.
- [Matched comparison](../src/engine/education.test.ts) with spare workers and identical Paper → Books → Paper → Books queues at 30.25 seconds gave the Bench two completed printing runs versus one with the Lab. The Lab produced 6.05 more Knowledge. With one spare worker the extra Bench slot has no benefit. The reserve test also replenished 12 Paper and 8 Books from 24 Wood and stopped.
- [Browser route](../tests/e2e/education.spec.ts) uses an established settlement fixture, reloads during printing, enables three rules, inspects fields and builds both payoffs. See [phone workshop](../output/education/workshop-320.png) and [desktop research](../output/education/campus-1440.png).
- Next observe whether players discover the first Library link, understand kiln staffing and value research versus workshop throughput. The fixed scripts establish feasibility and relative pace. Enjoyment and the best long-term prices need player feedback.

## Historical framing

These gates reflect one fictional settlement's path. The five disciplines do not have a universal order. The [Robert C. Williams Museum of Papermaking](https://paper.gatech.edu/fiber-pulp) describes varied fibre sources. Wood is a simplified input. The [Library of Congress](https://www.loc.gov/exhibits/bibles/the-gutenberg-bible.html) describes a European example of reusable type. The [Royal Society](https://www.royalsociety.org/journals/publishing-activities/publishing350/history-philosophical-transactions/) documents a particular journal's role in communicating science. Institution pairings, clinic relief, power costs and production bonuses are game rules.
