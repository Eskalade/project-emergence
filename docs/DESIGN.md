# Project Emergence — game design

Date: 13 December 2026. Working description, not a final game title.
Status: planning baseline for review. The private Eskalade/project-emergence repository exists and access is verified. This documentation setup does not implement the game or install external skills.

## 1. Confirmed direction

The user wants a desktop-browser incremental game inspired by Evolve Idle's breadth and resource management, with its own mechanics and identity. Play should combine active sessions and useful idle progress. The player buys structures, manages resources and retains strategic control. Progress begins with a cell and eventually reaches civilisation, advanced technology and space. Complexity should accumulate gradually and support many policies, policy upgrades and additional effects. Ready-made policy cards with adjustable priorities are accepted; optional conditional rules can arrive later. Limited adaptive learning is welcome if strategic control stays with the player. Mandatory prestige is unwanted. Mastery, delegation and breakthroughs are approved for further proposal development, not yet as final mechanics.

Science should inform the game, with restrained fiction and understandable explanations. The user supplies direction and playtest feedback; AI handles research, engineering and implementation. Multiple sessions and potentially multiple independent AI agents must be supported. The user wants selected strong coding practices and Hermes GitHub instructions, with review before employing the concrete setup.

### Confirmed follow-up decisions

- Full civilisation development and eventual space progression are core scope, not optional additions. The cell-to-colony prototype is only an implementation milestone.
- Setbacks may temporarily reduce efficiency or stall growth; ordinary offline absence should not destroy achievements.
- Repository visibility: PRIVATE. Repository creation is authorised now; do not request that permission again. Name confirmed: project-emergence under account Eskalade. The private repository exists; creation is complete.
- Creating the repository does not approve every proposed mechanic, dependency or external skill installation.

## 2. Game promise

Build a living economy, improve how it responds to its environment, and carry its accumulated capabilities from microbial life into a spacefaring civilisation.

Policies influence a substantial economy. They do not replace purchasing structures, allocating workers, prioritising research or choosing expansion targets. The central decision is what to invest in now, and how to organise the resulting capabilities.

Three interacting forms of progression:

1. Physical capacity: population, biological structures, buildings, infrastructure and territory.
2. Knowledge: discoveries, capabilities and policy upgrades.
3. Organisation: better allocation, coordination, automation and adaptive responses.

## 3. Core play loop and player authority

Inspect production and constraints → choose a project or purchase → configure allocation and policies → observe results → invest the surplus → pursue a breakthrough or new frontier.

The player explicitly controls construction, major research, permanent specialisations, expansion and breakthrough activation. Automation purchases only from an authorised queue or budget. Policy changes that affect an important tradeoff are visible and reversible where possible.

The population may adapt within declared limits: for example, choosing between already discovered foraging sites. It cannot spend reserved construction resources, choose an irreversible branch, colonise a world or rewrite the player's priorities without authorisation.

Distinguish three mechanisms in the implementation and writing:

- Fixed rules: deterministic conditional behaviour selected by the player.
- Adaptive allocation: estimated returns guide a bounded allocation decision.
- Reinforcement learning: actions update learned values from experienced rewards, potentially including delayed outcomes.

Do not describe all automation as RL. The first playable slice should prove fixed policies and resource decisions first. A subsequent small experiment can compare a simple adaptive allocator against fixed allocation. An algorithm whose reward depends only on the immediate choice is closer to a bandit than a full sequential RL system. No external language-model calls are proposed for ordinary gameplay.

## 4. Proposed opening economy

Provisional resource design; specific biology needs research before implementation.

| Element       | Role                                                             | Main decision                                    |
| ------------- | ---------------------------------------------------------------- | ------------------------------------------------ |
| Nutrients     | Material feedstock for growth and conversion                     | Consume now or reserve for development           |
| Usable energy | Operating budget with ongoing production and upkeep              | Reproduce, explore, maintain or store            |
| Biomass       | Built biological material                                        | Expand capacity or specialise                    |
| Insight       | Explicit game abstraction earned from discoveries and milestones | Unlock a capability or policy refinement         |
| Population    | Productive capacity with upkeep                                  | Allocate among growth, gathering and exploration |

