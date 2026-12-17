# Metals: prospecting, smelting and copper working

## Task and current state

Task: add a third manual material-production choice and a connected technology
branch after firing/bricks and food preservation, giving the village its first
metal. Backlog: the first-colony production-axis roadmap and the owner's
direction for a materials branch. Approved by the owner's roadmap; the specific
content and coefficients are implementation-selected, provisional balance.

The game implementation is in the working tree (uncommitted): Prospecting,
Smelting and Copper Working discoveries, the Smelting Furnace building, a new
`metal` resource and its paid, active-only smelting job. Final application head
f05766e (the food-preservation PR) passed CI and is the unchanged baseline.
Acceptance mirrors the kiln and preservation handoffs: exact prepaid recipe,
saved active-only work, a real research/labour tradeoff, no duplicated or lost
output, material storage that governs batch size, a connected technology branch,
a resource that is spent on its first tool, unchanged older campaigns/models,
and browser evidence.

Out of scope: an ore stock or mining job, a smelt-at rate, new job categories,
automatic smelting, human learning, and any offline progress. Touch points:
typed settlement content, pure settlement kernel, optional campaign fields,
compact controls, unit/browser evidence and context.

## What the player does

1. Discover Prospecting (reads the quarries), then Smelting.
2. Build a Smelting Furnace and assign Study workers to tend it.
3. Choose 5, 25 or 125 Metal and explicitly pay the displayed Wood fuel and
   Stone recipe. Stone stands in for crushed ore; there is no ore stock.
4. Assigned Study workers up to the Furnace count tend that job, temporarily
   forgoing their Knowledge output. Spare Study workers continue researching and
   can still support Apprenticeship. Worker assignments do not move.
5. Releasing workers or losing food fulfillment slows or pauses the paid job
   safely. A completed batch waits in the ready job until storage has room, then
   is credited once.
6. Discover Copper Working after smelting once more; it spends ten Metal and
   boosts Woodcutters and Stoneworkers by 50%.

There is one chosen job at a time. No recurring unattended fuel drain,
automatic purchases or offline work. The unstarted batch selection resets to the
smallest choice on reload; an already paid job retains its batch size and exact
progress.

## Smelting rules

| Per batch   | Base          |
| ----------- | ------------- |
| Output      | 5 Metal       |
| Upfront fuel| 6 Wood        |
| Upfront ore | 3 Stone       |
| Work needed | 30 worker-seconds |

Choose 1, 5 or 25 batches. Shared Measures discounts buildings, not this recipe.
One fed tender contributes one second of work per active second; ordinary food
fulfillment throttles work. Simulation resolution remains 250ms.

The recipe is captured when starting, so nothing later rewrites an existing
batch. Smelting is always a discrete batch — never a continuous rate — so Metal
appears only from a completed smelt, and `campRates` reports it as zero.

Tending uses existing Study assignments as temporarily reassigned practical
specialists rather than a new job category. While tending, those workers neither
generate Study Knowledge nor sustain Apprenticeship; spare scholars still do. The
Furnace count and the assigned Study pool cap the crew, exactly as a Kiln does.

A new batch requires capacity for its whole output. If capacity disappears later,
finished Metal stays in the ready job until space returns. An active simulation
step then credits the output exactly once and clears the job. Earlier over-cap
holdings are never clamped away. The dashboard says Smelting, Paused, Ready or
Made in Furnaces instead of suggesting continuous Metal production.

## Connected technologies

All follow the established village and remain explicit Knowledge purchases.
Dependencies are gameplay sequencing, not universal historical chronology.

| Technique      | Knowledge | Prerequisites                                | Effect                                              |
| -------------  | --------- | -------------------------------------------- | --------------------------------------------------- |
| Prospecting    | 10        | Stoneworking                                 | Read the quarries; unlocks Smelting                 |
| Smelting       | 18        | Prospecting + Controlled Firing              | Furnaces: pay Wood fuel and consume Stone to smelt  |
| Copper Working | 14        | Smelting                                     | Spends 10 Metal · Woodcutters and Stoneworkers +50% |

