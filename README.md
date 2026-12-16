# Project Emergence

An incremental game of evolution, civilisation, technology and space.

Guide life from a cell into a civilisation and eventually a spacefaring society. Manage resources, buy structures, choose research and develop policies with upgrades, synergies and adaptive behaviour. The player retains strategic control throughout.

## Status

The latest design direction puts most play in human civilisation, with a short biological prologue. The [origins, first settlement and tutorial plan](docs/SETTLEMENT_PLAN.md) proposes buildings and practical discoveries. Development now includes [S1 campaign/save compatibility](docs/S1_CAMPAIGN.md) and [S2 short origins](docs/S2_ORIGINS.md): three biological investments, compact white/red purchase controls and a brief lineage bridge into a saved human camp. [S3 settlement](docs/S3_SETTLEMENT.md) adds food, wood, housing, manual workers and arrivals. [S4 practical discoveries](docs/S4_DISCOVERIES.md) adds the Hearth, staffed Knowledge, farming, stoneworking and a permanent first village. [S5 guidance](docs/S5_TUTORIAL.md) adds saved skip/replay and short contextual prompts. [S6 playtest notes](docs/S6_PLAYTEST.md) record repaired guidance, inspectable Knowledge waits and remaining owner feedback. [Living settlement](docs/LIVING_SETTLEMENT.md) adds explicit Full storage labels, three escalating staffed Hearths and six contextual events, with a researched differentiation/technology proposal. Older colonies retain legacy access. The live Pages release still runs the earlier biological slice until another deployment is authorised.

[Play on GitHub Pages](https://eskalade.github.io/project-emergence/) · [Verified release](docs/RELEASE_2026-12-15.md)

Public development repository, retained for GitHub Pages under D38. The M1/M2 opening increment includes a playable colony economy, fixed policies/upgrades, milestones and save/import/export code. P1/P2 fixes cover save/lifecycle recovery and consistent active-play simulation. P3 adds a compact dashboard and saved activity log; these changes are included in the approved release merge. Offline progression is intentionally excluded. Civilisation, technology and space remain core scope, not completed content.

Implemented work covers save recovery, active-play timing and the compact dashboard under D27–D34; see [recovery, dashboard and first Living Policy plan](docs/IMPLEMENTATION_PLAN.md). P1–P7 are merged and deployed. Tidal Shallows adds an opt-in manual/fixed foraging team with visible tide changes and reserve-limited expeditions; a separate background learning lab trains/evaluates experimental policies. P6 adds habitat-only surveys and a player-funded sheltered lagoon, smoother learned decisions and conditional reversible adoption. The v3 repair learns tide-specific reserve preferences from whole-expedition outcomes. Qualified sustainable/opening/lagoon policies can be explicitly adopted; weaker candidates remain rejected. Manual/fixed play remains available. See [learning results](docs/LEARNING_RESULTS.md). The interface now has compact structure buttons, a resource dashboard, inspectable purchase details and a saved event log. Progress pauses while closed or hidden; no offline rewards are planned. P7 adds an opening guide, clearer expedition/trial controls and project buffer previews; [playtest results](docs/P7_PLAYTEST.md) distinguish scripted timings from human enjoyment. See [current status](docs/STATUS.md) for evidence and handoff.

## Saves and replaying

Progress is stored locally in this browser/profile for this site, without an account or server. The game autosaves roughly every second and on hide/leave; hidden/closed time earns no progress. Another tab waits for the active game tab to close. Clearing browser site data can erase saves.

**Export save** downloads a JSON backup of the full campaign, including the biological colony, adopted policies and any saved human camp. **Load save** validates that file before replacing the colony; invalid imports keep current progress. Unfinished learning rehearsals are stored separately and are not included in the colony export. Use export/load to transfer progress between devices or between localhost and Pages.

**Reset game** opens a confirmation before starting a fresh colony. It clears progress, allocation preferences and all saved rehearsal versions in this browser. There is no prestige reward. The previous colony is kept as a safety copy: open Reset game again and choose **Export previous colony**, then cancel and use Load save to restore that file. This whole-campaign copy is replaced by the next reset; export it for a permanent backup. Original-format recovery files are separately protected across resets; Export original save appears after a legacy save has been archived. No reset occurs merely by opening or cancelling the dialog.

## Development

Use Node.js 24 and npm. From a checkout:

```sh
npm ci
npm run dev
```

Run `npm run check` for formatting, linting, types, unit tests and production build. For browser tests, run `npx playwright install --with-deps chromium`, then `npm run test:e2e`. See [development guide](docs/DEVELOPMENT.md).

## Start here

- [Design](docs/DESIGN.md)
- [Decisions](docs/DECISIONS.md)
- [Current status and handoff](docs/STATUS.md)
- [Learning experiment: protocol, results and fun gate](docs/LEARNING_EXPERIMENT.md)
- [Implementation plan and next-agent checklist](docs/IMPLEMENTATION_PLAN.md)
- [Backlog](docs/BACKLOG.md)
- [Research](docs/RESEARCH.md)
- [Agent workflow](docs/AGENT_WORKFLOW.md): operating cycle, task briefs and handoff.
- [AI workflow and provenance](docs/AI_WORKFLOW.md)
- [Agent instructions](AGENTS.md)

## Working together

The owner directs design and playtests; agents research, implement and verify agreed work. Use task branches and pull requests. Carry forward approvals for the current task; ask before new merges, deployment or material scope changes unless already authorised.

For a new session, read AGENTS.md, STATUS and DECISIONS, verify the actual repository state, and continue the next authorised task. Keep the full cell-to-space vision and player control.

No project licence has been selected. Third-party instruction notices apply only to the named upstream material. Publication is authorised under D38; this does not select a licence.
