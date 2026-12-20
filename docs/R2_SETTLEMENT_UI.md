# R2 settlement interface

Task on codex/r2-settlement-ui from bbe2a91. The owner requested the [R2 overhaul](CIVILISATION_REVIEW.md). Keep the opening inline, expose focused views when a village is established, and preserve simulation, existing saves, payment rules and touch behaviour. No release or new dependency.

Acceptance: compact construction, branch research, grouped industry and staffing, persistent shortage and paid-work signals, collapsible stocks, stages derived from durable achievements, event filtering and a next action. Test keyboard travel, phone widths, late and early saves, work while switching views, price inspection and recovery. Future Society, Expeditions and Space need playable systems before navigation entries.

Reference patterns: [WAI-ARIA tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/), [Radix tabs](https://github.com/radix-ui/primitives/blob/main/packages/react/tabs/src/tabs.tsx), [earlier action review](EVOLVE_UI_REVIEW.md). Keep a single tab stop, selected state and linked panels, arrow and boundary keys. Local native controls and theme tokens only.

## Implemented behaviour

- Before the Meeting Hall the tutorial, assignments, purchases and early discoveries share the opening view. Established settlements get City, Research and People. Industry appears for usable recipes, power infrastructure or saved jobs. Buttons count affordable buildings, affordable discoveries, active processes and unassigned people respectively. Left/Right wrap, Home/End jump and Tab enters the selected panel. A view change never advances time, spends resources or edits the save.
- City groups buildings by purpose and supports name search above twelve options. The inspector keeps adjacent costs, live wait estimates when all inputs are accumulating, explicit storage guidance, separate touch inspection and direct building purchases. Research groups available techniques by branch and lets the player search the discovered archive. History stays with research.
- Industry groups production and power cards. Missing facilities link to their construction action without buying it. Paid batches show paid materials, staff, time and pauses. Active work links back to the relevant card. People keeps assignments, arrival constraints and unsupported saved assignments together. Food warnings, missing fuel and drained grids remain visible outside their respective panels.
- Essentials includes Knowledge so research costs stay comparable with stocks. Materials combines manufactured goods and raw inputs. Reserves and Energy fold independently. At 700px or narrower only Essentials starts expanded. Navigation, filters and folds are local UI state. Reload returns to City while saved work continues under the active-only rules.
- The log can hide construction entries without dropping stored history or hiding pending choices. Next step highlights food recovery, an available discovery, a Fab or staffing. The recommendation is optional. No AI automation or policy change.
- Stage is derived from permanent progress. Human camp → Village after establishment → Town with a Kiln or Brick House → City with Library or Metal Works → Industrial City with Steam Engine or Power Plant → Modern City with Semiconductor Fab. Highest matching stage wins. No history replay or rewards. Later civilisation and space stages are deferred until supported by real milestones.
- Existing UI journeys now navigate to the relevant panel before using the same economy controls. Unit coverage checks every stock and building appears exactly once in the grouping data, and verifies stages during shortages. The Computing checkpoint covers search, log filtering, keyboard navigation, cross-panel paid work, retained batch selection and phone recovery.

## Evidence

The same industrial checkpoint with zero Wood was loaded into bbe2a91 and R2 production builds. At scroll position zero, read the top of the Shelter action in CSS pixels. Assign one Woodcutter (open People in R2), check the worker count and read the resulting page scroll. Each route used a new Chromium context with the clock paused.

| Viewport   | Shelter before → R2 | Scroll after assignment before → R2 |
| ---------- | ------------------: | ----------------------------------: |
| 1440 × 900 |          1435 → 391 |                               0 → 0 |
| 390 × 844  |          2179 → 539 |                             603 → 0 |
| 320 × 844  |          2398 → 575 |                             680 → 0 |

The staffing route takes two activations instead of one. The phone shortage shortcut also takes two and was tested independently with the simulation running after assignment. These are scripted layouts, not human timings. All four views fit without horizontal document overflow at widths 1440, 720, 390 and 320. The 720px viewport checks reflow at half desktop width. Native browser zoom and physical-device testing remain unverified.

[Desktop City](../output/r2/City1440.png) · [Phone City](../output/r2/City320.png) · [Desktop Industry](../output/r2/Industry1440.png) · [Phone Industry](../output/r2/Industry320.png). Research and People captures are in the same directory.
