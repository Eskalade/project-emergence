# Recovery, dashboard and first living policy — implementation plan

> Current direction: D41 makes human civilisation the main game. D42 requests planning only, explicitly no coding. Read [SETTLEMENT_PLAN](SETTLEMENT_PLAN.md) first for the proposed short biological opening, first settlement and S1–S6 briefs. This P1–P7 document is historical scope/evidence where it conflicts; surveys, lagoon and training are not required gates in the new proposal.

Updated: 15 December 2026. Owner: project owner; P1–P6 authorised under D27–D34.

## 1. Read this before continuing

**Current instruction: P7/D37 opening playtest and clarity, preserving P1–P6/D35 and no offline progress (D29).** See [P7_PLAYTEST](P7_PLAYTEST.md) for measured routes, changes and pending human review. See [learning repair plan](LEARNING_FIX_PLAN.md) and [current results](LEARNING_RESULTS.md). See [P6 contract](P6_PLAN.md) and [results](P6_RESULTS.md) for the current implemented protocol; earlier P4/P5 descriptions below are historical. P1 remains implemented locally. D29 supersedes every earlier mention in this document of offline catch-up, offline equivalence, offline caps, return summaries and offline policy execution. Closed/hidden/suspended time pays nothing; active visible idle play remains supported. Other proposed UI/learning mechanics are unchanged. See STATUS for actual verification and local branch state.

Read [AGENTS](../AGENTS.md), [workflow](AGENT_WORKFLOW.md), [practices](engineering/PRACTICES.md), [STATUS](STATUS.md), [DECISIONS](DECISIONS.md), [DESIGN](DESIGN.md), [BACKLOG](BACKLOG.md), then this plan. Prefer this plan for the immediate sequence; DESIGN retains the full cell → complex life → civilisation → technology → space scope.

### Repository and artifact continuity

- Reviewed application revision: local `main` at `c33848a`, with two local commits beyond `origin/main`: `d48308a` (M2 status) and `c33848a` (deploy tooling). These commits are existing owner work, not work to discard or silently publish.
- Planning branch: `docs/living-policy-plan`, created from that local revision. Recheck actual branch, log and working tree at takeover; do not start from an older remote revision and lose these commits.
- Remote was fetched on 14 December 2026; `gh pr list --state open` returned no open PRs. No fresh CI claim is made.
- Existing standalone [interactive mockup](../output/interface-concept/emergence-dashboard.html) and [preview wrapper](../output/interface-concept/preview.html) live under `output/interface-concept/`. They are untracked local design artifacts, not integrated game code. Preserve them. A remote checkout will not contain them unless explicitly included later; this plan specifies the layout independently.
- Mockup uses sample resources, a display-name proposal “Energy converter,” and scripted policy responses. It is not a working economy, validated balance, real trained model or approved content rename. Keep the existing `ribosome` ID if a later rename is approved.
- Temporary screenshots and ad-hoc review scripts are not durable regression tests. The reproduction recipes below are the handoff evidence; implement permanent tests with the fixes once authorised.

## 2. Decisions carried forward

### Accepted direction

- Compact scientific dashboard with structure buttons, persistent resources and a side event log; Evolve is an interaction reference, not code or art to copy.
- Prefer a single understandable hover/focus detail layer with pinning; no required Shift detail tier in the first UI pass. The owner said the third tier may be unnecessary.
- Living policies should change behaviour through experience rather than merely add multipliers.
- First design direction: Tidal Shallows and Adaptive Foraging; player chooses a goal, delegated team and reserve boundaries, then compares a candidate with an established policy.
- Player controls purchases, construction, research, major expansion and policy adoption. Delegation is opt-in, bounded and reversible.
- No mandatory reset. Useful knowledge and established economies persist as new frontiers open.

### Proposed, not yet final

Algorithm, observation bins, reward weights, tide timing, expedition costs, team limits, training delivery, performance budgets, offline cap, new structures, and detailed adoption thresholds remain proposals. All numeric values below are starting hypotheses, not measured balance. Do not turn mockup numbers into tests of intended game balance.

Recommended training delivery is **simulated rehearsals from a frozen colony snapshot**, followed by explicit deployment. This resolves sample-efficiency and live-economy confounding, but is a new recommendation relative to the earlier discussion of live trials. Confirm this choice when coding is authorised. A live exploratory field trial is a possible later extension, not silently included.

## 3. Evidence and bug register

Application review at `c33848a`: `npm run check` exited 0 (format, lint, types, 85 tests, build); `npm run test:e2e` passed 3/3 Chromium journeys. The browser server initially hit a local permission restriction; the authorised rerun passed. These checks did not catch the defects below. They are historical application results, not results from implementing this plan.