Start with fewer visible quantities; introduce the full set only when each has a purpose. Energy labels and units change appropriately by era; ATP is not a universal civilisation currency. Insight is not presented as a literal molecule or proof of microbial consciousness.

Early purchasable structures may include nutrient-processing capacity, energy reserves, protective matrix and specialised colony clusters. These are the early equivalents of buildings, not literal factories inside an isolated cell. Later societies gain workshops, farms, research facilities, power systems and transport infrastructure.

Every purchase explains cost, expected effect, upkeep, prerequisites and the limiting input. Production displays gross income, consumption and net change. Show time-to-afford when rates are sufficiently stable and mark estimates when conditions fluctuate.

### Approved presentation and pacing

Use a compact scientific dashboard with readable resource columns, building lists, research navigation and restrained animations. The completed biological opening should reach the first settlement in under one hour of ordinary mixed active/idle play. This is a gameplay target, not a real evolutionary timescale. Players who step away or experiment may take longer.

Policies should be numerous, including configurable behaviours, passive improvements and upgrades with additional effects. Do not impose a tiny active-policy deck as the game's central restriction. Use sensible defaults, categories and progressive disclosure to keep a large catalogue manageable.

## 5. Policy progression: breadth with meaningful upgrades

Proposed content scale: 12 base policies in the first playable slice, with 2 subsequent upgrades each: 36 total progression nodes including the base unlocks. These are content targets, not delivery promises. Expand only after the first subset is fun. Longer-term, 8–10 families with multiple era-specific branches can support well over 100 authored unlocks without displaying them all at once.

| Family      | Example progression                                                      | Strategic character                |
| ----------- | ------------------------------------------------------------------------ | ---------------------------------- |
| Acquisition | Opportunistic gathering → selective uptake → coordinated resource search | Output and input efficiency        |
| Reserves    | Emergency storage → reserve thresholds → predictive provisioning         | Stability and delayed investment   |
| Expansion   | Rapid reproduction → resource-aware reproduction → specialised growth    | Speed versus sustainability        |
| Exploration | Local search → scouting allocation → knowledge-guided exploration        | Discovery versus immediate returns |
| Protection  | Repair priority → stress response → coordinated resilience               | Upkeep versus tolerance            |
| Cooperation | Resource sharing → division of labour → distributed coordination         | Synergies and coordination costs   |
| Learning    | Outcome tracking → context-sensitive preferences → knowledge transfer    | Adaptability and information costs |
| Industry    | Production targets → bottleneck response → integrated logistics          | Throughput and supply reliability  |
| Research    | Focused inquiry → parallel experiments → cross-disciplinary synthesis    | Specialisation versus breadth      |
| Frontier    | Survey protocols → settlement support → autonomous local administration  | Reach and local flexibility        |

Example branch, with all numbers deliberately left unbalanced:

- Reserve Management I: maintain a player-selected reserve before discretionary reproduction.
- Reserve Management II: adjust the reserve target to recent consumption.
- Reserve Management III: choose a specialisation: lean reserves for faster reinvestment, or larger buffers for difficult habitats.
- Later synergy: an exploration policy consumes a protected expedition allowance rather than draining survival reserves.

Upgrade vocabulary: numerical improvement, extra condition, additional effect, synergy, new mode, specialisation and automation. Mix these. Do not fill the tree with repeated percentage upgrades or make every node a complicated exception.

Unlocking and operating are separate. Knowledge unlocks a policy permanently. Operating it may require population, energy or coordination capacity. More advanced policies are not automatically better in every environment. Introduce coordination limits only when choices justify them; do not impose arbitrary slots that prevent obvious basic behaviour.

The UI shows why a policy triggered, what it affected, its cost, and which priority wins when rules conflict. Policy presets are reversible. Permanent specialisations require an explicit preview. Potential respec cost should be mild enough to encourage experimentation; exact rules remain unapproved.

## 6. First-session experience

These are proposed pacing targets for testing, not measured durations.

