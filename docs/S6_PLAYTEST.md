# S6 opening playtest and clarity pass

D48 continues the settlement plan after S5. Branch codex/s6-playtest is based on d2453d8. This completes the technical refinement pass; owner comprehension/enjoyment and release approval remain open. The owner explicitly reports not having played the new settlement yet. No deployment is authorised.

## Findings and changes

Two misleading instructions were reproduced against the unchanged S5 build, with both browser regressions failing before the fix:

- A camp with0.04 historical Stone produced, no current Stoneworker and neither practical branch revealed was told to discover farming/tools. Historical nonzero production wrongly counted as sufficient progress. Guidance now keeps a useful Stoneworker instruction until active work or the engine's actual Toolmaking opportunity supports moving on. While both choices are hidden, it links to gathering rather than nonexistent discovery controls. After choosing tools first, an unrevealed Cultivation points to food gathering.
- An imported camp with a Farm but six full base housing was told to keep housing ready, linking to worker controls. It now explicitly points to Shelter construction. This repairs guidance without buying capacity or changing saved holdings.

Knowledge guidance names Study only when a Workshop exists. Discovery inspection shows an approximate wait based on current stock, cost and actual next-step Knowledge rate. It says Production paused when that rate is zero. The estimate is explicitly “at current rate”, not a promise about future staffing/food conditions. No cost, yield, arrival interval, cap, discovery prerequisite or learning rule changed. Buttons retain name/count and white/red affordability; wait text stays in optional inspection.

## Measured fresh routes

Both full fresh browser routes use actual UI purchases/assignments and accelerated active time; waits are sampled every5 seconds. Logs now record the current tutorial prompt after each action, initial human-screen visible words and the largest gap between scripted actions. Select a separate evidence directory with EMERGENCE_PLAYTEST_OUTPUT; default S4 evidence paths remain compatible.

| Scripted route       | Human seconds to village | Origins seconds | Largest action gap | Initial human visible words |
| -------------------- | ------------------------ | --------------- | ------------------ | --------------------------- |
| Food/housing first   | 300                      | 71.5            | 100s               | 75                          |
| Wood/Knowledge first | 210                      | 71.5            | 60s                | 75                          |

End resources, assignments, buildings, discoveries and human time exactly match the historical S4 fixtures for both action sequences. Biology stays frozen. These are neither optimal routes nor human pace/fun measurements. The faster route invests in study; the food-first route ends with more people and a larger food buffer. The100s final food-first purchase gap remains documented, not hidden by a rate buff. Owner feedback should establish whether that wait feels unproductive before selecting a balance change.

Raw current evidence: [food/housing](../output/s6/food-housing-observations.json), [wood/Knowledge](../output/s6/wood-knowledge-observations.json). [Knowledge wait on phone](../output/s6/knowledge-wait-phone.png), [discovery desktop](../output/s6/discoveries-desktop.png). Captures inspected;320/390px overflow assertions pass. Earlier output evidence is retained unchanged.

## Verification and handoff

Three new browser regressions check hidden-opportunity guidance, full-housing targeting and Knowledge estimate/pause behavior. Final browser run47/47 passed in29.2s on isolated4180. Existing fresh branches, tutorial skip/replay, import/export/reset/backup/ownership, qualified biological models and active-only clock journeys all pass. Code checks and final remote CI/merge are recorded in STATUS/PR. No owner save used, dependencies added, biological balance/learner changed or historical holdout requalified.

Owner playtest remains a real gate: try the actual settlement and report where the next action or trade-off is unclear, whether Food/Knowledge/jobs/housing are understandable, and which waits feel too long. Scripted success cannot close that gate. The technical pass is ready for that first playthrough; later civilisation content and human learning need separate scope. Pages release requires owner approval under AGENTS/D21.