| ID  | Priority | Finding and reproduction                                                                                                                                                                                             | Root/touch points                                                                                                              | Required correction                                                                                                                                                                                                                       |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B01 | Critical | Fresh browser: buy Protective Membrane; wait over 2 seconds. Economy storage key remains absent. Overview → Economy returns count from 1 to 0.                                                                       | `EconomyView.tsx`: each 250ms state update cancels a 400ms save debounce; `App.tsx` unmounts the economy view when navigating. | Keep simulation/state independent of the active view; persist latest state on a bounded cadence and lifecycle boundaries; do not depend on the state becoming idle.                                                                       |
| B02 | High     | Import otherwise valid schema-1 JSON with no `policies` map. Validation accepts it; UI throws reading `efficient_membranes` and goes blank.                                                                          | `save.ts` accepts missing policies; loader/import use raw `parsed.economy`; migration does not normalise policies.             | One canonical validate/migrate/load boundary used by every entry point; missing legacy maps normalise safely; failed import preserves state.                                                                                              |
| B03 | High     | Validator accepts `Infinity` resources and 1,000 gatherers with population 5. JSON numeric overflow such as `1e309` also needs rejection.                                                                            | `save.ts`: resource checks lack finiteness; allocation sum and map entries are insufficiently validated.                       | Finite bounded values, integer counts, allocation conservation, boolean maps, schema/content compatibility and atomic import. Reject malformed arrays masquerading as records.                                                            |
| B04 | High     | Load a save timestamped one hour ago with five explorers and zero insight. After ~0.6s it shows 0.25 insight, only fresh runtime progress.                                                                           | Load ignores saved timestamp; tick origin seeds with `Date.now()`.                                                             | Explicit persisted simulation/wall-clock boundary; apply approved offline rules once; visible return summary. Cap remains a design decision.                                                                                              |
| B05 | High     | Clone initial economy, own membrane/ribosome/colony once each. One 600s tick gives population 20; 2,400 ticks of 0.25s give ~100.2397. Other stocks also diverge. This is an engine fixture, not a purchase journey. | `economy.ts`: interval-wide scarcity and growth calculation depends on chunk size.                                             | Shared deterministic stepping for foreground, background, offline and trials. Audit competing consumers before clamping; no resource creation concealed by clamping.                                                                      |
| B06 | Medium   | Zero biomass/no biomass production: advertised growth 0.025/s, actual growth zero. Ribosome UI reports nutrient upkeep as +1. Structure totals omit active modifiers and scarcity.                                   | `getEffectiveProductionRates`; `rateTags`, `structureTotalEffect`, `nextObjective`, allocation tooltip.                        | One explained flow calculation for actual net rates, upkeep, operating speed and purchase previews; distinguish potential output from actual. Growth tooltip must use biomass per new individual, not label it as per-second consumption. |
| B07 | Medium   | Enter Growth cap 0; field becomes blank/unlimited; Auto-assign puts all five free individuals in Growth.                                                                                                             | Target input converts <=0 to null. Preferences permit duplicate priorities.                                                    | Zero means no additional allocation; blank means uncapped; validate finite targets and unique priorities.                                                                                                                                 |
| B08 | Medium   | At 390px, layout computes 50px main column + 260px resources; contents overlap.                                                                                                                                      | Later base CSS overrides earlier mobile breakpoint.                                                                            | Responsive order/cascade fix, reflow, readable focus/touch details.                                                                                                                                                                       |

### Related gaps to investigate, not newly confirmed bugs

- Multi-tab save ownership, storage-denied/full feedback, known-good recovery, timestamp rollback/double-counting, huge imported values and long catch-up performance.
- Affordability colours currently reflect the whole purchase, not each resource; locked buttons can make details inaccessible to keyboard users.
- Events are boolean milestones rendered in definition order, not a chronological log. Add chronology without fabricating old timestamps.
- In the current engine, unallocated population contributes to growth like explicitly assigned Growth. Clarify this in UI; redesigning the mechanic is separate scope.
- Full opening/settlement progression is not complete. A successful living-policy slice alone cannot validate the full under-one-hour settlement target.

## 4. Ordered work packages

P1–P6 are authorised by D27, D28, D30, D31, D32 and D34; adoption remains conditional on passing evidence. Use a small branch/PR per package; preserve local owner commits. Once a task is authorised, D21 allows its merge after verified CI on the exact head. D27 supersedes the earlier no-code instruction for P1/R1. No parallel agents unless the owner explicitly requests them.

### P1 — Save and lifecycle recovery

- **Task:** prevent progress loss and make load/import/recovery safe.
- **Backlog:** R1. **Approved by:** owner implementation instruction, D27.
- **Touch points:** `src/ui/App.tsx`, `src/ui/EconomyView.tsx`, `src/engine/save.ts`, existing tests; a small state/persistence owner if needed.
- **Acceptance:** B01–B03 regression journeys pass; purchases survive reload and tab switches; simulation continues across internal navigation; old missing-map saves load; malformed saves preserve the active save; storage failure is visible; known-good backup can be recovered; two browser tabs do not silently overwrite each other.
- **Implementation approach:** move durable game ownership above view selection, use latest-state periodic saving, best-effort visibility/pagehide flush, and a single canonical loader. Lifecycle flush is supplementary, not the sole saving mechanism. Reject invalid data before replacing live state or recovery data.
- **Out of scope:** new economy content, training, redesign, deployment. Do not discard valid unknown/future-version data silently; retain recoverable raw save and explain incompatibility.
- **Checks:** targeted engine/save tests and browser reload, navigation, invalid import, missing fields, storage failure, multi-tab ownership.