| Time                | Experience                                                           | Design question                                                                |
| ------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 0–5 minutes         | First useful purchase, growing colony, clear next objective          | Can the player explain why output rises?                                       |
| 5–15 minutes        | Gathering versus reserves; first policy effect                       | Does the policy change a decision?                                             |
| 15–30 minutes       | New habitat and second viable growth approach                        | Can the player identify a different strategy?                                  |
| 30–under 60 minutes | Complete biological breakthroughs and establish the first settlement | Does the transition preserve earlier choices and open civilisation management? |
| Later sessions      | Specialisation, linked economies and new frontiers                   | Does scale increase without repetitive work?                                   |

An example decision: nutrient intake is strong but energy conversion is limiting. The player can purchase conversion capacity, select more efficient allocation, or postpone reproduction while building reserves. Exploration could reveal a habitat where a different build pays off. Each route should be intelligible and viable under some conditions.

The initial slice ends at one satisfying breakthrough and a preview of further development. It does not attempt to deliver all eras. The eventual game is intended to sustain a long campaign; exact days-to-space is still open. Do not rush the full cell-to-space arc into a single sitting merely to showcase content.

## 7. Progress without resets

Proposed breakthrough pattern:

1. Build the required capability and infrastructure.
2. Demonstrate a comprehensible achievement, such as sustaining a specialised colony.
3. Commit resources to a breakthrough project.
4. Unlock a new production method, organisational ability or frontier.
5. Retain existing assets, knowledge and history.

Avoid requiring a single hidden optimal build or maintaining perfection for hours. Projects should have clear prerequisites and, where appropriate, alternate ways to qualify.

Mastery enables delegation. A mature subsystem can operate under a trusted policy preset while the player addresses a larger system. The player can reopen and retune it. Hiding its UI does not silently replace its simulation with a permanent fixed bonus. If later aggregation is needed for performance, specify and test the economic approximation and its limits.

Frontiers create new local challenges while the established economy continues supporting them. A new habitat or planet must add conditions and opportunities, not merely repeat the same purchase list at larger prices.

The source of dramatic acceleration is capability: new conversion routes, specialisation, new resource access, productive reinvestment and better coordination. We must tune costs around these unlocks rather than create a reset-shaped wall and remove the reset button.

## 8. Growth, active play and idle play

Population can grow approximately exponentially under abundant resources, then slow as food, energy or habitat capacity becomes limiting. Buildings expand throughput, policies improve utilisation, and breakthroughs change constraints. This is a gameplay model, not a claim to faithfully simulate an ecosystem.

Keep units explicit. Balance in terms of time-to-goal and meaningful choices, not just magnitude of numbers. Stacking order is documented; multiplicative effects have sources and intentional bounds. Avoid hidden runaway loops and avoid soft caps that are unexplained to the player.

Active play: configure a build, inspect a bottleneck, fund an experiment, choose research, purchase infrastructure or explore. Avoid compulsory rapid clicking and fleeting rewards that make ordinary idle play feel wrong.

Idle play: execute approved queues, gather resources and continue bounded adaptation. Present an understandable return summary with changes, completed goals and bottlenecks. Ordinary absence should not erase achievements. Unattended scarcity should throttle optional consumption or pause expansion before causing cascading collapse. Optional challenge modes can be considered later.

Offline duration cap and catch-up method remain open. Research and test long gaps before promising unlimited simulation. Economy and unlock results should be consistent between foreground and offline calculation within documented tolerances.

## 9. Science and fiction workflow

For each major content group, produce a research note before implementation: real mechanism, sources, evidence confidence, simplified model, fictional extension and proposed gameplay effect. Wikipedia is useful for orientation; substantiate central claims using relevant textbook sections, original research or authoritative technical sources. Do not claim a whole book was read when only sections were inspected.

Microbial sensing, metabolism, cooperation and adaptation are early research priorities. Later work includes ecology, nervous systems, institutions, energy, manufacturing, computation, propulsion and planetary environments. Do not assume evolution inevitably produces intelligence or space travel: the game follows one designed fictional lineage.

A discovery journal can label established science, simplified simulation and speculation. All explanatory prose should be original. Reuse of code, art or text requires an explicit provenance and licence review; inspiration does not require copying Evolve's implementation or progression tree.

