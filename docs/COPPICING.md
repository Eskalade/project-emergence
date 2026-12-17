# Woodlands slice: Coppicing — present Wood versus future supply

## Task and current state

Task: add the first Woodlands ecological delayed choice after the Kiln, Food-preservation and Fibre capstones. Backlog: REMEMBERING_VILLAGE.md "Expansion roadmap" and the Woodlands line (selective harvest → coppicing → managed stands → charcoal burning). Approved as the next material-process slice in the owner's direction.

Coppicing is `human.coppicing`, a 16-Knowledge village discovery on the new `Woodlands` branch (requires `human.fibre`). It unlocks a camp-wide **Coppice** harvest action built on the Kiln/Firing batch pattern: a saved `human.woodland` job with worker-seconds and storage-headroom gates, one batch at a time.

Design intent: skill expression and meaningful interventions over free output. Coppicing trades a present Wood windfall for a future regrowth pause — the delayed present-output versus future-supply cost — so it makes the early game more engaging without breaking the under-hour pacing gate.

Acceptance: a bounded Wood windfall; a finite regrowth pause that halves Woodcutting; a real present-vs-future tradeoff; no duplicated or lost output; one job at a time; repeatable; meaningful experience reveals; unchanged older campaigns; accurate save/load.

Out of scope: a separate Wood currency, new job categories, automatic harvesting, charcoal burning, seasons, and new resources. Touch points: typed settlement content, pure settlement kernel, optional campaign fields, compact controls, unit/browser evidence and context.

## What the player does

1. Discover Coppicing, then have a staffed Wood Camp and spare hands available.
2. Pick a batch (1, 5 or 25) and let the coppice crew harvest the managed stand on spare hands.
3. When the harvest finishes, the stand credits a Wood windfall (bounded by wood storage) and begins to regrow.
4. While the stand regrows, staffed Woodcutters yield half Wood. Waiting it out restores full yield; re-coppicing is not allowed until the stand has fully recovered.
5. A finished, credited harvest is the meaningful experience. Stored gifts or imported Wood alone do not start a job.
6. Choose again only after recovery — or keep continuous Woodcutting at full yield. The next harvest waits for free hands and empty storage.

There is one chosen job at a time. No unattended fuel drain, automatic purchases or offline work. The batch selection resets to the smallest choice on reload; an active job keeps its batch, remaining work and remaining regrowth exactly.

## Coppicing rules

| Per batch     | Base                 | Notes                                                     |
| ------------- | -------------------- | --------------------------------------------------------- |
| Output        | 20 Wood              | Credited only when there is storage headroom              |
| Work required | 12 worker-seconds    | Coppice crew × active time, throttled by food fulfillment |
| Regrowth      | 24 seconds per batch | Woodcutters halved until it elapses                       |

Choose 1/5/25 batches. Work, output and regrowth scale linearly, so a 5-batch job needs 60 worker-seconds, yields 100 Wood and regrows for 120 seconds; a 25-batch job needs 300 worker-seconds, yields 500 Wood and regrows for 600 seconds. A single fed coppice worker contributes one second of work per active second; ordinary food fulfillment throttles work. Simulation resolution remains 250 ms.

The stand is modelled as part of the existing Wood Camp, not a separate stock; no new currency or job category is introduced. Harvesting uses existing spare hands (the coppice crew is `min(free workers, Wood Camp count)`), rather than another worker class.

A job needs room for its whole output before it credits. If capacity later disappears, the credited Windfall stays credited; the stand simply will not re-coppice until space returns. `campRates` excludes the discrete completions; the dashboard shows "Harvesting on spare hands", "Regrowing · Woodcutters halved" or the countdown while a job is active.

## Connected technologies

Coppicing is the Woodlands capstone; all discoveries remain explicit Knowledge purchases and are gameplay sequencing, not universal historical chronology.

| Technique | Knowledge | Prerequisites | Effect                                               |
| --------- | --------- | ------------- | ---------------------------------------------------- |
| Coppicing | 16        | Fibre         | Woodlands harvest; credits a regrowing Wood windfall |

The single technique costs 16 Knowledge. Its discovery record retains the actual active time, population and productive work context. No human learner or training-data sufficiency is claimed.

