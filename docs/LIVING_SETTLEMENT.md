# D49: a settlement with experiences

D50 supersedes this historical D49 package’s three-Hearth limit and proposal-only identity. The owner confirms deep repeatable construction and the civilisation that remembers how it learned. Read [current expansion](REMEMBERING_VILLAGE.md) for the implemented continuation; keep this file as D49 evidence.

Owner feedback: the game feels good to play. They want clearer storage caps, fewer early Knowledge frustrations, occasional varied events, stronger differentiation from Evolve and future technologies with meaningful interactions and finer historical detail. This package implements the concrete storage/Hearth/event changes. The larger identity and technology branches below remain proposals.

## Implemented first slice

- Full Food/Wood/Stone/Knowledge stocks show a red **Full** label directly in the dashboard. A resource that is full but being consumed retains its negative rate alongside Full. Zero production at full storage is explained, rather than looking like a broken economy. Old over-cap holdings remain intact.
- Hearths cost8,20,50 Wood (2.5× scaling), with a maximum of three new purchases in this slice. Each opens one Observer slot; nothing produces without assigned labour and food. Knowledge storage grows50→75→100. One Hearth's old yields/cap stay unchanged; other building price growth stays1.15. Existing higher counts/stocks are preserved. Expanding storage without staffing more Observers is valid. More production alone would fill the stock sooner; more useful Knowledge spending belongs to the future technology tree.
- Six original settlement events: a berry patch (+12 Food), fallen timber (+8 Wood), river stones (+4 Stone), an evening insight (+2 Knowledge), a passing maker, and a neighbour gathering. Jobs/buildings gate relevance. Automatic rewards use remaining storage, and logs report actual added amounts, including a full-storage explanation if none fit.
- Passing maker:8 Food for8 Wood or3 Knowledge. Neighbour gathering:20 Food for12 Wood or4 Knowledge. Choices show actual capped rewards and full costs, allow free decline, and have no deadline. Wholly overflowing or unaffordable choices cannot spend resources. The camp continues to work. One pending choice is retained while automatic events can continue; no modal or growing queue.

These are prototype coefficients, not proven balance. This is six varied starter events, not a claim of more total content than Evolve.

## Timing, accounting and saves

Optional schema2 worldEvents stores version1, an explicit uint32 RNG, remaining active milliseconds, last event, sequence token, pending choice and resolved counts. Missing metadata remains valid and is initialised only through actual simulation. The first draw follows90 active seconds; subsequent intervals are seeded60–100 seconds in250ms steps. The fixed initial seed makes identical play reproducible; different eligibility/staffing changes the available pool. Immediate repeats are excluded when alternatives exist. No hidden/closed/chapter-inactive progress or RNG draws occur. Existing browser ownership, protected originals, backups/reset/export/import and biological models remain separate.

The generator is an original simple deterministic LCG, not copied Evolve code. Whole fixed steps determine both production and events; frame partition/save-resume invariants are tested. Pending tokens remain valid across later automatic draws, but cannot claim a different or already-resolved opportunity. History stays bounded to60 entries. Rewards never count as produced Food/Stone, so a gift cannot fabricate cumulative research prerequisites.

Dashboard rates describe ongoing work and demand, excluding discrete windfalls or explicit choice payments. Those changes are recorded in the event log. Full stocks still consume/limit production under the original rules. Research, construction and worker allocation remain player actions; no event chooses research or buys buildings. Bad event metadata fails canonical validation non-destructively.

## Distinguishing direction — proposed

**A civilisation shaped by what it has experienced.** Give the player a history that changes useful options, while preserving the manual economy and visible causal rules. The current event record is only groundwork; it does not yet grant traditions or human learning.

