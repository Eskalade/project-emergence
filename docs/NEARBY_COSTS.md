# D51: costs beside their controls

Task: show concise live structure/research prices and effects beside the hovered or keyboard-focused button, with usable pinned/touch details and no layout movement.
Backlog ref: D51 owner UI feedback, following D50.
Approved by: owner request to inspect Evolve’s tooltip implementation, fix distant cost inspection, then continue content development.
Acceptance: costs/effects remain next to their actual control within the viewport at top/middle/end of a long page; per-resource affordability updates live; hover/focus inspection never purchases; keyboard/Escape and touch/pinned actions work; scrolling/resizing and content changes do not produce offscreen panels or shift the page; existing save/gameplay journeys pass.
Out of scope for this first PR: economy/content changes, new dependencies, learner changes or deployment. Continue a researched content slice after this fix.
Touch points: shared StructureButton, original floating inspector, origins/settlement/legacy colony views, CSS, focused browser evidence and handoff.
Branch: codex/nearby-costs from main63c29c5.

Research: pinned Evolve3436358dcd03d9f9e071d51ea071e0a78c0322e4 src/functions.js18–95 binds hover to the actual element, creates one popover, delegates placement/flip to Popper, and destroys it on leave. src/actions.js actionDesc assembles current prices and effects. Adopt the interaction principle with original React code and viewport positioning, without copying MPL source or adding Popper as a dependency. Our current inspector follows the entire research grid in normal document flow, which explains the owner’s required scrolling; D50’s fixed-height workaround prevents some movement but does not solve proximity.

## Resulting interaction

A shared original React portal positions one compact card beside the actual control, flips to another side when needed and clamps inside the viewport. ResizeObserver, scroll/resize and native details-toggle handling keep it positioned as content changes. Hover/focus previews are passive and do not intercept the next structure click; pinned details are interactive. Escape and Close restore the originating action when focus was inside the card, without reopening it. Touch first inspects, then uses an explicit purchase. Live prices and current effects retain their existing engine calculations; individual unaffordable prices are red and affordable ones white. The action links to its current details for assistive technology.

Settlement, short origins and the preserved legacy colony use the same positioning behavior. No price, save or production coefficient changed. D50’s in-flow280px workaround is superseded. Extra settlement science, prerequisites and discovery provenance remain in pinned inspection rather than the minimal hover view.

Source anchors: [Evolve popover](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/functions.js#L18-L95), [binding action details](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/actions.js#L6473-L6485), [live detail/cost assembly](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/actions.js#L7252-L7318). We reviewed these source sections rather than claiming a complete new live-game audit; no upstream code or dependency is copied.

Verification: full local check passes177 units plus formatting/lint/types/build. Chromium53/53 passes in32.8s on isolated4183. Geometry assertions verify an adjacent onscreen panel with unchanged action rectangle/document height; real production changes a cost from red to white; keyboard purchase shows the next-copy price; narrow pinned notes stay onscreen and Escape restores focus. Desktop/phone captures in output/nearby-costs were inspected. Older generated evidence is restored. Exact-head remote CI/merge results are recorded in the PR. No deployment.