## Save and engine contract

Schema 2 adds an optional `human.woodland`:

```
woodland?: { version: 1; harvest: 1 | 5 | 25; workLeft: number;
             regrowLeft: number; woodGained: number; stored: boolean }
```

Absent Woodland values read as zero; old camps are not rewritten on render/load. Version 1 stores the chosen batch, remaining work, remaining regrowth, recorded Wood and whether the Windfall has been credited. Validation requires 1/5/25 batches, 20 Wood per batch, non-negative work within `harvest × 12` seconds, regrowth within `harvest × 24` seconds, recorded Wood of `harvest × 20`, and a boolean `stored` flag. Non-finite/negative and malformed metadata are rejected by the canonical save loader.

`campProductivity.woodcutting` multiplies by `regrowing(camp) ? 0.5 : 1`, so the halving applies only while a stand is recovering and only to staffed Woodcutters — fully-discovered villages' steady rates are unchanged. `advanceCamp` runs regular production, then firing, preserve, fibre and **woodland** (advance) for each explicit 250 ms step. The harvest phase converts work into a pending windfall; the regrowth phase counts down and clears the job when it elapses. Pausing, export, reload, import, earlier chapters and hidden/offline time retain the job and its regrowth without wall-clock advancement. The biological colony, saved models and adoption checks remain unchanged.

Primary files: [content](../src/content/settlement.ts), [kernel](../src/engine/settlement.ts), [validation](../src/engine/campaign.ts), [view](../src/ui/SettlementView.tsx), [pure regressions](../src/engine/coppicing.test.ts) and [browser journey](../tests/e2e/coppicing.spec.ts).

## Historical sources and simplifications

- [Forest Forestry — Coppicing](https://www.forestryandwood.org.uk/about-timber/timber-basics/coppicing/) explains cutting a stand to ground to produce many straight shoots for firewood, fencing and poles, and the managed-stand cycle that feeds successive harvests. It supports the mechanism, not the game's exact yield or pause timings.
- [Woodland Trust: coppicing](https://www.woodlandtrust.org.uk/trees-and-woodland/types-of-woodland/coppicing/) describes the practice and why cut stands sprout numerous straight regrowth — the same plot serving several generations instead of one clear-fell. Its ecological recovery is longer than the game's regrowth pause.

One harvest at a time, the regrowth pause, present-vs-future framing, bounded windfall and compressed time are game abstractions. The mechanics model a single harvest cycle, not a measured yield curve or a real management regime.

## Verification and evidence

At this head: `npm run check` passed formatting/lint/strict types, 203 unit tests and the production build. The Coppicing e2e (production-build Chromium) passes in ~0.7 s. The unchanged biological learning worker is unaffected.

New pure cases cover unlock-after-fibre, the Knowledge-only cost, the Wood-Camp and full-store gates, and the windfall-then-regrowth behaviour: 20 Wood credited (bounded by storage), Woodcutting halved during the ~24 s regrowth for one batch, recovery to baseline after, hidden-time no-advance, and save/reload equivalence.

The browser route seeds a village that has learned everything but Coppicing, staffs a Wood Camp plus spare hands, discovers Coppicing (spending exactly 16 Knowledge), takes a 20-Wood windfall, measures the live Wood rate halving mid-regrowth and returning to baseline, confirms hidden time advances nothing, exports/reloads/imports the exact final camp, and renders without horizontal overflow on desktop and narrow phone viewports. Existing opening, save/model, tooltip, keyboard and touch journeys pass.

[Raw checkpoint actions/state](../output/coppicing/observations.json) and [desktop](../output/coppicing/production-desktop.png)/[phone](../output/coppicing/production-phone.png) captures are retained. The scripted village-checkpoint route is not a fresh-start duration or evidence of owner enjoyment. Balance remains provisional.

## Next handoff

Owner playtest of the present-vs-future windfall timing and the regrowth-pause pressure on continuous Woodcutting comes next. Continue the Woodlands line (managed-stand scaling, then charcoal burning) as a further sourced, tested slice. Define the delayed-choice protocol and compare protocols before implementing human learning. Keep manual economy, existing saves, no offline progress and strict adoption checks. Deployment remains unapproved.