1. **Events with a second life.** Shared meals can lead to seasonal gatherings, exchanged techniques to visiting artisans, mapped floods to irrigation projects. Each should have an immediate comprehensible effect and later optional consequences. Core research must remain reachable without a lucky event.
2. **Local practices rather than a prestige currency pile.** A settlement can develop river farming, woodland management or craft exchange through chosen projects and experiences. Give each a strength, opportunity cost and cross-system interaction. Do not turn this into hidden permanent bonuses for clicking every prompt.
3. **Technologies that change decisions.** Include strong readable numerical payoffs, plus tools that alter storage, labour, conversion recipes, event options and risk. Reveal a few relevant choices at a time. Extra historical steps must each teach a technique and open a useful capability.
4. **Living institutions later.** Once there are real changing conditions (such as seasonal supply or harvest/regrowth choices), a bounded delegated team can learn timing/reserves from experience. Construction and research stay manual. Use competent fixed baselines, isolated rehearsals, fresh holdouts and the existing strict safety/adoption standard. Do not graft the tidal model onto humans or describe the current event system as RL.
5. **Visible history of capability.** Short event records and a compact optional settlement chronicle can show why the community is different. Major milestones should have a visible effect instead of adding more default prose.

This is the recommended identity, not an implemented claim or permission to build every branch now.

## Future technology research brief — owner requested

Research more specific intermediate techniques before the next technology implementation. Each entry needs museum/academic sources, approximate region/date ranges and uncertainty, material prerequisites, what prior technique it improves, a plain science note, and its concrete gameplay effect. Distinguish a game dependency from an established historical dependency. Different cultures used different sequences and alternatives; do not present one universal ladder or imply every invention happened once.

The following are illustrative candidate game branches and payoffs, **not verified historical chronology**:

| Candidate technique / branch to research         | Possible meaningful gameplay effect                                                                                                                     |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stone-tool refinement and specialised cutting    | A strong Forager output step (potentially2×), keeping foraging a viable alternative to intensive farming; exact material/period needs research          |
| Cordage, weaving and baskets                     | Hauling/storage capability and new gathering-event options; relevant food/wood jobs can interact                                                        |
| Drying racks, smoking and preservation           | A practical way to turn abundant food into a lasting reserve or support a journey, with fuel/labour trade-offs                                          |
| Clay preparation, pottery and firing             | Better containers/storage, new preservation methods and fuel-demanding production choices                                                               |
| Cultivation techniques and irrigation            | Farming efficiency or reliability under distinct conditions; river knowledge can open a project rather than merely boost all output                     |
| Woodland management and regrowth practices       | Harvest now versus sustain future supply, creating a delayed planning problem suitable for later policies                                               |
| Counting, records and writing systems            | Knowledge capacity and organisation, plus better visibility/persistence of observations; do not assume writing is prerequisite to every complex society |
| Transport aids and construction techniques       | Change material delivery or heavy-building economics, and interact with terrain/settlement layout if those systems are later approved                   |
| Fuel preparation, smelting, alloying and casting | Distinct material/process chains and tool uses rather than a single Metalworking multiplier                                                             |

Keep room for optional alternatives and strong milestone upgrades. Do not create ten tiny research tolls where one meaningful discovery would do. No new resource chain, season, permanent tradition, technology or human learner is shipped in this package.

## Evidence and next gate

Code and browser results are recorded in STATUS/PR. New checks cover seeded timing, save/load/frame equivalence, eligibility/repetition, caps, productive staffing, payments, repeated clicks, hidden/chapter pauses and malformed metadata. Disposable browser saves only. Research/provenance is in [DESIGN_RESEARCH](DESIGN_RESEARCH.md) and [AI_WORKFLOW](AI_WORKFLOW.md). Next: owner playtest of Full labels, extra Hearths and events, then a separately scoped, sourced technology slice. No Pages deployment is authorised by this package.

CI follow-up: the initial study-first route used a platform-dependent unpinned hover assumption after Workshop moved into Built. It now explicitly pins the owned Workshop and checks its heading plus the unchanged disabled/no-price assertions. The full49/49 browser rerun passed in30.0s. No application rule changed for that correction; see STATUS/PR for final CI.
