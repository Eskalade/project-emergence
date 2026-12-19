# Steam Power — the first Industrial-era slice

**Status:** design (research + scope) for review, 19 December 2026. Not yet
implemented. This opens the **civilisation → industry → space** multi-era arc
(backlog M4; directed 2026-12-19; see
`project-game-design-direction.md`).

**Scope:** one connected, tested slice per PR. This PR introduces **Mechanical
Power** as the era's first power/resource plus a single **steam engine** that
automates a manual job while fueled and **stalls** when fuel runs out — the
defining _automation-with-skill_ moment. Everything past that (coal, cooling,
high-pressure engines, railways, and era-2 cement) is deliberately **out of
scope** for this PR.

**Engine-surface authorization:** every slice to date has been
**content-authoring only** — add a discovery + its `has()` effect + red→green
tests, no new engine surface (systems deferred to Phase 3). This slice
**explicitly crosses that line** by adding a new resource and an automation
loop. This is deliberate: automation-with-skill is the arc's differentiator and
cannot be deferred to Phase 3 without losing the arc's point.

---

## 1. Research basis

The design follows the project's own rule (TECH_EXPANSION #2: ladders map to
documented histories) and its standing mandate to borrow from and out-do
Evolve Idle. Both sources are cited inline; the mapping is a game abstraction,
never a measured historical yield — matching the `science:` strings already used
on every pre-modern node.

### 1a. Sourced historical sequence (early industrial / steam)

Source: Wikipedia, _History of steam power_ and _Industrial Revolution_ (secondary
sources; dates are the standard textbook sequence). The early industrial period
is a ladder of **improvement steps**, never a single "invention" — which is
exactly the shape this game's ladders already use.

| Step (date)                                   | What it added                                                                                                 | Capability in game terms                                                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Newcomen atmospheric engine (1712)            | First commercially successful piston engine; drains deep mines; works only where coal is cheap; <1% efficient | Power a job wherever cheap fuel exists — but fuel-hungry and location-locked                                               |
| Watt separate condenser (~1776)               | Keeps the cylinder hot; ~80% less fuel wasted                                                                 | **Efficiency milestone** — the first "run cheaper" step                                                                    |
| Watt double-acting **rotative** engine (1783) | Drives rotary machinery on a shaft                                                                            | The real jump: **on-demand machine power independent of rivers/wind** — "reconfigure production chains and release labour" |
| High-pressure engines (1800+)                 | Smaller, cheaper, needs less cooling water                                                                    | Transport-ready (ships, locomotives) — a later slice                                                                       |
| Trevithick locomotive (1804)                  | First self-propelled railway engine                                                                           | Mobility/logistics — a later slice                                                                                         |

Context (Industrial Revolution): Boulton & Watt had 496 engines by 1800; steam
capacity ran ~10,000 hp in 1800 to ~210,000 hp in 1815. The decisive capability
is **location independence** — industry no longer has to sit on a fast river.
That is the capability this slice models.

Game mapping for the **first slice**: take the foundational jump —
**stationary rotary steam power replacing intermittent water/wind** — i.e.
on-demand machine power wherever fuel is available. The fuel logistics (cheap
coal sites → cooling → high-pressure) are the _later_ slices.

### 1b. Idle/incremental automation research (skill, not removal)

Source: Wikipedia _Idle game_ + the project's own `DESIGN_RESEARCH.md`
(Evolve inspection, "Playing to Wait", "The Math of Idle Games").

The genre's canonical failure is **automation hollowing out the player** — auto-play
replaces decisions, and the only remaining skill is prestige timing. The genre's
answer is that automation **transfers** skill from reflexes to decisions:
achievements, layered systems, and constraints keep the player optimizing.

