# S5 saved contextual guide

D47 continues the agreed settlement plan after S4. Branch codex/s5-tutorial starts from4071f89. Guidance changes only; economy coefficients, unlocks, purchases, learning and active-only clocks are unchanged. No deployment.

One short prompt follows real current state, with a link to the relevant controls. Fresh origins explains the three investments and explicit human transition. Human guidance covers housing, labour, Hearth/Knowledge, stone, research branches, farming and the village. Owned later capabilities bypass earlier explanations; the village ends ordinary guidance. A missing Knowledge worker gets a practical assignment prompt. Food shortage temporarily replaces the ordinary objective and normal guidance returns after recovery. Critical food status remains visible even after Skip; it describes the economy rather than enforcing a tutorial.

Skip hides optional guidance. Tutorial help → Replay tutorial shows the current applicable step, without resetting resources or replaying purchases. Progression never depends on tutorial metadata. The existing compact hover/focus/touch inspectors remain the source of prices and effects. Legacy biological systems retain their existing optional guide, without a forced replay of short origins.

## Saving

Schema2 and existing storage/recovery paths remain. Human tutorial state already existed; an optional validated replay boolean is added. Campaign originsTutorial optionally stores the same version1/completed/dismissed/replay shape. Existing saves missing it remain unchanged when viewed. Completed IDs are bounded history snapshots taken on Skip/Replay; current state determines the next applicable explanation, including after import or out-of-order play. Unknown saved completed IDs are retained within the existing100-entry cap. No automatic write occurs merely because an old camp was rendered.

Both chapters preserve dismissal/replay through normal full-campaign saves, export/import and recovery. Reset uses the existing new-campaign path and starts guidance afresh. Tutorial controls do not grant resources, move workers, research, change chapters or reset the simulation clock.

## Validation and remaining work

Full code check:162 unit tests, lint, strict types, formatting and build pass. New round-trip/validation coverage checks both chapters and malformed replay/history fields. Three browser journeys check skip/replay/reload and exact canonical progress retention, advanced-save bypasses, shortage override/recovery and320px layout. Existing fresh food-first/study-first playthroughs exercise the guide alongside actual progression. Full Chromium44/44 passed in29.7s on isolated4179; phone capture inspected. Remote CI/merge is recorded in STATUS/PR.

The initial new preservation assertions compared against unnormalised fixture data; the canonical loader adds empty history and zero simulationSeconds. Assertions now compare against that canonical loaded state, retaining full equality. No application assertions were removed. Network PR lookup initially reset, then succeeded; a local approval review timed out once and its retry succeeded.

Owner comprehension/fun and the S4 final purchase gap remain unverified. S6 should measure the actual route with owner feedback before further balance changes. No later content, dependencies, offline awards or human learner included.
