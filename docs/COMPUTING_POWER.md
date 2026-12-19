# Computing Power — the post-electricity (computing) era slice

**Status:** design (research + scope) for review, 20 December 2026. Not yet
implemented. This continues the **civilisation → industry → space** multi-era
arc (`project-game-design-direction.md`; TECH_EXPANSION; the electric-power
slices PR #43 Steam, PR #46 Power Plant). It is the slice that follows the
electricity era: **computing / silicon**.

**Scope:** one connected, tested slice per PR. This slice introduces
**Computing Power** as the era's power/resource plus a single
**Semiconductor Fab** that, on Electrical Power and purified silicon, generates
computing and applies a **research (knowledge) multiplier**. It is
**multiplier-only** for this slice (direct automation of the observing job was
deliberately deferred to a later slice, exactly as Electricity deferred direct
line automation — "factories deferred, the multiplier alone carries the
era's gain"). The deferred automation of the observing job was implemented in a
follow-up slice; everything past that (transistor → IC → microprocessor, memory,
the space era) is **out of scope** for this PR.

**Engine-surface authorization:** every content slice has been
**content-authoring only** — add a discovery + its `has()` effect + red→green
tests, no new engine surface. This slice does **not** add new engine surface: it
reuses the era-agnostic `PowerConfig`/`powerState` model already shared by
Steam (`mechanicalPower`) and Electricity (`electricalPower`) — the comment on
`PowerConfig` in `src/engine/settlement.ts` explicitly names Computing as the
third consumer of that surface. It adds a **new resource** (`computingPower`)
and a new discovery/building/branch, all additive-optional like the prior power
resources. This is consistent with the arc: each era reuses one reusable power
surface and binds its own `PowerConfig`.

---

## 1. Research basis

The design follows the project's own rule (TECH_EXPANSION #2: ladders map to
documented histories) and its standing mandate to borrow from and out-do Evolve
Idle. Both sources are cited inline; the mapping is a game abstraction, never a
measured historical yield — matching the `science:` strings on every node.

### 1a. Sourced historical sequence (transistor → silicon → integrated circuit)

Source: Wikipedia, _History of computing hardware_, _History of the transistor_,
_Integrated circuit_, _Silicon purification_, and _Moore's law_ (secondary
sources; dates are the standard textbook sequence). The advance is a ladder of
**improvement steps**, never a single "invention" — the same shape the game's
ladders already use.

| Step (date)                                         | What it added                                                                          | Capability in game terms                                                                                    |
| --------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Silikon refining / zone refining (Pfann, ~1950s)    | Ultra-pure silicon crystals from sand (silica); semiconductor-grade needs ~99.9999999% | **The scarce feedstock** — energy-hungry electrolysis/refining you cannot make without power + refractories |
| Point-contact transistor (Bardeen & Brattain, 1947) | First working transistor at Bell Labs                                                  | Switch/amplify without moving parts — the on/off that replaces vacuum tubes                                 |
| Junction transistor (Shockley, 1948)                | Doped-semiconductor transistor, manufacturable                                         | Reliable, scalable switching                                                                                |
| Integrated circuit (Kilby, TI, 1958 / Noyce, 1959)  | Multiple transistors on one silicon chip (planar process)                              | **The breakthrough** — compute condenses onto one wafer; the "chip"                                         |
| MOSFET scaling + microprocessor (Intel 4004, 1971)  | Cheap, dense, low-power computing on a chip                                            | The slice **after** this one — automated research, memory, the computing age                                |

Context (the material cascade, per the arc): fabrication is
**energy- and purity-hungry** — single-crystal Czochralski growth, clean rooms,
and hyper-pure silicon. That is the "scarce input you couldn't make before" the
roadmap calls for: the fab only exists where you have **electrical power** and a
**purified-silicon** feedstock. Game mapping for the **first slice**: take the
foundational jump — **the transistor + silicon IC as a knowledge accelerator**.
The fuel/cooling/material breadth (aluminum + broad electrolysis,
transistor→IC→microprocessor) is the _later_ slices.

### 1b. Idle/incremental research (breakthrough + automation, skill not removal)

Source: Wikipedia _Idle game_ + the project's own `DESIGN_RESEARCH.md`
(Evolve inspection, "Playing to Wait", "The Math of Idle Games") +
`project-game-design-direction.md` (the "explosive-growth upgrades" and
"breakthroughs" of the deferred systems layer, repurposed here as historical
thresholds).

Evolve Idle's late-game feel comes from **breakthroughs** (one-time capability
jumps gated on accumulated tiers) and **×N multipliers**. We repurpose both as
historical milestones (the transistor is the breakthrough) rather than bare
buttons. The genre's canonical failure — automation hollowing out the player —
is answered exactly as in the Steam slice (TECH_EXPANSION §"Breakthroughs" and
the Steam doc §1b): computing **transfers** skill from reflexes to decisions. If
the electrical grid is overwhelmed, computing stalls and research reverts to the
player. Skill is relocated to **grid/logistics** (keep the power plants fed with
wood, keep silicon flowing) — never removed.

---

## 2. The slice — concrete

