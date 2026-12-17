# Bronze Working: an advanced metallurgy upgrade

## Task and current state

Task: add the next step of the Metals branch — **Bronze Working** — an advanced
technology discovery that follows Copper Working and widens the tool gains across
the village. It continues the material-process slice line (kiln, food
preservation, fibre) through the settlement layer, and sits beside the
ecology/seasonal slice (leaning season, irrigation). Backlog direction: expand
researched interacting technology families; this is a bounded, well-scoped
advanced-tech leap on a branch the player already reaches. Approved by the owner's
"more advanced tech and more content" direction, following game balance and
principles. Coefficients are implementation-selected, provisional balance.

The game implementation is in the working tree on top of the irrigation head.
Acceptance mirrors the metals and lean handoffs: a discovery reachable only after
Copper Working, a real material cost, boosts that apply the moment it is learned,
no grind, save round-trips unchanged, and browser evidence.

Out of scope: a new resource chain, a new job category, a new building, a second
alloy, automatic consequences, human learning, or offline progress. Touch points:
typed settlement content, the pure yield kernel, an existing campaign field
(discoveries), unit and browser evidence and context.

## What the player does

1. After working Copper, a village that has melted and spent Metal can alloy it
   into Bronze — a harder tool metal that can also be cast.
2. Research **Bronze Working**, spending twenty Knowledge and twenty Metal.
3. Its axes, picks and plough-tips boost Woodcutting and Stoneworking further, and
   the agricultural tools raise Farming too. The gains stack on the existing
   Copper Working, seed-selection and irrigation boosts.

There is no deadline and no queue: Bronze Working simply becomes available once
Copper Working is learned and the cost can be paid, like every other discovery.

## Rules

| Step           | Spend        | Unlocks                                           |
| -------------- | ------------ | ------------------------------------------------- |
| Bronze Working | 20 Knowledge | Woodcutters +75%, Stoneworkers +75%, Farmers +25% |

The multiplier is applied in `campProductivity` the moment the discovery is
recorded, so it takes effect on the next worker reassignment and on save/reload.
It multiplies, rather than replaces, the Copper Working (+50%) and other farming
boosts.

## Connected technologies

Bronze Working sits directly above **Copper Working** on the Metals branch. Copper
axes and picks first raised Woodcutters and Stoneworkers by fifty percent; bronze —
copper alloyed with tin — is harder and can be melted and cast, so the tools, picks
and plough-tips improve further and reach the farm as well. It builds on
**Seed Selection** (which doubles Farmers) and the **irrigation** capability, so the
whole farming line converges on one advanced-tool gain. No other branch is touched,
and nothing here changes the Smelting furnace, fuel, or Metal economy.

## Save and engine contract

No schema change. Discoveries are stored as plain booleans in
`human.discoveries`, so recording Bronze Working changes only one flag and old
camps gain it naturally once reachable. `canDiscover` gates it on the Copper
Working requirement, the twenty Metal input against storage, and the twenty
Knowledge, exactly as it gates every other discovery; `validHumanCamp` validates
the discovery flag with the rest. No migration is needed.

`discoverCamp` deducts the Knowledge and Metal and marks the discovery;
`campProductivity` applies the three multipliers via the existing `has(camp, ...)`
check, so the boosts are recomputed on every render and preserved through
reload. The colony, economy, learning models and adoption checks are unchanged.

Primary files: [content](../src/content/settlement.ts), [kernel and
validation](../src/engine/settlement.ts), [pure regressions](../src/engine/metals.test.ts)
and [browser journey](../tests/e2e/metals.spec.ts).

## Historical sources and simplifications

- Bronze is copper alloyed with tin (or, early on, arsenic); the alloy is harder
  and, crucially, can be melted and cast in a kiln, which let tools, picks and
  plough-tips be made in quantity rather than cold-worked one at a time. Tin ore is
  itself found by reading the quarries, which is why bronze historically follows
  copper and smelting rather than preceding it.
- These boosts model bronze's documented reach into woodworking, soft-stone tool
  making and agricultural work (plough tips), not a precise measured factor. The
  fifty-to-seventy-five percent wood/stone gain and the twenty-five percent farming
  gain, the twenty-Knowledge price and the twenty-Metal alloying cost are game
  abstractions. Real bronze working depended on tin trade networks, furnace heat
  and smithing skill.

## Verification and evidence

At the irrigation head plus the working tree: `npm run check` passed formatting,
lint and strict types; **215 unit tests** passed (ten in `metals.test.ts`,
including the Bronze Working unlock, input/knowledge gate, the ×1.75/×1.75/×1.25
boosts and a save/reload round-trip); and the production build succeeded. The
full production-build Chromium e2e suite passed (63/63): the metals journey works
Copper, alloys a further batch of Metal, researches Bronze Working, and the
discovery round-trips through export/reload/import unchanged; the settlement,
shell and building-details journeys pass, with the farm build preview's per-farmer
rate reading `2.44 Food/s each` once bronze is researched.

Balance remains provisional.

## Next handoff

Owner playtest of the bronze tool gains against the copper baseline, and whether
the twenty-Metal alloying cost reads as the right gate, comes next. Continue the
material-process or technology line with another connected, tested slice — a
second alloy, a storage/transport upgrade, or a village civic — or another ecology
opportunity. Keep the manual economy, existing saves, one discovery per research
step, no offline progress and strict adoption checks. Deployment remains unapproved.
