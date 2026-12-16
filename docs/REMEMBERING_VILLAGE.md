# D50: an expanding civilisation that remembers

D52 continues the experience-led identity through the [textile chain](TEXTILE_CHAIN.md): actual Yarn/Cloth work reveals techniques and recorded active work context persists. These are practical discovery mechanics; the human adaptive learner remains future work, as STATUS makes explicit.

D51 follows this D50 slice with [nearby costs](NEARBY_COSTS.md) and [kiln construction](KILN_CONSTRUCTION.md): actual fired-brick experience reveals Masonry, and labour can be redirected between research and manufacturing. Preserve this file as the D50 contract/evidence; the current roster now extends beyond its fifteen techniques.

## Task brief

Task: replace arbitrary economic building limits with sustainable incremental growth, add connected practical village technologies, and preserve a factual record of learning.
Backlog ref: human-era content expansion after S1–S6 / D49.
Approved by: owner direction in D50: repeatable structures, deep specific technologies, the civilisation that remembers how it learned, continued content/refinement.
Acceptance: fourth and later Hearths/Workshops/Granaries/Wood Camps are purchasable; storage can finance its own expansion; technologies have tested production/storage/cross-job effects and explicit prerequisites; discovery records survive reload/export and cannot grant duplicate benefits; old saves/models survive unchanged on load; opening and alternate village routes work in Chromium; context stays current.
Out of scope: later eras in this slice, human policy training, new dependencies, offline rewards, prestige or deployment.
Touch points: typed settlement content, pure settlement economy, optional validated campaign discovery records, compact inspector and memory journal, unit/browser tests and context.
Branch: codex/remembering-village, isolated from main29edb33.

## Confirmed direction and implementation boundary

Economic buildings have no authored count limit. Costs, staffing and storage govern expansion. Only the Meeting Hall remains a singular milestone. JavaScript safe-number limits remain protective accounting boundaries, not a three-building game design. Current technology content is finite; this slice does not claim an infinite tree or infinite numerical representation.

Humanity remains the main game. Specific connected technologies should create capability jumps, cross-system uses and choices. Preserve manual construction, research and jobs. The owner accepts the uncertainty/mastery theory as a design lens; it is not empirical proof of fun. Record actual learning context without inventing past experiences or forcing irreversible specialisation.

Implementation selected for this slice: repeatable economic buildings, Storeyards and Archives; fifteen new village techniques in tools, fibre/containers, farming/construction and shared knowledge. New research follows the established village, preserving the compact opening. Storage expands geometrically faster than Storeyard prices so growth cannot hit an artificial self-storage wall. Exact coefficients are provisional playtest values.

## Research and roadmap

Evidence, historical qualifications, concrete effects and measured checks will be added before handoff. Later branches include preservation/smoking, textiles/looms, water management, woodland renewal, transport, fuel preparation, ceramics, ores/smelting/alloys/casting, exchange/weights and specialist institutions. These are a content roadmap, not already implemented systems or a universal historical chronology.

## Implemented economy and technology contract

All economic buildings repeat, including Hearths, Wood Camps, Granaries and Workshops. Meeting Hall is a singular village milestone, not a repeatable producer. Hearth prices use8×1.6^count (ceil):8,13,21,33,53,84…; each opens one Observer slot and adds25 Knowledge storage after the first. A Workshop opens one Study slot per copy. Extra Wood Camps add10% of the first camp’s improved Woodcutter base per copy; Granaries add180 Food capacity each. Workers still need manual assignment and food.

Food Storage also reveals a Storeyard:12 Wood/4 Stone, prices×1.3 per copy, material storage×1.6 per copy. Unlike a fixed storage increment behind exponentially rising prices, this can finance its own expansion at later counts. Tally Keeping reveals Archives:30 Wood/15 Stone, ordinary1.15 price growth, +50 Knowledge capacity each. Neither gives free Knowledge or labour. Numeric safety remains finite and rejects purchases beyond safe accounting limits; true arbitrary-precision infinity is not implemented.

New village research costs290 Knowledge total, in addition to the original30. Exact costs and balance are provisional. Existing opening discoveries and their production gates remain intact. Five initial post-village options lead to cross-branch dependencies; the compact UI shows only available research, grouped by branch. Science notes and learning context are optional inspector details.