### P2 — Accounting, simulation time and honest feedback

- **Task:** make economic results and displays consistent across time paths.
- **Backlog:** R2. **Approved by:** D28/D29 owner instructions.
- **Dependencies:** P1. **Touch points:** `economy.ts`, `time.ts`, save clock fields, rate/tooltip consumers, allocation preferences/tests.
- **Acceptance:** B04 withdrawn as a defect under D29 (no offline production is intended); B05–B07 covered; active-play frames and future isolated trials use fixed logical stepping; interval partitioning is equivalent within explicit floating-point tolerances; zero stock, simultaneous consumers, growth, policy modifiers and purchases obey accounting; no negative/NaN/infinite resources; closed/hidden/suspended time pays nothing; zero caps work.
- **Implementation approach:** `advanceEconomy` is the application duration boundary: fixed 250ms logical steps with a saved remainder. `calculateTick` remains the low-level interval evaluator for accounting tests; do not call it with arbitrary frame durations in application/trial code. Visible play uses a monotonic clock, resets on visibility transitions, and discards callback gaps above one second as suspension rather than catching up. No saved timestamp enters progression.
- **Verification:** partition/save-resume equivalence; depleted stocks; shared consumption including population upkeep; modifiers; actual rate vs next-step delta; paused hidden/suspended intervals; zero allocation cap. The old one-second scarcity display tests now use proportionately smaller stocks to test the same scarcity ratios over the actual 250ms display interval.
- **Out of scope:** offline catch-up (explicitly unwanted), redesign or new balance mechanics. No wall-clock payout/high-water clock is needed.

### P3 — Compact dashboard and interaction redesign

- **Task:** make the current economy playable from one coherent desktop workspace.
- **Backlog:** U1. **Approved by:** D30 owner implementation instruction.
- **Dependencies:** P1/P2 so the new dashboard reports trustworthy state.
- **Touch points:** UI components/styles, flow presentation, event history save migration, browser tests.
- **Acceptance:** at 1440×900, resource balances, an objective, event entries and initial structure actions are visible without page scrolling; structures/policies are separate meaningful views; navigation never resets progress; no clipped controls at 390px and 320px; keyboard/focus/touch users can inspect locked and available actions.
- **Out of scope:** adding the mockup's new habitat mechanics or pretending a Living Policies tab is implemented. Show the existing upgrades under accurate labels until P5/P6.
- **Checks:** desktop/small-screen visual inspection; hover/focus/pin/dismiss; purchase preview vs actual delta; save/load across navigation; reduced motion; no console errors or colour-only status.

### P4 — Tidal habitat and non-learning baseline

- **Task:** prove the gather/explore decision is worth learning before adding a learner.
- **Backlog:** L1. **Approved by:** owner P4 implementation instruction, D31.
- **Dependencies:** P2; integrate UI after P3. **Touch points:** typed habitat/action definitions, pure engine, trial fixtures, science note, minimal habitat UI.
- **Acceptance:** three readable tide conditions; a manually controlled delegated team; real opportunity cost and expedition operating budget; gentle interruption at scarcity; at least two useful strategies under different goals/conditions; a fixed reserve-aware baseline; environmental schedule reproducible from a seed.
- **Out of scope:** new civilisation eras, large policy catalogue, complicated ecology, new currencies, mandatory prestige, automatic construction.
- **Stop gate:** if one action dominates in every situation or only cosmetic rewards differ, revise the habitat/action economics. Do not add RL to conceal a trivial choice.

### P5 — Actual learning experiment and evaluation

- **Task:** demonstrate that an experience-trained candidate learns a useful temporal trade-off.
- **Backlog:** L2. **Approved by:** owner P5 instruction, D32.
- **Dependencies:** P4. **Touch points:** small independent learner, cloned simulation runner, seeded evaluation fixtures and result records; no UI dependence.
- **Acceptance:** reward transitions update learned values; saved/restored learning reproduces continuation; behaviour changes across conditions; delayed-benefit test distinguishes it from an immediate-gain selector; held-out paired evaluation compares against strong hand-authored and static baselines; raw outcome metrics accompany reward; no shared mutable state or trial payout reaches live economy.
- **Out of scope:** neural networks, external AI/API calls, general agent framework, unlimited background training, automatic adoption.
- **Go/no-go:** no promise to beat the best heuristic everywhere. Ship learning only if a candidate offers an understandable benefit/trade-off on unseen evaluation scenarios without violating limits. Otherwise improve the task or retain honest fixed behaviour; do not fake learning with an experience multiplier.

