# D51: kiln firing and brick construction

## Task and current state

Task: add a manual material-production choice and connected construction after the D50 village techniques. Backlog: D50 material-process roadmap and D51 continued-code request. Approved by the owner's D50/D51 direction; the particular content and coefficients are implementation-selected, provisional balance.

The game implementation is merged in PR20 (main4a15573), following the nearby-cost fix in PR19. Final application head ef6080a passed CI49886919576. This guide restores the implementation contract after a documentation update accidentally replaced it with status text. The correction changes no game code.

Acceptance: exact prepaid fuel; saved active-only work; a real research/labour tradeoff; no duplicated or lost output; repeatable brick-funded buildings; meaningful experience reveals; unchanged older campaigns/models; accurate nearby costs and browser evidence.

Out of scope: separate Clay currency, new job categories, automatic research/construction, human learning, seasons, dependencies, prestige and deployment. Touch points: typed settlement content, pure settlement kernel, optional campaign fields, compact controls/dashboard, unit/browser evidence and context.

## What the player does

1. Discover Moulded Bricks, then build Kilns and assign Study workers.
2. Choose4,20 or100 Bricks and explicitly pay the displayed Wood fuel cost.
3. Assigned Study workers up to the Kiln count tend that job, temporarily forgoing their Knowledge output. Spare Study workers continue researching and can support Apprenticeship. Worker assignments do not move automatically.
4. Releasing workers or losing food fulfillment slows/pauses the paid job safely. More Kilns help only with available assigned labour. The UI previews the current wait and research tradeoff before payment.
5. A completed, credited batch reveals Masonry. Stored gifts/imported Bricks alone do not establish that practical experience.
6. Spend Bricks on housing, material storage and Libraries; choose between more production infrastructure and continued research.

There is one chosen job at a time. No recurring unattended fuel drain, automatic purchases or offline work. The temporary unstarted batch selection resets to the smallest choice on reload; an already paid job retains its batch size and exact progress.

## Firing rules

| Per batch     | Base              | After Insulated Kilns |
| ------------- | ----------------- | --------------------- |
| Output        | 4 Bricks          | 4 Bricks              |
| Upfront fuel  | 6 Wood            | 4 Wood                |
| Work required | 30 worker-seconds | 24 worker-seconds     |

Choose1/5/25 batches. Shared Measures discounts buildings, not this fuel recipe. Requirements are captured when starting, so buying insulation does not rewrite a paid job. One fed tender contributes one second of work per active second; ordinary food fulfillment throttles work. Simulation resolution remains250ms.

The camp has accessible clay modelled without a separate stock; Wood pays for fuel. Stone is not converted into brick. Tending uses existing Study assignments as temporarily reassigned practical specialists, rather than introducing another job category. While tending, those workers neither generate Study Knowledge nor sustain Apprenticeship; spare scholars still do.

A new job requires capacity for its whole output. If capacity disappears later, finished goods remain in the ready job until space returns. Tenders resume research while it waits. An active simulation step then credits the output exactly once and clears the job. Earlier over-cap holdings are never clamped away. `campRates` excludes these discrete completions; the dashboard says Firing, Paused, Ready or Made in Kilns instead of suggesting continuous Brick production.

## Connected technologies

All follow the established village and remain explicit Knowledge purchases. Dependencies are gameplay sequencing, not universal historical chronology.

| Technique         | Knowledge | Prerequisites                                                     | Effect                                               |
| ----------------- | --------- | ----------------------------------------------------------------- | ---------------------------------------------------- |
| Moulded Bricks    | 24        | Controlled Firing + Shared Measures                               | Kilns and firing; finish a batch to reveal Masonry   |
| Masonry           | 36        | Moulded Bricks + Timber Joinery +4 actually fired/credited Bricks | Brick Houses                                         |
| Storehouse Design | 32        | Moulded Bricks + Basketry                                         | Storehouses                                          |
| Scribe Training   | 40        | Written Records + Moulded Bricks                                  | Libraries                                            |
| Insulated Kilns   | 44        | Masonry + Pottery Vessels                                         | Future jobs use4 Wood and24 worker-seconds per batch |
| Bonded Brickwork  | 50        | Masonry + Shared Measures                                         | Existing and future Brick Houses house8 instead of6  |

The six techniques cost226 Knowledge in total. Their discovery records retain actual active time, population and productive work context, including kiln tenders where relevant. No human learner or training-data sufficiency is claimed.

## Repeatable construction

Base prices below precede count growth and Shared Measures. All Wood/Stone/Brick components are paid atomically. Ordinary price growth is1.15 per copy; Shared Measures multiplies each component by0.8 before rounding up.