### 2.1 New resource: Computing Power (unit `Gflops`)

- Added to `HumanCamp.resources.computingPower` (save schema; default `0`;
  validation — finite, non-negative; **additive-optional, no schema bump**, the
  same convention as `mechanicalPower`/`electricalPower`/`concrete`).
- Generated by a staffed, powered Semiconductor Fab. Displayed in the resources
  HUD alongside Power / Stone / Knowledge.
- Provisional coefficient (to be pinned by red→green tests): a fab at full
  output produces `~1.0 Gflops/s` while powered.

### 2.2 New branch: `Computing`

A new visible branch in the research view (the `.map((branch) => …)` list in
`SettlementView.tsx`), so topping out computing reads as a distinct, later
sub-era of the industrial arc — parallel to how `Cement`/`Woodlands` are their
own sections. The `branch` field is a loose `string`, so no union change is
required.

### 2.3 New discoveries

```ts
// The scarce advanced feedstock — purification you cannot make without power.
{
  id: 'human.silicon_purification',
  name: 'Silicon Purification',
  knowledge: 35,
  effect:
    'Purify silicon from sand via energy-intensive electrolysis — the feedstock for chips',
  requires: ['human.power_plant', 'human.portland_cement'], // electricity + clean-room refractories
  village: true,
  branch: 'Computing',
  science:
    'Semiconductor-grade silicon must be ~99.9999999% pure; growing it into ' +
    'single crystals is energy-hungry, so the feedstock only exists where power and refractories do.',
}
```

```ts
// The breakthrough that unlocks the fab — transistors unified on one chip.
{
  id: 'human.transistor',
  name: 'Transistor',
  knowledge: 55,
  effect:
    'Unlock the Semiconductor Fab: compute on silicon to accelerate research',
  requires: ['human.silicon_purification'], // transitively electricity + cement
  village: true,
  branch: 'Computing',
  science:
    'Bardeen, Brattain and Shockley turned silicon into a switch; Noyce and ' +
    'Kilby put many on one chip. The chip models knowledge acceleration, not a measured output.',
}
```

The `power_plant` + `portland_cement` `requires` on `silicon_purification` **are**
the electricity + cement gating materials — captured by the discovery tree, so no
new spendable resource is needed to gate the fab (matches how Metals gates
deeper Food/Construction, and how the Power Plant gates on `portland_cement`).

### 2.4 New building: `human.semiconductor_fab`

Added to `campBuildings`, following the existing entry shape:

```ts
{
  id: 'human.semiconductor_fab',
  name: 'Semiconductor Fab',
  wood: 80,
  stone: 120,
  bricks: 40,
  concrete: 40,
  costGrowth: 1.15,
  discovery: 'human.transistor',
  effect:
    'Runs on Electrical Power and silicon to produce Computing Power that accelerates research; stalls if the power grid fails',
}
```