### P6 — Player-facing training and deployment

- **Task:** let players configure, evaluate and adopt their first living policy.
- **Backlog:** L3. **Approved by:** D25 direction + D26 planning; coding pending.
- **Dependencies:** P3/P5. **Touch points:** policy UI, save schema, event explanations, offline established-policy execution, browser journeys.
- **Acceptance:** goal/team/reserve setup; pause/resume/cancel training; transparent simulated vs live results; comparison and explicit adoption; previous established policy recoverable; bounded memory/CPU; idle uses a frozen established policy, not experimental exploration; ordinary manual commands override delegation cleanly.
- **Out of scope:** online learning while absent, multiple simultaneous learners, automatic policy competition across all subsystems.
- **Checks:** whole journey from opening to trial/adoption/reload; mid-trial snapshot/reload; change goal/team/purchase during training; refuse stale evidence; no speculative reward credited to live resources.

### P7 — Fun, pacing and expansion gate

- **Task:** playtest the first policy as gameplay, not just an algorithm demo.
- **Backlog:** L4. **Dependencies:** P6.
- **Acceptance:** owner can explain the learned response, cares which policy to adopt, and makes an infrastructure choice because of it. Compare mixed active/idle play with manual and fixed-policy routes. Measure time to first purchase, first trial, meaningful result and frontier; time spent waiting and correcting policies; save safety; visible shortages.
- **Out of scope:** claiming the unfinished settlement transition fits under one hour, multiplying policy content before this loop works, or treating synthetic metrics as proof of fun.
- **Next expansion:** only after review, choose one different habitat/capability that changes the decision, then revisit the full opening pacing budget.

## 5. UI specification without requiring the mockup file

### Desktop layout

- Slim top bar: title/era/habitat and quiet save status/settings; remove repeated headings, oversized development notices and mostly empty navigation rail.
- Left: compact resource name, stock, actual net rate; accessible production/consumption breakdown; population and unassigned/delegated counts.
- Centre: Structures and meaningful policy/research views as available. Compact structure buttons grouped by function; name, owned count, short output cue, distinguish available/resource-blocked/prerequisite-blocked/maxed states.
- Right: next actionable objective and a bounded chronological event log. Show milestones, discoveries, policy decisions and important interruptions; coalesce repeated routine messages. Retain a history view later if useful, not an infinite live DOM list.
- Allocation controls remain player-owned and compact; advanced auto-assignment preferences can be disclosed on demand. Do not hide essential controls solely in hover.

### One detail layer

Hover or keyboard focus shows purpose, exact next purchase cost, output, upkeep, prerequisite/shortage and expected net change. Pin keeps the same details open; Escape/unpin dismisses. No required Shift tier. Provide an explicit inspect interaction on touch; inspecting must not accidentally purchase. Purchase and inspect must be distinguishable there.

The mockup renders the selected details below the structure grid for review; final placement may be anchored popover or docked inspector. It must stay inside the viewport and not cover its trigger. Verify the product choice before final UI polish. Disabled purchases must remain inspectable through an accessible wrapper/inspect control; do not force focus onto disabled native buttons.

Show actual vs potential production distinctly, including modifiers and scarcity. For variable conditions, label previews as current-condition estimates, not guaranteed future rates. No storage-cap meters until storage limits exist. Don't label every cost red because one prerequisite is missing.

### Visual direction

Restrained scientific instrument aesthetic: readable charcoal/light surfaces, teal accent, warm warning colour, aligned tabular numerals, consistent modest icons, compact spacing and strong focus states. Support reduced motion; avoid decorative animation and tiny text. Do not copy Evolve assets, text, CSS or code. Pinning, touch controls and resource explanations should improve usability, not just reproduce its appearance.

### Event migration

Milestone booleans remain authoritative for unlocks. New log records may use stable ID, simulation time, category and structured payload. Earlier fired milestones have unknown chronology: label them as prior history, not newly earned or assigned fabricated timestamps. Persist a bounded history; log order must survive reload.

## 6. First habitat: concrete play and economy

### Proposed opening sequence

1. Buy useful infrastructure and manually experience gathering versus exploration during a readable tide cycle.
2. Unlock Adaptive Foraging through a relevant discovery/capability, early enough to define the opening. Do not require a long insight grind merely to access the distinguishing mechanic.
3. Choose a named goal, team size and reserve floor. Four delegated individuals is an example, not a fixed requirement.
4. Run trials while continuing ordinary construction. Observe current/illustrative responses and real trial metrics.
5. Compare, adopt or retain; deploy knowledge in the current colony. A frontier offers a different test while preserving existing achievements.

Suggested first-trial experience is several minutes, within the existing first-session pacing budget. Trial speed and unlock time require measurement; no exact time promise.

### Environmental conditions

