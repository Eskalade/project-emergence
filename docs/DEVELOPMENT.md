# Development guide

[L6.4 intermittent production](L64_CADENCE.md) — Check productionWait and idleReason in counsel.ts. Session timings come from actual repeat uses. Use counsel.test.ts and heritage.spec.ts to compare intermittent work and genuine blockages.

## L6.3 context

[L6.3 changing priorities](L63_REPEATS.md) — See counsel.ts idleReason and redirect. Retargeting during recovery must never call decide. Retain the session-only focus, saved wait and explicit fuel action. Cover with counsel.test.ts and heritage.spec.ts.

## L6.2 context

[L6.2 Council focus](L62_FOCUS.md) — Use councilFocus only in live settlement steps. Check counsel.test.ts and heritage.spec.ts. Session permission must never survive reload. Keep the last saved decision and exclude assisted timings from Guild estimates.

## L6.1 context

[L6.1 council decisions](L61_COUNSEL.md) — Engine counsel.ts builds contextual options and rechecks the chosen key on use. Keep assisted orders marked through delivery and excluded from Guild duration fitting. Run counsel.test.ts and heritage.spec.ts.

## L6 context

[L6 memory](L6_MEMORY.md) — Engine heritage.ts observes completed work after production and before dispatch. Record Council misses after resolution and Artisan results before removing permission. Keep preview projections isolated. Run heritage.test.ts, manufacturingRoute.test.ts and tests/e2e/heritage.spec.ts.

## L5 context

[L5 institutions](L5_INSTITUTIONS.md) — See engine/merchant.ts, forestry.ts, authority.ts and settlement.ts, with ui/Institutions.tsx. Preserve delayed trade feedback, every switch penalty, paid jobs and grid protections. Use new holdouts after this report. Run merchant, forestry, grid, institutions browser and full regression checks.

## L4 context

[L4 delegation](L4_DELEGATION.md) — See engine/delegation.ts for session-only approval, settlement.ts for active dispatch and manual precedence, and ui/ArtisanGuild.tsx for review. Preserve L3 and forestry gates. Rerun guild.test.ts, guild.spec.ts and both full suites. The L4 report lists spent seeds.

## L3 context

[L3 Artisan Guild](L3_GUILD.md) — See engine/guild.ts for isolated rehearsals, guild.worker.ts for the local worker and ui/ArtisanGuild.tsx for manual inspection. Run guild.test.ts and guild.spec.ts. Preserve comparison controls, use fresh seeds before retuning, check active-only execution and never bypass actual purchase checks.

## L2 context

[L2 Council](L2_COUNCIL.md) — See engine/council.ts for bounded local records and settlement.ts for forecastCamp and minute boundaries. Keep forecasts separate from advanceCamp event draws. Run council and manufacturingRoute tests, plus the Council browser rescue on mobile and desktop.

## L1 context

[L1 memory](L1_MEMORY.md) — See engine/memory.ts and settlement.ts for validation, ten-second sampling and delivery timing. UI comparison marks are temporary. Test old saves, time partitions, window limits, goal dependency recovery, guarded queues, grid and labour signals, all campaign timings and browser journeys when modifying this path.

## F5 context

[F5 traditions](F5_TRADITIONS.md) — Use engine/traditions.ts to derive eligibility and handle switches. Keep event content in content/campEvents.ts, draw rules in engine/campEvents.ts and price displays consistent with engine previews. Run the twelve-route comparison and both forestry history checks when changing event weights or rewards.

## F4 context

[F4 projects](F4_PROJECTS.md) — Use engine/projects.ts for works and flight actions, settlement.ts for shared slots and time, and PublicWorks for both views. Preserve optional v1 state, per-flight limits, no idle service spending and post-arrival scanning. Compare the staged and upfront branches in manufacturingRoute.test.ts.

## F3 context

[F3 manufacturing](F3_LINES.md) — Use engine/lines.ts to locate orders. Keep facility groups disjoint and validate parallel saves in campaign.ts. Extend the unseeded Mars comparison, lines tests and browser purchase/reload path when changing routing or costs.

## F2 context

[F2 interface](F2_INTERFACE.md) uses SettlementView, SettlementTabs, settlementLayout, useSettlementPins and styles.css. Keep inactive panels mounted. Route active jobs and goal links through openJob and jump. Test interface.spec.ts plus existing keyboard, trade, forestry, objectives, queue and flight flows. Preserve campaign storage boundaries.