It is **expensive and advanced** (wood/stone/bricks/**concrete**), so it only
appears after the concrete and electric grids exist. No new worker role is
introduced — it reuses the existing buildings/workers model.

### 2.5 Computing mechanic (the core — multiplier on research, fuelled by the grid)

One fab, when **staffed** and **powered**, does one thing this slice:

1. **Generates Computing Power**, and the power available applies a
   **multiplicative bonus to the entire knowledge (research) line** —
   observing + studying. This is the era's exponential multiplier, and it is the
   first multiplier that accelerates _knowledge_ (the late-game bottleneck), not
   a material line. Provisional, capped design: computing grants up to a capped
   × multiplier, scaling with available computing power, so more powered fabs →
   faster research — but the cap + fuel logistics prevent runaway.

The fab runs on **Electrical Power** (the previous era's resource): its
`PowerConfig.input` is `'electricalPower'`, so it draws from the electrical grid
exactly as the Power Plant draws wood. This makes the cascade visible and
reversible:

- `wood ──(Power Plant)──► electricalPower ──(Fab)──► computingPower ──► research`
- The fab's electrical drain nets against the Power Plant's generation
  (`drainLine: false` — electrical power is not a multiplied "line", so the net
  electrical rate is `ep.power − cs.drain`). Build too many fabs relative to
  power plants and the grid is overwhelmed, **electrical power hits 0, and the
  fab stalls** — research collapses to the manual rate. The decision the player
  now makes is **grid logistics**: keep the (wood-fed) power grid ahead of the
  computing load, or the research acceleration stalls.

This keeps the loop **visible and reversible at all times**. No computing power
is ever produced without visible active electrical power being consumed
(mechanically, the drain subtracts from the electrical stock exactly as the
Power Plant's wood burn subtracts from wood).

**Research automation (implemented):** computing automating the _observing_ job
(additive knowledge output folded into the multiplied line, like the Steam engine
automates Woodcutting) was implemented in a follow-up slice — the analog of
Steam's woodcutting automation. Each running Fab adds `CAMP.observingPerWorker`
knowledge to the multiplied research line; it stalls with the multiplier when the
Electrical grid runs out, so the skill stays in grid logistics, never removed.

### 2.6 Automation-with-skill guardrails

- **Visible stall:** when electrical power is low/zero the fab and the HUD show a
  clear `"stalled — add power"` warning, never a silent drop (same treatment as
  the steam/electricity stalls).
- **Never removed:** every fab has a visible staff/power control; the player can
  stop it or resupply the grid any time.
- **No offline/mandatory automation** (D29): computing only runs during visible
  active play; hidden/suspended time produces nothing.
- **Capped multiplier + research cap:** the multiplier cap and the existing
  `campCapacity.knowledge` ceiling keep computing a _decision_, not an infinite
  button.

### 2.7 What is OUT of scope for this PR (the arc, not this slice)

Automation of the observing job was implemented in a follow-up slice; aluminum
and broad electrolysis; the transistor → IC → microprocessor progression;
memory/storage; research queues / research directives; and the space era
(rocket alloys / launches). Each is its own later slice. Keeping them out
keeps this one connected and testable.

---

## 3. Wiring points (build-ready)

1. **`src/content/settlement.ts`**
   - Add discovery `human.silicon_purification` (branch `Computing`,
     `requires: ['human.power_plant', 'human.portland_cement']`, `knowledge` 35,
     `village`, `effect`, `science`).
   - Add discovery `human.transistor` (branch `Computing`,
     `requires: ['human.silicon_purification']`, `knowledge` 55, `village`,
     `effect`, `science`).
   - Add building `human.semiconductor_fab` to `campBuildings`.
   - Add `'Computing'` to the SettlementView branch list (the `.map((branch) => …)`
     list near `Industrial`).
   - Add `'computingPower'` to the `CampResource` union.
2. **`src/engine/settlement.ts`**
   - Add `COMPUTING_POWER_CONFIG: PowerConfig` bound to `human.semiconductor_fab`,
     `input: 'electricalPower'`, `line: 'observing'`, `drainLine: false`, and a
     provisional `multiplier` (research accelerator, to be pinned).
   - `campSupply`: add `const cs = powerState(camp, COMPUTING_POWER_CONFIG);`
     and apply `cs.multiplier` to the **knowledge** return value (the only major
     multiplier-less line); change the electrical rate to `ep.power − cs.drain`
     so the fab drains the grid. Add `computingPower: cs.power` to the supply.
   - `campCapacity`: cap `computingPower` at `COMPUTING_POWER_CONFIG.stockCap`.
   - `stepCamp`: track `computingPower` stock via the new supply rate.
   - `campRates`: expose the computing rate (for the HUD).
3. **`src/engine/campaign.ts`**
   - Add `computingPower?` to `HumanCamp.resources`; default `0`; finite,
     non-negative validation (alongside the other additive-optional resources).
4. **`src/ui/SettlementView.tsx`**
   - Show Computing Power in the HUD; show the fab's staffed/powered/stalled
     state with the stall warning; render the `Computing` branch.
5. **Tests (red→green)**
   - Engine: unit test computing generation while powered, stall on electrical-
     power exhaustion, the research multiplier applies while powered and collapses
     when stalled, the fab draws the grid (net electrical), save/load persists
     `computingPower`, and the multiplier cap holds.
   - e2e: climb to `power_plant` → `portland_cement` → `silicon_purification` →
     `transistor` → build the fab → watch Computing accumulate and research rate
     rise; overload the grid (too many fabs, too few power plants) → watch stall +
     research revert; restore power → confirm the multiplier returns; phone
     viewport; screenshots under `output/computing-power/`.
   - Update `remembering.test.ts`'s recorded-count assertion (it auto-discovers
     every discovery; two new nodes shift the count — see how prior slices
     handled this).

---

## 4. Acceptance

- The brief's acceptance criteria are met; no out-of-scope items (research
  automation, aluminum/electrolysis breadth, IC→microprocessor, memory, space)
  are implemented.
- `npm run check` (format/lint/typecheck/unit/build) and production e2e green on
  the head commit.

## 5. Saves and data

New additive-optional field `computingPower` in `HumanCamp.resources`; **no
schema version bump** (the additive-optional camp resources `mechanicalPower`,
`electricalPower`, `concrete` were all added at schema v2 without a bump; absent
→ default `0`, finite/non-negative validated); recovery preserves existing saves.
See the merge-pr-gate.

## 6. Limitations and risks

- Balance is provisional; the research multiplier curve and the electrical drain
  are to be pinned by tests and tuned, not asserted correct.
- Computing draws the electrical grid (`ep.power − cs.drain`); verify the net
  electrical stock cannot go negative and that a stalled fab does not crash the
  power-state model (it returns running 0, multiplier 1, exactly like the others).
- Historical source is Wikipedia (secondary); the mapping is a documented game
  abstraction, not a measured yield.

## 7. Slice roadmap (this PR, and the arc after it)

- **This PR (slice 1):** Computing Power + Semiconductor Fab + research
  multiplier, gated by electricity + cement + silicon.
- **Follow-up slice (implemented):** automation of the observing job (research
  automation-with-skill), the analog of Steam's woodcutting automation.
- **Later slices:** aluminum + broad electrolysis; transistor→IC→microprocessor;
  memory; the space era (rocket alloys, launches, a visible milestone).