## 10. Proposed engineering approach

Approved technical direction: TypeScript in strict mode, React for the interface, Vite for development/builds, Vitest for engine tests and Playwright for browser workflows. These tools are approved but not installed dependencies. Verify compatible supported versions at setup, pin the selected versions and commit the lockfile. Hosting choice follows later approval.

Start as a client-side game with local saves and manual export/import. Accounts, multiplayer and cloud saving are outside the first slice. The game should be playable without API keys or a server-based AI service.

Architecture:

- Engine: explicit state transitions, resource accounting, policy execution and progression; no interface dependency.
- Content: typed resource, building, policy, research and breakthrough definitions with stable IDs.
- Save boundary: schema versions, validation, migrations and recovery backups.
- Interface: purchases, allocation, policy cards, progression, logs and readable explanations.
- Simulation tools: seeded scenarios and accelerated balance runs using the same engine.

Seed randomness and store its state. Use a logical simulation clock, not animation frames, for economy progression. Validate elapsed time and prevent negative or repeated offline payouts. Avoid simultaneous writes from multiple tabs. Do not save on every animation frame. Handle corrupted imports without overwriting the current valid save.

Numerical representation must be chosen before large-scale content. Establish required range/precision and evaluate a maintained large-number library if necessary; never allow Infinity or NaN to silently become valid resources. This decision is a small technical experiment, not a reason to build a general-purpose game framework.

## 11. Validation and acceptance

First slice acceptance:

- Player can purchase structures, allocate population, unlock and configure policies, and complete a breakthrough without resetting.
- At least three understandable strategy profiles are useful under different conditions; exact balance established through playtests.
- A policy upgrade changes behaviour or a relevant economic tradeoff, not merely its description.
- Save/load, export/import and offline return work; invalid imports preserve the current save.
- Visible costs, prerequisites, upkeep and blocked actions agree with the engine.
- The player can identify the current bottleneck and next meaningful objective.

Engineering checks: accounting invariants, atomic purchases, prerequisite integrity, policy conflicts, stable randomness, finite values, save migrations, offline equivalence and browser flows. Include boundary and regression tests where behaviour warrants them, not tests that restate constants or shallow implementation details.

Balance simulations compare fixed strategy profiles across common seeded conditions. Track time-to-milestone, unaffordable waiting intervals, resource starvation, idle viability and dominance. These are diagnostic measures; user playtesting decides whether the experience is enjoyable.

Accessibility: readable contrast, keyboard operation, visible focus, no colour-only meaning, reduced motion and legible dense tables. Performance: measure engine catch-up and UI response on a representative desktop before setting final budgets.

## 12. AI instructions and GitHub workflow proposal

One concise root AGENTS.md is the project contract. Supporting instructions are selective, versioned and subordinate to approved project decisions. Record source repository, exact revision, licence, selected files, local modifications and compatibility notes. No automatic wholesale skill updates.

Hermes's GitHub skill is the requested source for repo/issue/PR workflow guidance. Its main file was read; individual workflow references must be retrieved and reviewed before the corresponding workflow is used. The owner selected using Hermes instructions here rather than running a separate Hermes Agent. No imported skills are installed; exact files still need review.

Candidate complementary practices: requirements and small plans from Matt Pocock's collection; systematic debugging, test discipline and review practices from Superpowers or Addy Osmani. Exact files still need review and approval. Do not claim an objectively strongest universal policy set or treat star counts as quality measurements. Resolve duplicate and conflicting workflow rules before activation.

Proposed GitHub flow: approved task → dedicated branch → small changes → targeted tests → reviewable PR and playtest evidence → user approval for merge/publication. Verify actual checks and remote state before reporting success. No credentials in repository or generated documentation. Install only approved dependencies. Exact autonomy/approval boundaries can be adjusted by the user later.

## 13. Continuity across sessions and agents

GitHub becomes the source of truth once the repo exists. Chat history is supplementary. Proposed minimum documents:

