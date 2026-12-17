# Open irrigation channels: a once-only farming project

## Task and current state

Task: add a gated, once-only delayed-choice camp event — the irrigation project,
a one-time material investment that unlocks a permanent farming capability. This
follows the leaning-season slice on the same delayed-choice engine: a village
with spare wood and stone opens channels to hold the river's bounty through the
dry stretch, rather than taking a quick harvest. Backlog direction: cultivation
and irrigation (farming); the D49 settlement package names both the food-pressure
gate and the "project" shape — an infrastructure investment that opens a
capability, not a discovery branch. Approved by the owner's direction for a
seasonal, food-gated farming project; coefficients are implementation-selected,
provisional balance.

The game implementation is in the working tree on top of the leaning-season head.
Acceptance mirrors the lean and metals handoffs: a food-gated opportunity, an
immediate material cost, a capability that unlocks on its own clock, a free
decline, a project that never reappears once resolved, no grind, save
round-trips unchanged, and browser evidence.

Out of scope: a new resource chain, discovery branches, new job categories,
automatic consequences at arbitrary times, human learning, permanent traditions,
and any offline progress. Touch points: typed settlement content, pure settlement
kernel, optional campaign fields, compact dashboard line, unit/browser evidence
and context.

## What the player does

1. A village whose farms cannot keep pace with its people is offered the project:
   with spare wood and stone, open channels to hold the river's bounty through the
   dry stretch.
2. Choose one option:
   1. **Open the channels** — spend forty Wood and thirty-two Stone now; the
      capability lands eighty seconds later and boosts every Farmer's yield by a
      third, permanently.
   2. **Decline** — nothing changes.
3. The unlock lands on its own clock, independent of when the next opportunity
   appears, and only while the village is visible. Hidden or offline time holds
   it without paying catch-up. Once a village commits, the opportunity never
   reappears.

There is one opportunity at a time, free decline, and no deadline. The project is
offered only while the village's own foraging and farming cannot meet demand (the
dry stretch that makes holding the river worthwhile), so it rewards a real
planning squeeze rather than merely when farms happen to exist.

## Lean rules

| Choice        | Spend             | Immediate | Delayed (+80s)               |
| ------------- | ----------------- | --------- | ---------------------------- |
| Open channels | 40 Wood, 32 Stone | none      | permanent +30% Farming yield |
| Decline       | none              | none      | none                         |

The capability is scheduled when the choice is made, at
`simulationSeconds × 1000 + delayMs` (a constant 80s), and reported in the
dashboard next to the option as "unlocks Irrigation", alongside the material cost.

The project is gated, not discovered: it appears only where a village exists, at
least one Farmer works, the village is hungry, and the project has not yet been
committed. It never replaces the ordinary foraging, woodcutting, lean and
observer events. Automatic consequences continue while a pending choice is held;
there is no modal or growing queue.

## Connected technologies

Irrigation stacks on the farming path already in place. Cultivation's seed
selection doubles a Farmer's output, and the `human.irrigation` discovery adds a
fifty percent bonus to Farmers while a Stoneworker is staffed — both are
Knowledge purchases. This project is separate: it is the infrastructure slice the
backlog's "project" intent asked for, opening a permanent capability that multiplies
every Farmer's yield by one point three. The three boosts add together; the
project is the durable foundation the techniques build on, not a discovery branch.
It appears only while food is a genuine squeeze (demand is
`population × 0.1/s`; production is `foragers × 0.4/s + farmers × 0.65/s`), so the
reward is earned where the village actually needs it.

## Save and engine contract

Schema adds an optional `human.settlementProgress.irrigation` flag: `boolean |
absent`. Absent it reads as unlocked-absent (no effect); old camps are not
rewritten on render/load.

The capability is stored on the camp as progress: `{ revealedDiscoveries,
populationPeak, villageEstablished, irrigation?: boolean }`. When present and
true it multiplies the base Farming yield by one point three in
`campProductivity`.

