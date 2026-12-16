# D49 research: differentiation, events and AI-assisted development

D50: the [remembering-village review](REMEMBERING_VILLAGE.md) extends the pinned Evolve inspection to count-based prices, storage/building upgrades and cross-branch technologies, with original adaptations. It adds historical sources and explicitly distinguishes regional evidence, abstracts, game dependencies and provisional balance. The owner accepts the mastery/uncertainty lens and expanding technology direction; enjoyment still requires playtests.

16 December 2026. Evidence informs prototypes; it does not prove that a proposed mechanic is fun. Current implementation and future proposals are separated in [LIVING_SETTLEMENT](LIVING_SETTLEMENT.md).

## What the evidence supports

[Playing to Wait (CHI2018)](https://research.monash.edu/en/publications/playing-to-wait-a-taxonomy-of-idle-games/) examines66 idle games and frames a shift from immediate play toward planning. The abstract was available through the search index; direct page opening failed. It supports examining attention and planning, not a particular optimal wait length.

[Mastering uncertainty (2022)](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.924953/full) is explicitly a hypothesis/theory paper. Its idle-game discussion argues that unexpectedly faster progress and newly useful abilities can be pleasurable. This motivates occasional understandable capability jumps; it is not experimental proof that random rewards or exponential scaling automatically improve our game.

[This Evolve player discussion](https://www.reddit.com/r/incremental_games/comments/1jfdjvu/i_really_want_to_get_into_evolve_idle_but_its/) includes both appreciation of strategic depth and frustration with slow/repeated activity and unclear progress. Participants also disagree about caps and automation. It is a self-selected opinion sample, not a representative survey. Our response is clear storage feedback, meaningful optional choices and visible milestones, preserving the owner's manual economy/no-mandatory-prestige direction.

[Game Developer's summary of Matthias Worch's GDC talk](https://www.gamedeveloper.com/design/video-designing-your-game-to-offer-meaningful-choices) highlights agency and meaningful choice. We read the written summary, not the full talk. Our concrete inference: offer opportunities with readable different outcomes, rather than only surprise stock changes. The extra choices must earn their UI space.

A newer idle-engagement dissertation surfaced in search, but its page was bot-blocked. No detailed findings from it are claimed. Irrelevant news/search matches were excluded.

## Evolve implementation actually inspected

Pinned source3436358dcd03d9f9e071d51ea071e0a78c0322e4, the same upstream head as the previous review. Reading these files is code research; the local implementation is original and imports no MPL-2.0 source.

| Source                                                                                                                                    | Observed pattern                                                                                                                 | Adaptation                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| [events.js, early definitions](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/events.js#L13-L85) | Content entries have requirements/type/effect; early examples include resource gains, inspiration and losses                     | A small typed pool of context-relevant gains and optional trade-offs; no random deaths or building destruction          |
| [events.js eventList](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/events.js#L1110-L1195)      | Filters resource/tech/race/trait/condition and excludes the last same-type event                                                 | Gate by available jobs/buildings and avoid immediate repeats                                                            |
| [main.js scheduler](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/main.js#L12721-L12759)        | Separate major/minor checks, changing countdown odds, effect application and queued messages                                     | Explicit saved active-time intervals/RNG, bounded history, nonmodal pending choices                                     |
| [tech.js early entries](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/tech.js#L18-L120)         | Typed-looking content structure of prerequisites, grants, dynamic costs and explicit payment; some tech reveals new resources/UI | Future practical discoveries should open capabilities and interactions with visible payment, not just a stat multiplier |

The takeaway is a system of relevant content and clear progression. We do not claim Evolve's entire event/technology balance was audited, or that the observed source is byte-identical to its deployed release.

## AI development repositories researched and used

Actual metadata at review: [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)15,693 stars; [ForgeSkills](https://github.com/sekaikx/ForgeSkills)41; [Unity ML-Agents](https://github.com/Unity-Technologies/ml-agents)19,953. The first and third have substantial reach; ForgeSkills is a smaller relevant testing reference. Popularity is not a quality gate.

Pinned skill/LICENCE review and selected project-local adaptations are in [AI_WORKFLOW](AI_WORKFLOW.md). Applied here: pure accounting before UI checks; exact payment/cap boundaries; genuine before/input/after browser transitions; isolated saves; repeated-action/reload tests; whole phone viewport inspection and alternate routes. No upstream scripts/packages were executed or installed. ML-Agents is Unity-focused and was not adopted as a dependency; our existing TypeScript/React engine and strict learning evaluation remain the foundation.

## Proposed signature

A civilisation that remembers what it experienced: event choices feed future practical projects, technologies change rules and interactions, and later learning policies adapt bounded work to real changing conditions. This is a design hypothesis to prototype and playtest, not a claim of uniqueness across every incremental game or a finished mechanic. The current six-event package provides a small foundation. Historical technology research is an explicit next task; the examples in LIVING_SETTLEMENT are candidate game branches, not asserted historical sequences.