| Condition     | Proposed gameplay                                                                                   | Signal shown      |
| ------------- | --------------------------------------------------------------------------------------------------- | ----------------- |
| Incoming tide | Temporary high nutrient gathering yield; opportunity to prepare.                                    | Nutrients rising. |
| Calm water    | Stable supply and efficient exploration.                                                            | Water steady.     |
| Receding tide | Lower gathering yield; tempting discovery opportunity but more expensive/interruptible expeditions. | Water receding.   |

Start with understandable repeatable conditions; later use modest seeded variation. Expose only cues available to both player and learner. Do not let the learner read future schedules or seeds as observations. Unlocking better sensing is a later capability proposal.

### A necessary economic change

Current exploration produces insight without explicit expedition consumption. Merely changing resource multipliers may let “always explore” dominate. P4 must introduce and balance a **small nutrient/energy operating cost for the delegated expedition activity**, using existing resources, and/or a clearly tested opportunity cost that creates the same intertemporal choice. The recommendation is explicit expedition cost plus environmental yield variation. This is proposed new mechanic scope, not a bug fix.

Gathering builds a buffer; exploration spends available expedition supply to earn insight/discovery progress; lack of supply pauses optional exploration. Reserve accumulation must have diminishing objective value or a target so hoarding is not the sole optimal policy. Do not introduce a second insight currency just for RL rewards.

Scope authority: the delegated team is removed from manual/auto-assignment availability exactly once. Three action presets divide only that team between gathering and exploring. Whole-population upkeep and existing production still apply normally. Team members never count simultaneously as unassigned growth contributors.

Protected floors restrict **policy-attributable optional spending**, not unrelated upkeep or explicit player purchases. Base-colony consumption may still reduce stock below a floor; explain that separately. At every substep, account for normal mandatory claims, then cap expedition consumption against available stock above the protected floor. If no expedition is legal, gather/rest without negative stock. Never claim the policy guarantees an absolute resource floor against the owner's actions.

## 7. How actual learning would work

### 7.1 Recommended first algorithm

Use a small tabular Q-learning experiment in TypeScript. It stores an estimated future usefulness for each observed situation/action pair. It is independent of React and needs no neural network, remote service or new runtime dependency.