| Building    | Wood | Stone | Bricks | Effect                                                      |
| ----------- | ---- | ----- | ------ | ----------------------------------------------------------- |
| Kiln        | 24   | 16    | 0      | One simultaneous tending place; needs assigned Study labour |
| Brick House | 6    | 4     | 8      | +6 housing, or8 with Bonded Brickwork                       |
| Storehouse  | 8    | 0     | 12     | Wood/Stone/Brick storage×1.4 per copy                       |
| Library     | 16   | 0     | 12     | +2 Study slots and75 Knowledge storage per copy             |

Brick capacity starts40 and shares Storeyard/Storehouse/container multipliers. Existing Hearths, Workshops, Granaries and Wood Camps remain repeatable. Meeting Hall remains a singular milestone. Numeric accounting retains the existing safe-number limit; there is no authored three-copy ceiling.

Housing research applies its retrofit above the current recorded housing floor, so a larger legacy/imported housing value cannot swallow the promised improvement. It never grants population or duplicate research benefits.

## Save and engine contract

Schema2 adds optional `human.resources.bricks`, `human.produced.bricks` and `human.firing`. Absent Brick values read as zero; old camps are not rewritten on render/load. Zero-cost Brick components never fabricate a Brick stock during unrelated purchases.

Version1 firing stores `batches`, `output`, `workLeft` and `woodPaid`. Validation requires1/5/25 batches, four output per batch, finite nonnegative remaining work within30 seconds per batch, and recorded fuel of4 or6 Wood per batch. Nonfinite/negative stock and malformed metadata are rejected by the canonical save loader. Output credited from this process alone increments the optional actual-fired counter; gifts/stored imports do not.

`advanceCamp` runs regular production, then firing, then events for each explicit250ms step. Firing uses that step's prior workforce/food fulfillment. `studyWorkers` subtracts tending labour from research; `kilnCrew` releases it once the job is ready. Pausing, export, reload, import, earlier chapters and hidden/offline time retain the paid job without wall-clock advancement. The biological colony, saved models and adoption checks remain unchanged.

Primary files: [content](../src/content/settlement.ts), [kernel](../src/engine/settlement.ts), [validation](../src/engine/campaign.ts), [view](../src/ui/SettlementView.tsx), [pure regressions](../src/engine/firing.test.ts) and [browser journey](../tests/e2e/kiln.spec.ts).

## Historical sources and simplifications

- [Encyclopaedia Iranica: Brick](https://www.iranicaonline.org/articles/brick-blocks-of-tempered-mud/) describes moulded tempered earth, sun-dried versus kiln-fired bricks and regional construction. Its Mesopotamian and Iranian examples have different timings; do not treat this game's sequence as a worldwide timeline.
- [Ashmolean: firing processes](https://islamicceramics.ashmolean.org/Technology/firing.htm) explains lasting physical/chemical clay changes and the importance of fuel, loading and airflow. It supports the mechanism, not the game's exact fuel/time savings.
- [French Ministry of Culture: brick glossary](https://archeologie.culture.gouv.fr/khorsabad/en/glossary/brick) distinguishes sun-dried and fired Mesopotamian bricks. Its search excerpt was available; opening the full page required JavaScript/cookies. Iranica and Ashmolean were read directly.

Local untracked clay, prepaid Wood, Study-worker tending, universal storage multiplication, fixed housing, insulation savings and compressed time are game abstractions. The Library's brick cost is a construction choice, not a claim that writing depends on fired bricks.

## Verification and evidence

At application head ef6080a: `npm run check` passed formatting/lint/strict types,185 unit tests and production build. Full production-build Chromium54/54 passed locally in34.1s on isolated4184; exact-head CI49886919576 passed. The unchanged biological learning worker's SHA256 matches the preceding release.

Eight new pure cases cover fuel/duplicate/invalid starts, actual research loss, spare scholars, paused work, partition/save equivalence, captured insulation requirements, retained ready output, atomic purchases, housing retrofits, experience reveals and malformed records. The browser route buys all six techniques, fires40 Bricks, constructs a House/Library/Storehouse, pauses/releases labour, hides120 seconds without advancement, and exports/reloads/imports an active paid job. Existing opening, save/model, tooltip, keyboard and touch journeys pass.

A final navigation regression was reproduced and fixed: a pinned portal in the preserved colony must follow the Structures tab's visibility. The original purchase/close assertions remain, with added hiding and retained-pin-on-return checks.

[Raw checkpoint actions/state](../output/kiln-construction/observations.json) and [desktop](../output/kiln-construction/production-desktop.png)/[phone](../output/kiln-construction/production-phone.png) captures are retained. The scripted post-D50 checkpoint starts with100 Knowledge and an established workforce; its last new technique is reached at171 active seconds, including10 deliberately paused active seconds. These are not fresh-start durations or evidence of owner enjoyment. Balance remains provisional.

## Next handoff

Owner playtest of nearby costs and the research-versus-firing decision comes next. Continue a sourced preservation or fibre slice with useful material interactions. Define a delayed ecological choice and fresh comparison protocol before implementing human learning. Keep manual economy, existing saves, no offline progress and strict adoption checks. Deployment remains unapproved.