Our principle (this slice's whole point): the steam engine removes the
**click**, never the **decision**. When fuel (or, later, cooling) runs out the
engine stalls and the job returns to the player. Skill is relocated to
fuel/thermal/routing logistics — it is never removed. This is the concrete
improvement over the idle default and echoes the in-repo roadmap
(`REMEMBERING_VILLAGE.md`: "Power: … → steam → … reconfigure production chains and
release labour").

---

## 2. The slice — concrete

### 2.1 New resource: Mechanical Power (unit `Mk`)

- Added to `HumanCamp.resources.mechanicalPower` (save schema; default `0`;
  validation — finite, non-negative). Bump the save schema version, per the
  merge-pr-gate and the first-colony save-preservation rule.
- Generated by a staffed, fueled steam engine. Displayed in the resources HUD
  alongside Food / Wood / Stone / Knowledge.
- Provisional coefficient (to be pinned by red→green tests, balance is
  provisional): an engine at full output produces `~1.0 Mk/s` while fueled.

### 2.2 New discovery: `human.steam_engine` — branch `Industrial`

```ts
{
  id: 'human.steam_engine',
  name: 'Steam Engine',
  knowledge: 60,               // just past the crucible-steel cap (52)
  effect: 'Unlock the Steam Engine: burn fuel to make Mechanical Power and automate jobs',
  requires: ['human.crucible_steel'],   // steel is the gating material
  village: true,
  branch: 'Industrial',
  science:
    "Watt's rotative engine turned heat into factory power independent of rivers. " +
    'The engine models on-demand machine power, not a measured output.',
}
```

The `crucible_steel` `requires` gate **is** the steel gating material — steel is
captured by the discovery tree, so no new spendable-steel resource is needed for
this slice (matches how Metals gates deeper Food/Construction by discovery).

### 2.3 New building: `human.steam_engine`

Added to `campBuildings`, following the existing entry shape (wood/stone cost,
`costGrowth`, `discovery`, `effect`):

```ts
{
  id: 'human.steam_engine',
  name: 'Steam Engine',
  wood: 40,
  stone: 40,
  costGrowth: 1.15,
  discovery: 'human.steam_engine',
  effect: 'Burns fuel to generate Mechanical Power and automate one manual job; stalls without fuel',
}
```

It reuses the existing **Wood Camp** jobs — Woodcutting is the first job to
automate (an established, high-wood job, so the multiplier is visible). No new
resource or new worker role is introduced this slice.

### 2.4 Automation mechanic (the core — automation-with-skill)

One engine, when **staffed** and **fueled**, does two things at once:

1. **Automates a manual job.** The engine produces Woodcutting output on its own
   while staffed; it no longer needs a manual click. The worker is "assigned to
   the engine."
2. **Generates Mechanical Power**, and the power available applies a
   **multiplicative bonus to Woodcutting output** (the era's first exponential
   multiplier "comes from power", per the arc). Provisional, capped design:
   power grants up to a **×2 cap** on Woodcutting, scaling with available power,
   so more fueled engines → more wood — but the cap + fuel logistics prevent
   runaway. Exact curve pinned by tests.

**Stall rule (the skill-transfer mechanism):** while fueled the engine runs and
the multiplier stands. When **fuel is exhausted** the engine stops generating
power, the multiplier collapses, and the automated job **reverts to manual** —
the worker returns to the player's control. Fuel for this slice is **Wood** (the
engine burns Wood as its cheap initial fuel; coal is a later slice). So the
decision the player now makes is _fuel logistics_: keep the wood line fed, or the
power (and the wood it multiplies) collapses.

This keeps the loop **visible and reversible at all times** (see 2.5). No power is
ever produced without visible active fuel being consumed.

### 2.5 Automation-with-skill guardrails

- **Never removed:** every engine has a visible staff/auto control; the player can
  unstaff and reassign the worker, or resupply fuel, any time.
- **Visible stall:** when fuel is low/zero the engine and the resources HUD show a
  clear `"stalled — add fuel"` warning, never a silent drop.
- **No offline/mandatory automation** (D29): the engine only runs during visible
  active play; hidden/suspended time produces nothing.
- **Capped multiplier:** the ×2 cap + fuel drain keep power a _decision_, not an
  infinite button.

### 2.6 What is OUT of scope for this PR (the arc, not this slice)

Coal as a higher-density fuel; the cooling-water stall (Watt's separate
condenser efficiency); high-pressure engines (smaller/cheaper); railways/
transport logistics; and era-2's cement gating material with the electricity/
aluminum era. Each is its own later slice. Keeping them out keeps this one
connected and testable.

---

## 3. Wiring points (build-ready)

1. **`src/content/settlement.ts`**
   - Add discovery `human.steam_engine` (branch `Industrial`, `requires`
     `['human.crucible_steel']`, `knowledge` 60, `village`, `effect`, `science`).
   - Add building `human.steam_engine` to `campBuildings`.
   - Add `'Industrial'` to the `campDiscoveryBranch` union and to the
     SettlementView branch list (the `.map((branch) => …)` list near the
     Woodlands entry).
2. **`src/engine/settlement.ts`**
   - `campSupply` / `stepCamp`: generate Mechanical Power per staffed+fueled
     engine; drain Wood as fuel per engine per step; apply the power multiplier to
     Woodcutting via the existing `campProductivity()`/`campSupply` path; revert to
     manual (power 0) on fuel exhaustion.
   - Keep automation mutually consistent with arrivals/food (an engine that
     automates woodcutting still needs its people fed — the existing food demand
     already covers this; verify starvation is not silently bypassed).
3. **`src/engine/campaign.ts`**
   - Add `mechanicalPower?` to `HumanCamp.resources`; default `0`; finite,
     non-negative validation.
4. **`src/ui/SettlementView.tsx`**
   - Show Mechanical Power in the HUD; show the steam engine's staffed/fueled/
     stalled state with the stall warning.
5. **Tests (red→green)**
   - Engine: unit test power generation while fueled, stall without fuel,
     multiplier applies while powered and collapses when stalled, job reverts to
     manual, save/load persists `mechanicalPower`, and the ×2 cap holds.
   - e2e: climb to `crucible_steel` → research `steam_engine` → build engine →
     watch Power accumulate and Wood drain → cut fuel → watch stall + reversion →
     restore fuel → confirm multiplier returns; phone viewport; screenshots under
     `output/steam-power/`.

---

## 4. Acceptance

- The brief's acceptance criteria are met; no out-of-scope items (coal, cooling,
  railways, cement/era-2) are implemented.
- `npm run check` (format/lint/typecheck/unit/build) and production e2e green on
  the head commit.

## 5. Saves and data

New field `mechanicalPower` in `HumanCamp.resources`; **schema version bump**;
invalid-import handling (`mechanicalPower` absent → default `0`, finite/non-
negative validated); recovery preserves existing saves. See the merge-pr-gate.

## 6. Limitations and risks

- Balance is provisional; the fuel-as-Wood model and the ×2 multiplier curve are
  to be pinned by tests and tuned, not asserted correct.
- Automation reuses the existing worker model; must verify it cannot double-count
  output against manual woodcutters or bypass the starvation/arrival checks.
- Historical source is Wikipedia (secondary); the mapping is a documented game
  abstraction, not a measured yield.