Q-learning updates action values using reward and a discounted estimate of the next state's action value. This follows Watkins and Dayan's [Q-learning paper](https://www.gatsby.ucl.ac.uk/~dayan/papers/cjch.pdf), especially sections 1–2. The paper's convergence conditions do not establish that our finite, coarse-observation, changing game will converge or be fun. Treat this as a testable engineering choice, not a guarantee.

### 7.2 Observation and action proposal

Initial observation bins:

- Tide cue: incoming / calm / receding (3).
- Elapsed portion of the observed condition: early / late (2), only if the cue timing is available to players.
- Nutrient expedition runway above reserve: low / comfortable / ample (3).
- Energy runway: constrained / comfortable (2).
- Previous executed action: gather / mixed / explore (3), needed if changing assignments has a cost.

This gives 108 observation bins and at most 324 Q entries for three actions. Thresholds are typed, versioned content and remain unbalanced. Runway uses the declared expedition cost model, with explicit zero-cost handling. Partial observations can alias different situations; test that limitation before adding more bins or claiming prediction.

Actions are all gathering, roughly half gathering/half exploring, or all exploring within the delegated team. Round consistently for odd teams, deduplicate identical actions for small teams, and handle zero team as inactive. Example decision interval: 5 logical seconds; economy still runs 0.25s substeps. A short minimum dwell or switching penalty prevents oscillation; never block immediate safety/manual overrides.

Goal, team size, reserve setting, habitat and relevant infrastructure define the training context. Do not mix incompatible rewards into one table. For the first slice, train one candidate/context at a time. Changing goal or capability invalidates that candidate's performance claim; preserve it as history or restart/revalidate explicitly.

### 7.3 Reward: measured outcomes, not experience points

For each decision interval, accumulate raw expedition discovery, interruption duration, expedition resource use, reserve movement and action changes. Derive a bounded training score from these metrics. The score is internal; it cannot purchase anything or pay out resources.

Proposed shape:

`reward = discoveryWeight * scaledDiscovery - interruptionWeight * scaledInterruptedTime - switchingWeight * changedAction + bufferWeight * (gamma * potential(nextState) - potential(state))`

- Discovery is insight/discovery attributable to the team, not unrelated colony production or stock balance after the owner spends it.
- Each scale is fixed for the versioned scenario, not recomputed from a candidate's own best result.
- Buffer potential is a bounded measure of useful runway up to a target, not total lifetime hoarded resources. Terminal potential is zero in episodic trials. Verify no gather/spend loop farms shaping reward.
- Safety floors are hard execution constraints outside the reward; a penalty is not permission to violate them.
- Goal presets change weights: steady discoveries favours reliable output; rapid discovery tolerates more interruptions above protected floors; reliable reserves values useful buffer more strongly. Do not expose numeric reward coefficients as player homework.
- Report raw metrics alongside score so a candidate cannot appear successful by hoarding, freezing exploration, exploiting action switching, or gaining unrelated income.

Exact weights/scales and whether potential shaping is necessary must be determined in P5. Start with the simplest reward that learns the desired trade-off; compare against an unshaped version. Do not cite the Q-learning paper as validating this custom reward design.

### 7.4 Transition/update

1. Observe the current situation; compute legal actions under the delegated scope.
2. During training, usually select the highest-valued legal action; occasionally try a different legal action using a seeded exploration draw (epsilon-greedy). A low-sample fallback/tie-break uses the fixed baseline. During established operation, use frozen values without experimental exploration.
3. Execute through the same economy kernel, enforcing floors at each substep, and record what was actually executed.
4. After the decision interval, observe the next situation and accumulated reward.
5. Update only the experienced pair:

`Q(s,a) <- Q(s,a) + alpha * [reward + gamma * max_legal Q(nextState, nextAction) - Q(s,a)]`

For terminal trial steps, the future-value term is zero. Example experiment settings: alpha 0.1, gamma 0.95, exploration probability decaying from 0.20 to 0.05 during training. At 5s decisions gamma 0.95 has a rough 100s effective discount horizon; retune relative to tide length. These numbers are not selected production settings or convergence claims.

A masked action is not treated as executed. If an override changes action halfway through an interval, split/restart the transition or record the actual transition explicitly; never update a requested action as if it ran unchanged. Record safety interventions for explanations and evaluation. Manual changes stop the affected learning transition rather than falsely attributing their reward to the policy.

**Why this is RL:** gathering may earn little immediate discovery, but moves the colony into a state from which future exploration is valuable. Future value feeds back into earlier gathering decisions. Merely hardcoding “gather before ebb” or granting a bonus after a timer is not the learner.

### 7.5 Training delivery and sample budget

Recommended first delivery: owner starts a trial; clone a versioned colony snapshot and run candidate learning across bounded local simulated rehearsals of already discovered habitat conditions. The live colony continues with its established/manual behaviour. Trial outcomes are clearly marked simulated and never pay resources or unlock live milestones. This is genuine learning inside a simulated environment, not a prerecorded scripted response.

Proposed initial engineering budget: 20–40 training episodes of 2–3 tide cycles, then 12 paired held-out episodes. Establish actual cycle lengths, CPU/memory limits and UI responsiveness by measurement. Process in short scheduled batches; add a worker only if profiling justifies it. Do not impose an artificial minutes-long timer if computation finishes quickly. If this budget cannot teach a useful policy, revise state/reward/task before adding deep learning or a mandatory grind.

Vary starting phase and reserves to cover relevant states without exposing undiscovered capabilities. Training and evaluation use independent seeded schedules. The learner receives current observations only, even though the simulator knows the whole schedule. Use a separate RNG stream for learner exploration so its random draws do not alter the environmental sequence.

No hidden live candidate adoption. Further training creates a candidate copy; established values remain frozen. Later live learning is separate proposed scope, not a prerequisite to calling this experiment RL.

### 7.6 Evidence, baselines and adoption

Compare frozen candidate, established policy and reserve-aware hand-authored baseline from identical snapshots against identical held-out exogenous conditions. Also include always-gather, always-explore and fixed-mix diagnostic baselines. Independent trial state, same scenario seed; no shared resources or event histories.

Store per-episode discovery, operating costs, interrupted time, minimum reserves, safety interventions and switching count. Present paired differences, spread and sample count; do not invent confidence percentages. A candidate can lose or produce inconclusive evidence. Small samples do not prove general superiority.

Proposed deployment gate: no scope/floor violations in invariant tests; no catastrophic regression across held-out trials; a meaningful outcome benefit or owner-accepted trade-off over the established policy. Select numerical improvement thresholds before running the scored experiment. Keep a final holdout untouched during tuning to avoid selecting on the evaluation set repeatedly.

If the live colony changes infrastructure, goal, team or limits during training, finish/pause the snapshot trial as appropriate, label its context, and revalidate at current conditions before presenting it as ready to adopt. Stored Q values are not proof of competence in the new context.

### 7.7 Save state and boundaries

Version observation/action/reward definitions separately from save schema. Persist established and candidate policy IDs/versions, Q values, visit counts, exploration schedule, training progress, simulation snapshot, independent RNG states, goal/team/reserves, decision-clock remainder, pending transition and evaluation provenance. Save finite bounded arrays/maps; refuse incompatible shapes. Cap candidate/history storage and provide recoverable migration.

Unknown/rare observations use the labelled baseline until evidence exists. An adopted policy remains inspectable and reversible. On ordinary offline return, execute only frozen established behaviour through the shared stepping kernel; no random exploratory training, automatic adoption or duplicate trial rewards. Candidate training is paused while closed in the first slice.

An explanation is derived from the observation, chosen action, constraint checks and recorded evidence. Distinguish “reserve safeguard intervened” from “the learner chose to gather.” Q values are estimated returns, not probabilities or intelligence levels. Do not generate unsupported causal stories.

## 8. Meaningful verification gates

- **Learning identity:** prove values and action preferences change from experienced transitions; save/resume reproduces the same subsequent choices; different seeds exercise different legal trials.
- **Delayed choice:** design a small fixture where a preparatory action has lower immediate reward but better later outcome. Verify performance over a fixed seed set and compare gamma-zero/immediate-gain behaviour. Avoid brittle tests that require one precise Q table.
- **Accounting:** delegated team conserves population; optional consumption is paid; discovery cannot be minted by unmet inputs; floors and manual overrides hold across boundary substeps.
- **Rehearsal isolation:** training/evaluation cannot mutate live resources, clocks, milestones, policy versions or random streams. Identical seeded runs reproduce results.
- **Evaluation integrity:** matching snapshots/schedules, frozen evaluation policy, no exploration during scoring, independent holdout, context changes invalidate claims.
- **Player journey:** open → purchase → manual tide experience → trial → comparison → adopt → navigate/reload → idle return. Locked/failed paths give useful explanations and preserve progress.
- **Performance:** measure live responsiveness, bounded catch-up, training batch time, table/history/save size on an ordinary desktop. Record measured budgets before expanding trials.
- **Fun:** owner understands a learned trade-off, prefers a policy for a reason, and still has interesting infrastructure/research decisions. Failure here is not solved by raising a reward multiplier.

Run targeted tests while iterating, then `npm run check` and `npm run test:e2e` for implementation packages. Verify CI on the exact PR head before any authorised merge. Documentation-only planning uses Markdown format/link/content checks, not an invented application test run.

## 9. Growth after the first slice

Keep the interaction goal → bounded trial → evidence → adoption stable. Change the problem: specialised populations across habitats, bounded logistics in civilisation, expedition operations in space. These are future directions, not current implementation tasks.

Store useful knowledge without prestige resets. Transfer only compatible observations/actions; retain provenance and re-evaluate in a new habitat. Do not promise arbitrary cross-era Q-table reuse. Mature policies should operate quietly with exceptions and summaries; avoid making the owner supervise dozens of training queues.

Existing permanent modifier policies/upgrades remain valid saved achievements. Do not delete or reinterpret their IDs or double-apply modifiers. Explain them as passive adaptations/upgrades alongside learned behaviours until a separately approved content migration exists. The broad catalogue remains a long-term direction, not a demand to convert every current modifier into an RL agent.

If the first learned behaviour fails the fun gate, keep the useful habitat, dashboard and explicit rule-based delegation, labelled honestly. Owner explicitly allowed non-RL alternatives; an automatic fallback to a different game direction still needs discussion.

## 10. Unresolved choices and next-agent checklist

When the owner authorises implementation, settle these concrete product choices without reopening accepted stack/full-scope decisions:

1. Simulated rehearsals first (recommended) versus live exploratory trials; visible time/cost of training if any.
2. Expedition operating-cost/reserve semantics and initial tide duration/yield ranges.
3. Offline duration/catch-up policy and its UI, without claiming an unapproved cap exists.
4. Final hover versus docked detail placement, and explicit touch inspect/build handling.
5. Scientific framing/content names after research; “Energy converter” is not yet a rename decision.

Current continuation: verify P6 under D34 and hand off with P1–P5 preserved. No reference candidate passes adoption; keep manual/fixed control useful. See P6_RESULTS for remaining quality work.

Before handing off any package: update STATUS with current branch and verified checks, failures, scope completed, outstanding approvals and next task; update DECISIONS for new owner decisions and this plan when proposals change. Preserve source provenance and private repository visibility. Do not spawn agents without explicit permission.

## P3 implementation notes

P3 uses a docked detail panel below the compact structure grid: hover/focus selects, Pin retains selection, Details explicitly selects/pins a locked or available structure, Escape/Close dismisses. On coarse pointers, tapping the structure selects only; the explicit inspector Build action purchases. No Shift tier. Resources expose native expandable breakdowns; assignment preferences are disclosed with native details. Policies and Upgrades show actual existing mechanics; Overview preserves the full era journey. No fake habitat or learning tabs are added.

Activity is bounded to the latest 60 structured records (message, category, colony simulation time). New milestone, purchase and unlock entries persist with the economy; milestone booleans still gate unlocks. Existing saves without history show their old milestone flags under Earlier milestones with unknown time; no fabricated chronology. Save validation rejects malformed history. Loading/importing restores the recorded colony clock without absence rewards.

## P4 implemented baseline specification

- Habitat is opt-in after the first Protective Membrane; legacy saves remain unchanged until entering. There is no insight grind or mandatory cycle wait to use the fixed baseline. The same live team can be switched between manual and fixed control immediately.
- Content ID `tidal_shallows`, default seed 271828. Phase durations are deterministic from the seed (30/35/40s possibilities); the default cycle is incoming 35s → calm 30s → receding 40s. Only active logical steps advance it. Seed, elapsed habitat time and action state persist. The phase countdown is visible to player and future learner alike.
- Team max four from unassigned population. Members remain subject to population upkeep but do not also grow or occupy manual allocation slots. Reducing team size releases unassigned members; no unrelated allocations are moved. Manual actions Gather / Split team / Explore allocate only this team; Split rounds explorers down.
- Per gatherer/s: 0.5 nutrients × phase gather factor (incoming 3, calm 1, receding 0.25), plus 0.18 energy. Per explorer/s: 0.16 insight × discovery factor (0.65/1/1.8); costs 0.3 nutrients + 0.12 energy × expedition cost factor (1/1/1.5). These do not change the legacy allocation/structure yields or passive modifiers. Future integration with policy upgrades requires an explicit design choice; no implicit double application.
- Base colony claims execute first. Expedition costs may use only remaining stock above protected floors; proportional partial operation pays costs and scales insight together. Same-step team gathering is credited after the optional spending decision. Supply interruption pauses/slows optional discovery without deaths. Base upkeep and owner purchases can cross the floor; the UI explains this scope.
- Fixed rule every 5s: gather below a goal buffer above either floor (nutrient buffer 25 steady / 5 discovery / 60 reserves, energy buffer half that). Steady/reserves also gather during incoming tide. With sufficient buffer, reserves splits; other goals explore. Goal/team/reserve edits reconsider immediately. Manual action buttons switch to manual. This is authored logic, not learning.
- Metrics persist: team insight, nutrient/energy gathering and spending, fractional interrupted exploration seconds. Live totals are labelled as totals since entry, not fair controlled comparisons. Tide transitions/interruption changes enter the bounded activity log. No trial runner, reward score, Q values or training progress exists yet.
- Diagnostic fixture: five population, four delegated, no biomass/structures, 25 nutrients/15 energy, 20/10 floors, three default cycles (315s). Steady: insight 123.52, nutrients 422.00, energy 21.90, 0 interruption seconds. Discovery: insight 106.79, nutrients 176.69, energy 12.97, 13.09 interruption seconds. Reserves: insight 91.84, nutrients 571.75, energy 79.50, 0 interruption seconds. These are reproducible test diagnostics, not a claim of global optimality or playtested balance. A separate ample-supply 20s test favours early discovery over pulse preparation; low-supply comparison favours preparation over always-explore.
- Before P5: playtest timings/energy bottlenecks and clarify how legacy free exploration relates to delegated expedition progression. This increment isolates the new team to preserve existing saves/economy. It does not prove the full opening balance or solve every dominant strategy across legacy systems.

## P5 implemented experiment and next gate

Authoritative current protocol/results are in [LEARNING_EXPERIMENT](LEARNING_EXPERIMENT.md), superseding the earlier proposed 108-state/20–40-episode/hyperparameter examples. Actual v1 uses visible phase/countdown, nutrient/energy surplus bins, sparse tabular Q values/visit counts, alpha 0.1, gamma 0.95, and 1,000 accelerated rehearsals. The initial smaller budgets failed validation; the report preserves those failures. No neural network or baseline weakening was introduced.

A collapsed experiment panel snapshots the colony, processes one rehearsal per browser turn, saves/resumes independently, then compares frozen policies on 12 matched held-out scenarios. Minimum balances are sampled each quarter-second. Reports include paired gains/losses, costs, interruptions, switches, fallback use and phase action frequencies. No simulated payout or automatic adoption occurs. Context changes flag stale evidence.

The reference candidate really learns delayed-useful behaviour (gamma-zero ablation loses) and earns +5.56% held-out insight versus fixed, but fails the preset interruption/score gate and switches over twice as frequently. **Do not ship it as the live colony controller.** The old free exploration route is now an explicit seventh diagnostic and earns more insight than this candidate in the reference fixture.

D33 resolves exploration roles: retain basic exploration; habitat expeditions should have unique discoveries/progression. Define one concrete habitat-only payoff and its relation to the next frontier, then reduce policy thrashing via a versioned action-dwell/switching-cost design. Reserve a new untouched holdout before tuning that design. P6 adoption/reversion should follow a useful, understandable candidate and meaningful expedition payoff; tests cannot prove the owner finds it fun. No mandatory training grind, new premium/learning currency or prestige reset is planned.

## P6 implemented continuation

D34 now authorises the previously deferred package. [P6_PLAN](P6_PLAN.md) records the pre-tuning contract; [P6_RESULTS](P6_RESULTS.md) records paid field surveys, the lagoon investment/location choice, exact v2 learning and guard semantics, performance profiling, failure gates, conditional adoption/reversion, compatibility and next tasks. Reference candidates remain unqualified, so do not describe the existence of deployment code as successful learned autonomy. Preserve historical P5 evidence and reserve a new holdout before tuning further. Check STATUS for checks actually completed and local branch state.