## F1 context

[F1 and the gameplay review](GAMEPLAY_REVIEW.md) uses engine/objective.ts for types and save validation, objectivePlan.ts for read-only projections and ui/ObjectivePanel.tsx for selection and navigation. Keep manual batch costs separate from automation settings. Exercise objective.test.ts, manufacturingRoute.test.ts and objectives.spec.ts. Include docs/evidence when copying browser fixtures.

## R10 context

[R10 aerospace](R10_AEROSPACE.md) uses engine/orbit.ts for terms and validation, settlement.ts for payments, active time and effects, and FlightControl.tsx for display. Run orbit.test.ts, manufacturingRoute.test.ts and orbit.spec.ts for mission regressions.

## R9 context

[R9 information](R9_INFORMATION.md) uses typed recipes and guards in content/manufacturing.ts, settlement scheduling, campaign validation and WorkshopControls. See information.test.ts, manufacturingRoute.test.ts and tests/e2e/information.spec.ts. Check both labour and power accounting after reload.

## R8 context

[R8 industry](R8_INDUSTRY.md) uses grid.ts for dispatch and settlement.ts for application. Preserve quarter-second conservation, priority recovery, fixed paid shipment times and optional grid state. Run grid.test.ts, manufacturingRoute.test.ts and industry.spec.ts.

## R7.1 context

[R7.1 forestry](R71_FORESTRY.md) retains R7 models and adds optional six-second records. Test saving mid-window, labour arbitration, training and retraining. Preserve all existing checks and use fresh holdouts beyond 91600–91611 and 91700–91711 for any changes.

## R7 context

[R7 Forestry Office](R7_FORESTRY.md) keeps synthetic rehearsals in src/engine/forestry.ts and applies fixed decisions through normal coppicing in settlement.ts. Compare the neutral learner, manual rhythm and fixed control. Preserve both known holdouts and use new worlds for further tuning. Run forestry.test.ts and coppicing.spec.ts.

## R6 context

[R6 chronicle](R6_CHRONICLE.md) uses optional versioned village memory. Keep cause IDs stable, test active-time partitioning and both routes, and preserve the separation between revealing, focusing and buying. See chronicle.test.ts and chronicle.spec.ts.

## R5 context

[R5](R5_EDUCATION.md) adds institution gates and three optional stocks. Test both workshop paths, real Study availability, powered lab accounting, the fresh campaign and browser reloads.

## Workshop context

[Workshop orders](WORKSHOP_ORDERS.md) persist unpaid plans separately from paid manufacturing. Keep one start per active tick and the minute-check pacing comparison.

## Trade pacing context

[Trade pacing](R4_TRADE.md) uses a six-run active-time regression in tradeSession.test.ts. Version 3 orders persist prepaid legs. Keep legacy singles, one payment and separate delivery credit.

## R3 context

R3 [order contract](R3_MANUFACTURING.md). Preserve version 1 order terms. Tests cover legacy saves, held output, partial work, crew sharing, energy payments and a legal first-cell-to-Computing route. New materials must stay in sync with the typed cost, capacity, UI and validation paths.

## R2 context

R2 presentation lives in SettlementView, SettlementTabs and settlementLayout. See [behaviour and checks](R2_SETTLEMENT_UI.md). New resources and buildings require grouping coverage. Keep panel IDs, focus targets and job links aligned. Use openView in village journeys. Fresh camps remain inline.

## R1 context

R1 uses a manual instant transaction after Portland Cement with a Cement Kiln and Mixer. 4 Lime, 8 Stone and 2 Wood make 16 Concrete. Cement is implicit. No new save fields. Spare workers serve preservation, fibre then woodland. Study workers serve brick, charcoal then lime. Paid jobs pause under contention and resume automatically. Fuel is divided proportionally across shared consumers from opening step stock. See industryAccounting.test.ts and the zero-Concrete journey in computing.spec.ts.

## Earlier context

D51 material production: optional schema2 resources.bricks/produced.bricks/firing are validated in campaign.ts. campStock reads absent legacy stock as zero. startFiring pays once and captures work/output; advanceFiring follows regular production per250ms active step, preserving ready output when storage fills. Tenders are subtracted from Study output and Apprenticeship; extra Kilns require assigned labour. Keep discrete batch payouts out of continuous rates. See [contract](KILN_CONSTRUCTION.md).

