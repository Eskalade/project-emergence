# Crop Rotation

## Task and current state

Task: add the final farming refinement of the Food branch — **Crop Rotation** —
a discovery that keeps the soil productive so the bronze plough-tips and
irrigation bonuses keep paying out. Backlog direction: continue the material and
ecological lines with one more connected, tested slice. Approved by the owner's
"more content, following game balance and principles" direction; the knowledge
price and the twenty-five percent boost are implementation-selected,
provisional balance.

The game implementation is on the working tree `codex/crop-rotation`, branched
from `origin/main` (which already carries kiln firing, food preservation, fibre
weaving, metals and the early village techniques). Acceptance mirrors the other
discovery slices: a discovery reachable only after Irrigation Channels, a real
Knowledge cost, a farming boost that applies the moment it is learned, no grind,
save round-trips unchanged, and browser evidence.

Out of scope: a new resource, job category, building, second alloy, automatic
consequences, human learning or offline progress. Touch points: typed
settlement content, the pure yield kernel, an existing campaign field
(discoveries), unit and browser evidence and context.

## What the player does

1. After establishing the village and learning Seed Selection and Irrigation
   Channels, a village that keeps a Stoneworker supplied can study **Crop
   Rotation**.
2. Research it, spending forty Knowledge. No Metal or other material is spent —
   it is a farming practice, not an alloy.
3. Its rotated and fallowed grounds boost Farmers a further twenty-five percent,
   stacking on Seed Selection, Irrigation Channels and any later irrigation
   capability.

There is no deadline and no queue: Crop Rotation simply becomes available once
Irrigation Channels is learned and the forty Knowledge is ready, like every
other discovery.

## Rules

| Step          | Spend    | Unlocks                                                 |
| ------------- | -------- | ------------------------------------------------------- |
| Crop Rotation | 40 Know. | Farmers +25% Food · rotating crops keep soil productive |

The multiplier is applied in `campProductivity` the moment the discovery is
recorded, so it takes effect on the next worker reassignment and on
save/reload. It multiplies rather than replaces the Seed Selection, Irrigation
Channels and other farming boosts.

## Connected technologies

Crop Rotation sits at the end of the Food farming line. **Cultivation** unlocks
the Farm; **Seed Selection** doubles Farmers; **Irrigation Channels** raises
Farmers fifty percent while at least one Stoneworker is supplied; **Bronze
Working** raises Farmers a further twenty-five percent. Crop Rotation adds its
own twenty-five percent on top, so the whole line converges on one sustained
yield gain.

| Technique           | Knowledge | Prerequisites                    | Effect                               |
| ------------------- | --------- | -------------------------------- | ------------------------------------ |
| Cultivation         | 6         | —                                | Farm                                 |
| Seed Selection      | 10        | Cultivation                      | Farmers ×2 Food                      |
| Irrigation Channels | 32        | Seed Selection + Pottery Vessels | Farmers +50% Food with a Stoneworker |
| Bronze Working      | 20        | Copper Working                   | Farmers +25% Food                    |
| Crop Rotation       | 40        | Irrigation Channels              | Farmers +25% Food                    |

## Save and engine contract

No schema change. Discoveries are stored as plain booleans in
`human.discoveries`, so recording Crop Rotation changes only one flag and old
camps gain it naturally once reachable. `canDiscover` gates it on the Irrigation
Channels requirement, the forty Knowledge, and no input, exactly as it gates
every other discovery; `validHumanCamp` validates the discovery flag with the
rest. No migration is needed.

`discoverCamp` deducts the forty Knowledge and marks the discovery;
`campProductivity` applies the farming ×1.25 via the existing `has(camp, ...)`
check, so the boost is recomputed on every render and preserved through reload.
The colony, economy, learning models and adoption checks are unchanged.

Primary files: [content](../src/content/settlement.ts), [kernel and
validation](../src/engine/settlement.ts), [pure regressions](../src/engine/crop.rotation.test.ts)
and [browser journey](../tests/e2e/crop-rotation.spec.ts).

## Historical sources and simplifications

- Alternating crops — cereals with legumes that restore nitrogen, or leaving a
  field fallow — lets the same land feed people year after year instead of being
  worked to exhaustion. Bronze plough-tips turned the soil; crop rotation kept it
  fertile. These practices predate and outlast any single civilization.
- The forty-Knowledge price and the twenty-five percent yield gain are game
  abstractions of a multi-year transition in actual agricultural history. Real
  rotation systems, their yields and their spread varied widely by region and
  era.

## Verification and evidence

At working tree `codex/crop-rotation` (branched from `origin/main`):
`npm run check` passed formatting, lint and strict types; **199 unit tests**
passed (two new in `crop.rotation.test.ts`, covering the Irrigation Channels
gate, the forty-Knowledge cost, the ×1.25 farming boost and a save/reload
round-trip); and the production build succeeded. The full production-build
Chromium e2e passed (**57/57**), including a new journey where a village
researches Crop Rotation, the Farm's per-worker yield climbs by a quarter, and
the discovery survives export/reload/import and hidden time.

The farming cross-check also lands in `nearby-costs`, where a fully discovered
village now shows `2.44 Food/s each` per Farmer (`0.65 × Seed Selection ×
Irrigation × Crop Rotation`), up from `1.95` before this slice.

## Next handoff

Owner playtest of the sustained farming yield against the rest of the Food line
comes next. Continue a sourced preservation, fibre or ecology slice with useful
material interactions. Define a delayed ecological choice and fresh comparison
protocol before implementing human learning. Keep manual economy, existing saves,
one discovery per research step, no offline progress and strict adoption checks.
Deployment remains unapproved.