| Branch     | Technique (Knowledge)    | Prerequisites after village      | Actual effect                                           |
| ---------- | ------------------------ | -------------------------------- | ------------------------------------------------------- |
| Tools      | Flint Flaking (6)        | Stoneworking                     | Foragers×2                                              |
| Tools      | Hafted Tools (16)        | Flint Flaking + Twisted Cordage  | Stoneworkers×2                                          |
| Tools      | Timber Joinery (20)      | Hafted Tools                     | All Shelters house4 rather than2                        |
| Food       | Seed Selection (10)      | Cultivation                      | Farmers×2                                               |
| Food       | Irrigation Channels (32) | Seed Selection + Pottery Vessels | Farmers×1.5 while a productive Stoneworker is assigned  |
| Containers | Twisted Cordage (8)      | Toolmaking                       | Woodcutters×1.25                                        |
| Containers | Basketry (12)            | Twisted Cordage                  | All Wood/Stone storage×2                                |
| Containers | Clay Preparation (12)    | Stoneworking                     | All Wood/Stone storage×1.25                             |
| Containers | Controlled Firing (18)   | Clay Preparation                 | Study output×1.25                                       |
| Containers | Pottery Vessels (24)     | Controlled Firing                | Granary contribution×2, Wood/Stone storage×2            |
| Knowledge  | Shared Teaching (8)      | Cooperation                      | Observer output×1.5                                     |
| Knowledge  | Tally Keeping (16)       | Shared Teaching                  | Archives                                                |
| Knowledge  | Shared Measures (28)     | Tally Keeping + Basketry         | New building prices×0.8 before rounding                 |
| Knowledge  | Written Records (48)     | Tally Keeping + Pottery Vessels  | Archive contribution×2, Study output×1.5                |
| Knowledge  | Apprenticeship (32)      | Shared Teaching + Hafted Tools   | Observers×2 while a productive Study worker is assigned |

The multipliers stack; specialist output is throttled by actual food fulfillment. Irrigation maintenance has no automatic worker transfer or extra resource payment. Building improvements apply to existing holdings without granting people or resource stock. Imported over-cap stocks remain preserved.

## First memory feature

Optional schema2 `human.discoveryRecord` maps a stable discovery ID to active simulation time, population and productive job counts at purchase. Discoveries already completed in an older save gain no invented record. It is factual provenance, not learned behaviour, a reward currency, experience points or an irreversible specialisation. The canonical validator rejects malformed/future-time/overassigned/undiscovered records; export, import and reload retain valid records exactly. Failed/repeated purchases cannot rewrite memories or charge twice. Event-log rollover does not remove them.

The collapsed “How we learned” journal and optional inspector show these snapshots. Later measured policy experiments can use richer actual trial observations; this metadata alone is not sufficient training data and no human learner is claimed here. Preserve the biological model and its unchanged adoption checks.

## Evolve system review and original adaptation

Read immutable upstream commit3436358dcd03d9f9e071d51ea071e0a78c0322e4 (MPL-2.0), beyond the earlier event review:

- [Cost calculation](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/functions.js#L776-L838): count-based exponential prices, with traits/research modifying growth. Our original implementation keeps a small pure price function and a visible material-efficiency upgrade.
- [Sheds](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/actions.js#L2104-L2175), [Lumber Yards/Sawmills](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/actions.js#L2506-L2585), [Libraries](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/actions.js#L3748-L3810): structures link storage, worker productivity, research and later materials; depth comes from interactions and repeated construction, not an arbitrary three-copy ceiling.
- [Storage research](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/tech.js#L2362-L2435) changes capabilities/material requirements of the existing building family. [Wheel/Wagon](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/tech.js#L139-L180) and [Carpentry](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/tech.js#L1384-L1424) demonstrate cross-branch prerequisites and explicit payment. Our typed dependencies and retroactive improvements use original content, coefficients and code.

This is a targeted system inspection, not a complete balance audit or claim that every Evolve producer scales identically. No upstream source code/assets have been copied.

## Historical sources and limits

- [Smithsonian: early stone tools](https://humanorigins.si.edu/evidence/behavior/stone-tools/early-stone-age-tools): cores, hammerstones and sharp flakes support the cutting mechanism, not our2× balance coefficient.
- [NOAA: rope making](https://www.noaa.gov/office-education/outreach-communication/hands-on-science-activities/tying-science-to-history): opposing twists and friction explain cordage. [Smithsonian carrying/storing](https://humanorigins.si.edu/evidence/behavior/carrying-storing) describes fibre containers and early pottery; organic evidence is incomplete.
- [British Museum research abstract](https://britishmuseum.iro.bl.uk/entities/publication/cbc5fb5d-f446-454c-823c-a0f81d6708aa), Dolbunova et al.,2022: hunter-gatherer pottery and cultural transmission challenge a universal farming-before-pottery tree. Abstract read, not the full article. The village gate is gameplay sequencing, not chronology.
- [Ashmolean firing processes](https://islamicceramics.ashmolean.org/Technology/firing.htm): firing transforms clay; fuel/loading/temperature matter. We model no separate clay/fuel chain yet. The Study bonus is an explicitly fictional abstraction of practical experimentation.
- [Crop domestication review](https://pubmed.ncbi.nlm.nih.gov/22889076/) examines diverse crop traits and origins; [wild-wheat domestication abstract](https://pubmed.ncbi.nlm.nih.gov/16574859/) supports a protracted process. Abstracts only; no universal timetable or instant real-world doubling is asserted.
- [Met: origins of writing](https://www.metmuseum.org/it/essays/the-origins-of-writing) connects early Mesopotamian economic recording to tablets. This is regional evidence, not a claim that all complex societies require writing. [Competing accounting-history discussion](https://mprl-series.mpg.de/studies/1/10/index.html) cautions against treating every token as a proven direct precursor. Tallying and writing remain distinct here.
- [Topoi water-management research](https://publications.topoi.org/project/a-3-6/) discusses historical irrigation evidence. Our single Stoneworker maintenance condition, housing efficiencies, universal measures discount and apprenticeship multiplier are designed simplifications, not measured archaeological effects.

## Expansion roadmap, not shipped promises

The owner wants breadth and long-term growth. Keep one connected, tested content slice per PR rather than treating this finite village as the finished game. Research regional variation and chronology for each future slice; retain alternatives rather than requiring one universal ladder.

| Proposed family           | Specific steps to investigate                                                              | Distinct play opportunity                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Food preservation         | Drying → smoking → sealed storage → salting → fermentation                                 | Preserve seasonal surplus; trade fuel/labour for reserve reliability      |
| Fibre crafts              | Fibre processing → spinning → weaving → looms → sails                                      | Containers, clothing, transport and workshop specialisation               |
| Water and farming         | Digging implements → channels → drainage → rotation → animal traction                      | Maintenance jobs, terrain advantages and crop choices                     |
| Woodlands                 | Selective harvest → coppicing → managed stands → charcoal burning                          | Present output versus future supply; candidate delayed-learning task      |
| Earth and construction    | Tempering clay → kilns → bricks → mortar → structural arches                               | Capacity and building material substitution                               |
| Counting and institutions | Tallies → shared measures → account tablets → instruction texts → libraries                | Shared methods, retained trial evidence, bounded policy comparisons       |
| Transport and exchange    | Carrying frames → sledges → roads → wheels/carts → boats → markets                         | Material delivery, routes and logistics rather than extra free output     |
| Metals                    | Ore recognition → roasting → smelting → casting → copper working → alloying → iron → steel | Fuel/process/tool loops and meaningful substitution                       |
| Power                     | Levers → pulleys → waterwheels → wind power → steam → electrical grids                     | Reconfigure production chains and release labour                          |
| Science                   | Controlled comparisons → instruments → laboratories → reproducible methods                 | Make community memory useful evidence, not just another prestige currency |

These are candidates, not verified worldwide chronology or an approved separate resource/terrain/season framework. Do not add tiny toll upgrades merely to lengthen the list. Prefer upgrades that change what the player can do, then several useful reasons to build more of the affected structures.

## Measured verification

Final local full check passes177 unit tests plus formatting/lint/strict types/build. Full Chromium51/51 passes in31.5s against the production build on isolated4182. Evidence is in output/remembering-village: two real control-driven routes from a documented10-person village checkpoint, all fifteen payments/memories, expanded buildings, accurate upgraded effects, reload/export, science notes and320/390px layouts. They finish the new techniques in325/315 active seconds with maximum scripted action gaps55/80 seconds; these are not fresh-start durations or human enjoyment findings. Existing fresh openings still reach village at275/200 human seconds after71.5 origins seconds. Later balance and breadth remain work.

The first browser pass exposed ambiguous test selectors and a real lost click: a shorter hover/focus inspector reduced document height and moved a scrolled building target between pointer press/release. Unpinned settlement inspectors now retain a consistent280px height with internal scrolling; deliberately pinned notes can expand. Both technology routes exercise the corrected interaction. Exact source/test CI and merge outcome belong in the PR and git history. Deployment is not authorised.