D51: FloatingInspector portals one panel outside page flow, positions against StructureButton’s actual action element, and updates on scroll/resize/content changes. Passive previews do not intercept pointer events; pinned details expose explicit actions. Use anchor-aware callbacks in all three economy views. See [contract](NEARBY_COSTS.md).

D50: [Remembering village](REMEMBERING_VILLAGE.md) replaces maxCount3 with repeatable economic construction; Storeyards expand material capacity geometrically, Workshop count sets Study slots, and typed discovery dependencies apply retroactive/conditional effects. Optional validated discoveryRecord saves factual purchase context; never backfill older history or label it human RL. campRates still excludes discrete events. See the contract and tests before changing progression.

## Requirements and commands

Node.js 24 and npm are required. Run `npm ci` after cloning or changing dependencies. Exact direct versions and package-lock.json are committed; do not bypass peer-dependency checks with force or legacy resolution.

| Command          | Purpose                                      |
| ---------------- | -------------------------------------------- |
| npm run dev      | Local Vite server                            |
| npm run build    | Type checking and production build into dist |
| npm run preview  | Serve the built app locally                  |
| npm run format   | Apply Prettier                               |
| npm run check    | Formatting, lint, types, unit tests, build   |
| npm run test:e2e | Chromium browser tests against the built app |

Install the browser once with `npx playwright install --with-deps chromium`. Build before browser tests. CI uses a fresh install and verifies the same commands. GitHub Pages serves the built game at https://eskalade.github.io/project-emergence/ from the gh-pages branch. Source visibility is public under D38. The existing npm deploy command publishes dist only; there is no automatic deployment workflow.

## Structure

- src/engine: pure simulation code with explicit time inputs; no React or browser globals.
- src/content: typed, stable content identifiers. Current era names describe planned scope.
- src/ui: dashboard presentation and interaction.
- tests/e2e: actual browser journeys, keyboard navigation and runtime errors.

The elapsed-time guard is a small tested foundation. It is not offline progression, a clock-tampering policy or a save system. The current implementation includes the colony economy, saves, habitat progression and evaluated Living Policies; STATUS records its limits.

## Implementation expectations

Keep purchases and resource accounting atomic and deterministic. Introduce seeded randomness only when a feature needs it. Test meaningful invariants and edge cases. Save validation, versioned migrations, backup, export/import and recovery must precede reliance on persistent progress. Do not invent an offline cap without a design decision.

Research scientific claims before content implementation; record a source and label simplification or fiction. Keep policy effects in typed content and engine calculations, not UI event handlers. Implement one playable milestone before abstracting multiple future eras.

## Verification and handoff

Run relevant checks, inspect the UI and record exact results. GitHub Actions results are evidence only for their tested commit. Confirm the final PR head and merge state. Update STATUS after substantive work.

During initial setup, this assistant workspace could not directly access GitHub git transport or the npm registry. The connected GitHub API and GitHub Actions provided source publication and clean validation. A GitHub connection does not imply terminal authentication. Future agents should test their environment rather than assume the same restriction.

## Verified Pages release procedure

The owner authorises deployment explicitly; D38 authorises the current complete release. Commit changes, push a task branch, open a PR and verify CI on its exact head before merging. Preserve existing local owner commits when the owner requests merging everything. Fetch/fast-forward local main to the verified remote merge, then run `npm run deploy` from main. This rebuilds and publishes dist to gh-pages using the existing pinned tooling. Vite's relative base supports the project subpath and module worker.

After publication, confirm the Pages build/deployment status and published branch revision, then open the actual HTTPS project URL in an isolated browser. Verify current hashed assets, worker loading, a basic purchase/save/reload and a simulated learning trial. Never test by overwriting the owner's live save. Record actual revision/check/deployment results in STATUS; do not infer deployment success just from pushing source or running the build.

## Campaign compatibility (S1)

