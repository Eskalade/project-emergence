# Leaning season: harvest now, let the land recover

## Task and current state

Task: add a gated delayed-choice camp event — the leaning season — a harvest-now
versus recover planning problem after the metals slice. Backlog: the settlement
expansion's land-management direction and the D49 "woodland management and
regrowth" candidate, which names exactly this trade-off. Approved by the owner's
direction for seasonal/regrowth choices; the specific coefficients are
implementation-selected, provisional balance.

The game implementation is in the working tree (uncommitted) on top of the
metals smelting head `66b4ee1`. Acceptance mirrors the kiln and metals handoffs:
a gated opportunity, an immediate gain plus a scheduled ecological consequence,
a second choice that spends for wood and stone and a future rebound, a free
decline, consequences that fire on their own clock independent of the next
opportunity, no grind, save round-trips unchanged, and browser evidence.

Out of scope: a new resource chain, discovery branches, new job categories,
automatic consequences at arbitrary times, human learning, permanent traditions,
and any offline progress. Touch points: typed settlement content, pure settlement
kernel, optional campaign fields, compact dashboard line, unit/browser evidence
and context.

## What the player does

1. A village that has a forager is offered a leaning season: the ground leans
   heavy with use — take now, or let the land recover.
2. Choose one option:
   1. **Harvest richly now** — take twenty-four Food at once; over-gathering
      leaves a scheduled drain of twelve Food ninety seconds later.
   2. **Rotate the grounds** — spend six Food now for ten Wood and six Stone, and
      let the recovered land pay back eighteen Food ninety seconds later.
   3. **Decline** — nothing changes.
3. The scheduled consequence lands on its own clock, independent of when the next
   opportunity appears, and only while the village is visible. Hidden or offline
   time holds it without paying catch-up.

There is one opportunity at a time, free decline, and no deadline. A scheduled
drain never removes an older, unrelated stock, and a scheduled gain never grows
past capacity.

## Lean rules

| Choice             | Spend  | Immediate          | Delayed (+90s) |
| ------------------ | ------ | ------------------ | -------------- |
| Harvest richly now | none   | +24 Food           | −12 Food       |
| Rotate the grounds | 6 Food | +10 Wood, +6 Stone | +18 Food       |
| Decline            | none   | none               | none           |

The delayed line is scheduled when the choice is made, at
`simulationSeconds × 1000 + delayMs`, and reported in the dashboard next to each
option as "delayed {line}", alongside the immediate trade.

Delayed consequences are gated, not discovered: the lean appears only where a
village exists and at least one forager works, and it never replaces the ordinary
foraging, woodcutting and observer events. Automatic consequences continue while a
pending lean choice is held; there is no modal or growing queue.

## Connected technologies

None. The leaning season is not a discovery branch; it is a gated opportunity
governed by what the village already has — a village and a forager — rather than a
Knowledge purchase. It sits alongside the established branches without adding to
them.

## Save and engine contract

Schema adds an optional `human.worldEvents.delayed` checkpoint:
`{ at: number; event: string; gain: EventStock } | null`. Absent it reads as
null; old camps are not rewritten on render/load.

The schedule is stored in milliseconds: `at` equals the simulation moment the
choice was made plus the choice's `delayMs`. Firing runs in `advanceCampEvents`,
independent of the next draw, once the simulation reaches
`simulationSeconds × 1000 + 1e-6 >= at`, and only while the village is visible;
hidden or offline time leaves the checkpoint unchanged. Positive gains cap at
capacity and negative drains floor at zero, matching the immediate `give`, so a
drain never deletes a holding and a gain never overflows storage.

Validation accepts a well-formed delayed checkpoint — `at` finite and
nonnegative, a known event id, a finite event stock — and rejects malformed ones
non-destructively; an old checkpoint that never carried the field still
validates. The choice preview exposes the delayed line even for a cost that
cannot yet be met, flagged unaffordable. The dashboard appends " · delayed" to a
choice whenever its delayed gain has a nonzero entry.

`advanceCamp` runs regular production, then events for each explicit 250ms step;
events schedule the delayed checkpoint and the next draw. Pausing, export,
reload, import, earlier chapters and hidden/offline time retain the checkpoint
without wall-clock advancement. The biological colony, saved models and adoption
checks remain unchanged.

Primary files: [content](../src/content/campEvents.ts), [kernel and
validation](../src/engine/campEvents.ts), [view](../src/ui/SettlementView.tsx),
[pure regressions](../src/engine/campEvents.test.ts) and [browser
journey](../tests/e2e/camp-events.spec.ts).

## Historical sources and simplifications

- Regenerative land management and fallow appear across pastoral and foraging
  societies: harvest a patch heavily while it is productive, then leave it to
  recover so it rebounds next season. The D49 settlement package names "woodland
  management and regrowth practices — harvest now versus sustain future supply,
  creating a delayed planning problem" as the intended direction this slice
  models.
- Over-gathering depleting a patch and letting it recover are the designed
  shape of the trade-off, not a claim about any specific historical timing. The
  ninety-second compression and the fixed twenty-four/six-ten-six/ten-six/
  eighteen coefficients are game abstractions; real recovery depends on soil,
  rainfall, species and rotation length.

## Verification and evidence

At the metals smelting head `66b4ee1` plus the working tree: `npm run check`
passed formatting/lint/strict types, 207 unit tests and production build. Full
production-build Chromium passes locally; the lean e2e route covers all four
paths — the offered opportunity and its delayed lines, harvest with its
scheduled drain and save round-trip, the drain held while hidden and landing on
its own clock, the rotate choice spending food for wood and stone plus a future
rebound, and a clean decline.

Eight new lean cases in `campEvents.test.ts` cover the harvest drain, the rotate
rebound, firing on its own clock rather than at the next opportunity, the
checkpoint surviving save/reload, draining at zero and capping a gain, the
unaffordable-but-previewed delay line, malformed-checkpoint validation, and
village-and-forager gating; seven earlier settlement cases cover seeded timing,
pending retention, pool eligibility, windfall separation and non-destructive
validation. The browser route offers the lean, screenshots the decision at
desktop and two phone widths, harvests, exports/reloads/imports, hides the drain,
rotates and declines. Existing opening, event, save/model, tooltip, keyboard and
touch journeys pass.

Balance remains provisional.

[Raw checkpoint actions/state](../output/camp-events/observations.json) and
[decision desktop](../output/camp-events/decision-desktop.png)/[phone](../output/camp-events/decision-phone.png)
captures are retained. The scripted route starts from a one-forager village with
nothing else to make the lean the only candidate; the scheduled drain is due at
the choice's sim time plus ninety active seconds. These are disposable
village-checkpoint captures, not fresh-start durations or evidence of owner
enjoyment.

## Next handoff

Owner playtest of the harvest-now against recover decision and the ninety-second
delay weight comes next. Continue a sourced preservation or fibre slice with
useful material interactions, or a fresh seasonal opportunity. Keep the manual
economy, existing saves, delayed consequences only while visible, no offline
progress and strict adoption checks. Deployment remains unapproved.
