# F2 · Settlement interface

Owner approved the [F2 roadmap](GAMEPLAY_REVIEW.md) for compact late-game desktop and mobile play, playtesting, handoff and merge. Scope covers settlement presentation, navigation, device preferences and browser coverage. Preserve manual actions, saves, active work, objectives, keyboard navigation and small-screen access. Compare the same late-game saves at 360 and 1440 pixels. No economic, learning or deployment changes.

## How to use it

- Trade opens with land or river trade. Policies houses forestry and links to stock controls once those systems exist. Space opens with Orbital Flight. Current jobs, flights, freight and F1 links select the right panel. Arrow keys, Home and End follow the visible tabs.
- At three or more Industry groups, use Workshop, Kilns, Power or Goods. Mounted panels keep batch and trade selections. City districts and research branches collapse individually. City search and objective jumps can reopen a closed group.
- Expand a resource to pin it. Inspect a repeatable building to pin it in City. Pins use the browser key `emergence/settlement-pins/v1`, separate from saves, so different campaigns in the same browser share preferences. Only available items appear. If storage fails, pins still work in the current session. Mobile shows pinned stocks or essentials above the sticky tabs. Swipe the strip for extra pins.
- Full storage uses amber, no capacity says No storage, losses remain red. Pending choices and the latest significant event precede routine activity. Generic suggestions fold after 25 discoveries. Food warnings remain prominent.
- With more than five stock targets, Policies initially shows shortages when some targets are met. Show all to inspect the rest. Selecting one opens its existing Auto form. Manual control, adoption checks and production behaviour remain unchanged.

## Scripted comparison

Replayed the same review saves in Chromium against 71ab55e and F2, with a 900px viewport height. Each run loaded the settlement, selected a tab, resized to the stated width and allowed a 100ms clock step. Numbers are document heights in CSS pixels. Panels that moved to other tabs remain playable. Scroll height depends on open details and active events.

| Screen           | Width | Before |   F2 |
| ---------------- | ----: | -----: | ---: |
| Information City |   360 |   5093 | 3106 |
| Mars Research    |   360 |   4426 | 2405 |
| Mars Industry    |   360 |   6588 | 2007 |
| Mars Industry    |  1440 |   2416 | 1067 |
| Mars Research    |  1440 |   1437 | 1392 |

Manufacturing started at 672px on the phone and 402px on desktop, previously 1236px and 772px. With 17 targets and four below target, opening Policies from 800px into Industry and selecting Payloads from the expanded list brought the existing target of four into view. Tested 320, 720 and 1440px navigation, pins, reload, storage and rule editing in interface.spec.ts. The additional review replay used nine save/tab combinations plus a separate phone scroll scenario. These are simulated browser checks. Validate comfort and discoverability on physical phones, especially when many resources are pinned.

[Desktop](../output/f2/endgameIndustry1440.png) · [Phone](../output/f2/endgameIndustry360.png) · [Policies](../output/f2/endgamePolicies360.png) · [Rule link](../output/f2/rules.png) · [Space](../output/f2/endgameSpace360.png)