| File              | Contents                                                       |
| ----------------- | -------------------------------------------------------------- |
| README.md         | Project purpose, setup, run and check commands                 |
| AGENTS.md         | Working rules and required reading                             |
| docs/DESIGN.md    | Current approved design and clearly marked proposals           |
| docs/STATUS.md    | Current commit, completed work, blockers, checks and next task |
| docs/DECISIONS.md | Decision log with date, status and reason                      |
| docs/BACKLOG.md   | Small tasks with acceptance criteria and dependencies          |
| docs/RESEARCH.md  | Sources and science-to-game interpretations                    |

Do not create many empty process documents. Start with useful content and split only when needed. Issues may later replace the backlog; avoid two competing task lists.

Every incoming agent reads AGENTS, STATUS, DESIGN and the relevant task; checks the actual branch, commit and working tree; and identifies whether the task is approved. Each outgoing session records changes, checks actually run, known failures, pending approvals and the next concrete step. Update documents alongside the code they describe.

If the user runs several agents concurrently: each gets a named task and separate branch/worktree, agrees ownership of shared interfaces and content IDs, and returns changes for integration. One integration owner resolves conflicts and verifies combined behaviour. Do not have independent agents edit a shared working tree blindly. No additional agents are being launched by this proposal.

## 14. Milestones and approval gates

| Milestone                 | Deliverable                                                                                       | Gate                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| A: Design agreement       | Core loop, slice scope, proposed tools and collaboration rules                                    | User reviews this proposal                                                       |
| B: Repository and setup   | Private repo created; documentation prepared; review skill files/revisions and dependency choices | Foundation merged; stack approved; exact imported instructions still need review |
| C: Economy prototype      | Small playable economy with a few policies and save protection                                    | Playtest before expanding content                                                |
| D: Complete opening slice | Proposed policy set, alternate strategies, breakthrough and offline play                          | User experience review                                                           |
| E: First expansion        | Next biological/organisational layer                                                              | Scope approved after evidence from slice                                         |

Prototype C can use only 4 policies and a few structures. Slice D expands toward 12 policies with meaningful upgrades only after the foundation works. Do not interpret the content target as a demand to implement dozens of nodes before testing the loop.

No reliable calendar estimate is established. A deep multi-era game is an iterative project, not a one-session deliverable. The first aim is a small game worth expanding.

## 15. Open decisions and current next action

Next action: prepare the approved stack, review the exact external instruction selection and develop the first economy milestone. See STATUS.md and BACKLOG.md for current work. Follow the subsequent owner approvals recorded in DECISIONS; do not treat older proposal wording as a reason to re-ask settled choices.

Open decisions: final game title, licence, post-opening campaign pacing, offline cap, exact adaptive-learning scope, hosting and merge autonomy. Private visibility and mild setbacks are confirmed. Recommend no mandatory reset, reversible policy configuration and player-approved major actions; detailed mechanics remain proposals.

## 16. Research trail

Sources consulted across the planning discussion; partial reading where relevant, not full audits. Recheck technical versions and exact external instruction files before use.

- Evolve repository and README: https://github.com/pmotschmann/Evolve
- Sutton and Barto, introductory RL material, publicly hosted second-edition draft: https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf
- Alharthi et al., Playing to Wait: A Taxonomy of Idle Games (CHI 2018): https://doi.org/10.1145/3173574.3174195
- Anthony Pecorella, The Math of Idle Games, Part I: https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i
- OpenStax Biology 2e, Energy and Metabolism: https://openstax.org/books/biology-2e/pages/6-1-energy-and-metabolism
- Effective bet-hedging through growth rate dependent stability: https://pmc.ncbi.nlm.nih.gov/articles/PMC9974493/
- Wikipedia, Chemotaxis (orientation): https://en.wikipedia.org/wiki/Chemotaxis
- Hermes GitHub skill: https://github.com/NousResearch/hermes-agent/blob/main/skills/software-development/github/SKILL.md
- Candidate instruction sources: https://github.com/mattpocock/skills ; https://github.com/obra/superpowers ; https://github.com/addyosmani/agent-skills
- Proposed build and test tools: https://vite.dev/guide/ ; https://vitest.dev/guide/ ; https://playwright.dev/docs/intro

Game concepts, pacing targets, content counts and architecture recommendations in this document are our proposals, not findings proven by these sources.