Read [S1_CAMPAIGN](S1_CAMPAIGN.md) before editing save/session code. The existing `emergence/economy/v1` storage and Web Lock key is deliberately retained for schema2 payloads. Both schema1 and2 load through one validator/migrator; future versions fail non-destructively. `economy` remains the full biological state; `campaign` holds chapter metadata and a separate human foundation. Do not rename biological resource IDs into human materials, adopt tidal models into humanity, run two chapter clocks or replace protected original archives. Human assignments now generate resources under the S3 kernel; see [S3_SETTLEMENT](S3_SETTLEMENT.md) for accounting and preservation rules.

## S2 origin profiles

Read [S2_ORIGINS](S2_ORIGINS.md) before changing campaign origins. Schema2's additive originsVersion marker distinguishes new short-route starts from established colonies; missing/future values must never silently erase old content. Protected pre-S2 raw copies live alongside schema1 originals. All application purchases use campaignPurchase; the recovery view and simulation use the same originDefinitions. Existing learning fixtures exercise legacy accounting and must not inherit the short route's paused-producer recovery mode. Browser tests for legacy systems explicitly import a legacy colony; origins.spec.ts covers the true fresh route.

## S3 settlement simulation

Keep human content in src/content/settlement.ts and pure accounting in src/engine/settlement.ts. Use advanceCamp for elapsed active time and campRates for actual next-step rates. Only the explicit active chapter advances. Do not depend on the whole campaign object in the simulation effect: every human step replaces it. Worker/purchase updates use the latest campaign reference; imports/recovery/reset also reset the elapsed boundary. Preserve higher recorded legacy housing and over-cap supplies. Other saved roles can be released but do not gain new production until implemented. S4 counters/research should extend this concrete economy, without importing biological resource IDs or tidal models.

## S4 practical discoveries

Read [S4_DISCOVERIES](S4_DISCOVERIES.md) before editing human research or specialists. Content uses stable human.* IDs. campBuildingCost now returns Wood/Stone costs; canBuildCamp/buildCamp guard all prices and prerequisites. Research uses discoveryAvailable/canDiscover/discoverCamp and never runs as an automatic simulation purchase. workerSlots limits actual specialist output without deleting older excess assignments; all saved workers still consume food. Foragers/Farmers produce fully; other jobs share actual food fulfillment. campRates and campCapacity remain the UI authority.

Optional schema2 settlementProgress stores revealedDiscoveries, populationPeak and villageEstablished. Old saves remain valid without it. refreshCampProgress records deterministic opportunities/achievements during actual steps and successful actions; it does not derive produced counters from stocks, grant Knowledge or buy research. Unknown saved IDs and higher stocks/housing remain preserved. Population/production thresholds use saved achievements rather than requiring held resources. Do not reuse tidal models for humans. S5 tutorial state is reserved but not implemented.

## S5 tutorial

Read [S5_TUTORIAL](S5_TUTORIAL.md). Tutorial.tsx presents current-state steps, bounded completion snapshots, skip/replay and critical food status. OriginsView/SettlementView supply chapter-specific predicates; metadata never gates economy actions. Optional campaign.originsTutorial and human.tutorial.replay validate through the canonical loader. UI preferences update latest campaign refs without resetting active clocks. Do not mutate imported saves on render.

## S6 evidence and guide availability

See [S6_PLAYTEST](S6_PLAYTEST.md). Guidance must use discoveryAvailable rather than treating any historical output as a revealed opportunity. Housing instructions link to construction when capacity is full. Discovery wait estimates use actual campRates and must stop when production stops. These are UI-only explanations, never a new economic rule. Set EMERGENCE_PLAYTEST_OUTPUT=output/s6 when rerunning measured browser routes to preserve older artifacts. Owner enjoyment is still an open gate.

## D49 storage, Hearths and world events

Read [LIVING_SETTLEMENT](LIVING_SETTLEMENT.md). Historical D49 used Hearth cost growth2.5 and maxCount3 (superseded by D50); Observers and Knowledge capacity derive from actual counts. Respect legacy higher holdings. advanceCamp runs regular production then advanceCampEvents for each250ms step. campRates deliberately excludes discrete windfalls/choice payments; those appear in history. Event state is optional, validated and saved; never regenerate its seed/timer on reload or age it from wall time. Resolve choices against their pending sequence token and actual current caps/costs. A pending token can be older than the latest automatic-event sequence. Gifts do not increment earned production counters. Future technology ideas remain proposals requiring historical research and a task brief.