`validHumanCamp` accepts the flag only when present it is a boolean
(`Object.hasOwn(progress, 'irrigation') && typeof progress.irrigation !==
'boolean'` rejects a malformed one); a settlement progress object that never
carried the field still validates.

`validCampEvents` accepts a well-formed delayed grant checkpoint — a known event
id, a finite event stock, and a `grant` that names a known capability — and
rejects malformed ones non-destructively.

Capability ids live in content as a small `campCapabilities` list, with a
`CampCapabilityId` literal type and a `capabilityName` label the dashboard uses, so
the engine never hard-codes the string "Irrigation".

The project is offered through the usual pool: a `dry?` flag keeps it to the food-
pressure window (`foodUnderPressure`) and a `once?` flag records the resolved
`id/choice` so it never reappears. Resolving the choice spends the materials up
front, clears the pending choice, and schedules the grant on its own clock. Firing
runs in `advanceCampEvents`, independent of the next draw, once the simulation
reaches `simulationSeconds × 1000 + 1e-6 >= at` and only while the village is
visible; hidden or offline time leaves the grant's record unchanged until the
village returns.

`advanceCamp` runs regular production, then events for each explicit 250ms step;
events schedule the grant and the next draw. Pausing, export, reload, import,
earlier chapters and hidden/offline time retain the checkpoint without
wall-clock advancement. The biological colony, saved models and adoption checks
remain unchanged.

Primary files: [content](../src/content/campEvents.ts), [kernel and
validation](../src/engine/campEvents.ts), [view](../src/ui/SettlementView.tsx),
[pure regressions](../src/engine/campEvents.test.ts) and [browser
journey](../tests/e2e/camp-events.spec.ts).

## Historical sources and simplifications

- Holding water through the dry season is the shape of irrigation across early
  farming societies — Mesopotamian canal fields, Nile basin basins, and the arid
  frontier communities that built channels precisely where the rain would not
  come. The intended direction is infrastructure that converts a scarce, seasonal
  supply into something the village can count on, which is the project this slice
  models.
- Opening channels is a capital investment, not a harvest: wood and stone are
  spent once for a permanent yield gain, and it is worthwhile only when the village
  is already feeling the squeeze. The forty/thirty-two cost and the eighty-second
  compression and the one-point-three multiplier are game abstractions; real
  irrigation depends on hydrology, soil, labour and maintenance.

## Verification and evidence

At the leaning-season head plus the working tree: `npm run check` passed
formatting/lint/strict types, 214 unit tests and production build. Full
production-build Chromium passes locally; the irrigation e2e route covers all
three paths — the offered opportunity and its cost and "unlocks Irrigation" line,
opening with the scheduled grant and save round-trip, the grant held while hidden
and landing on its own clock, and a clean decline.

New irrigation cases in `campEvents.test.ts` cover the food-pressure offer gate,
the material spend and grant schedule, the capability firing on its own clock, the
thirty percent yield boost, the project never reappearing once resolved, the grant
line and the unaffordable preview, and well-formed versus malformed grant
checkpoint validation. The browser route offers the project from a hungry village,
screenshots the decision, opens the channels, exports/reloads/imports, hides the
grant, and declines. Existing opening, event, save/model, tooltip, keyboard and
touch journeys pass.

Balance remains provisional. The gate targets a village whose foraging and farming
cannot meet demand; a village with enough farmers never sees the project, so the
reward tracks a genuine food squeeze rather than merely a built farm.

## Next handoff

Owner playtest of the now-versus-later channel investment and the eighty-second
grant weight comes next. Continue a sourced material slice with useful
interactions — a preservation, fibre, or metal branch — or a fresh seasonal
opportunity. Keep the manual economy, existing saves, delayed consequences only
while visible, the once-only projects never reappearing, no offline progress and
strict adoption checks. Deployment remains unapproved.