The three techniques cost 42 Knowledge in total plus the 10 Metal of the last.
Discovery records retain actual active time, population and productive work
context, including smelting tenders where relevant. No human learner or
training-data sufficiency is claimed.

## Smelting Furnace

Base price precedes count growth and Shared Measures. Wood and Stone are paid
atomically; there is no brick component. Ordinary price growth is 1.15 per copy;
Shared Measures multiplies each component by 0.8 before rounding up. There is no
`maxCount`, so Furnaces are repeatable and each adds another tending place.

| Building          | Wood | Stone | Effect                                             |
| ----------------- | ---- | ----- | -------------------------------------------------- |
| Smelting Furnace  | 20   | 16    | One simultaneous tending place; needs Study labour |

Metal capacity is 40 times the same container multipliers as Wood and Stone: a
Storeyard, Storehouse, Basketry, Clay Preparation and Pottery all enlarge it. The
Furnace itself is not a container.

## Save and engine contract

Schema adds optional `human.resources.metal`, `human.produced.metal` and
`human.smelting`. Absent Metal reads as zero; old camps are not rewritten on
render/load.

Version 1 `smelting` stores `batches`, `output`, `workLeft`, `woodPaid` and
`stonePaid`. Validation requires 1/5/25 batches, five output per batch, finite
nonnegative remaining work within 30 seconds per batch, and recorded fuel of 6
Wood and 3 Stone per batch. Nonfinite/negative stock and malformed metadata are
rejected by the canonical save loader. Output credited from this process alone
increments the optional produced.metal counter; imported Metal alone does not.
Copper Working spends its 10 Metal on discovery; the deduction is validated
wherever `input` consumption is enforced.

`advanceCamp` runs regular production, then firing, then smelting, then events
for each explicit 250ms step. Smelting uses that step's prior workforce and food
fulfillment. `smeltingCrew` releases tending labour; `studyWorkers` subtracts
both the kiln and smelting crews from research. Pausing, export, reload, import,
earlier chapters and hidden/offline time retain the paid job without
wall-clock advancement. The biological colony, saved models and adoption checks
remain unchanged.

Primary files: [content](../src/content/settlement.ts), [kernel](../src/engine/settlement.ts),
[validation](../src/engine/campaign.ts), [view](../src/ui/SettlementView.tsx),
[pure regressions](../src/engine/metals.test.ts) and [browser journey](../tests/e2e/metals.spec.ts).

## Historical sources and simplifications

- Early miners recognised ore by colour, streak and accompanying minerals across
  the Fertile Crescent and Anatolia. Recognising workable stone, rather than
  inventing mining, is what Prospecting models.
- Drawing metal from ore needs sustained heat and a reducing fuel, which is why
  the furnace is tied to Controlled Firing and pays Wood for charcoal-like heat.
  The Stone consumed stands in for crushed ore; no separate ore stock is modelled.
- Pure copper is soft, so early artisans worked it cold and by annealing into
  axes and picks that softened wood and soft stone. The metal spent buys the
  first tools; better alloys are a later step.

Local untrained clay, prepaid Wood, consumed Stone, Study-worker tending,
universal storage multiplication, fixed yield, compressed time and the Copper
Working bonus are game abstractions. The 10-Metal discovery cost is a designed
first-tool choice, not a claim that toolworking depends on smelted metal.

## Verification and evidence

At application head f05766e: `npm run check` passed formatting/lint/strict types,
199 unit tests and production build. Full production-build Chromium passes locally;
the metals e2e route researches the whole branch, pays for a smelt, pauses and
resumes a saved job, hides time without advancing and works Copper.

Nine new pure cases cover pay-once/stone/duplicate starts, the research tradeoff,
saved-partition equivalence, the fixed recipe, held output when storage fills,
material-storage capacity, Metal-spent copper working, and malformed jobs. The
browser route discovers Prospecting and Smelting, builds a Furnace, pays Wood and
Stone for a smelt, releases all Study hands so saved time does not progress it,
restores hands, completes a batch, repeats to fund Copper Working, hides twice,
inspects the Furnace and exports/reloads/imports an active smelt. Existing
firing, preservation, save/model, tooltip, keyboard and touch journeys pass.

Balance remains provisional.
