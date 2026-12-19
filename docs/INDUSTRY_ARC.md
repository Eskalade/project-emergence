# Industrial Era Content Expansion — Civilisation → Industry → Space

**Status:** design for review, 19 December 2026.
**Predecessors:** `TECH_EXPANSION.md` (pre-modern ladder — **done/merged**), and
`STEAM_POWER.md` (the **first** industrial slice — Mechanical Power + steam
automation, merged as PR #43).
**Backlog:** M4 — "energy systems, supply chains, research institutions,
logistics, planetary conditions and expansion."

This doc defines the whole post-civilisation arc and how it is delivered. It
sits above the pre-modern `TECH_EXPANSION.md`; the two must read together.

## 1. Design intent (constraints)

1. **Gradual, historical.** Every era is a ladder of improvement steps, never a
   single "unlock X" leap. Each node maps to a documented history of a craft
   (materials science, electrical engineering, computing) — the rule
   `TECH_EXPANSION` #2 already sets.
2. **Material cascade.** Each era is gated by an **expensive, more-advanced
   material** you could not make before:

   | Era          | Gating material         | New power/resource                             | Multiplier   | Automation-with-skill | Visible milestone                                 |
   | ------------ | ----------------------- | ---------------------------------------------- | ------------ | --------------------- | ------------------------------------------------- |
   | Civilisation | steel (crucible)        | —                                              | build-order  | —                     | —                                                 |
   | **Industry** | **cement**              | Mechanical Power (done) → **Electrical Power** | from power   | steam → machines      | **first engine lights up** → **grid comes alive** |
   | **Space**    | silicon / rocket alloys | **Computing Power**                            | from compute | factories             | **a launch lights up**; satellites boost research |

   The cascade is _scarcity → abundance_: each material unlocks inputs the prior
   era could not make, so growth snowballs (the "like Evolve Idle but better"
   depth target).

3. **Power carries the multiplier.** The era's exponential multiplier
   _comes from power_ (steam → electricity → computing), not from bare ×N buttons.
   Power is a decision: it can run dry and the multiplier collapses.
4. **Automation-with-skill, never removed.** Machines do the grind;
   engineering/maintenance/fuel/routing stay the decision. When fuel or input
   runs out the machine stalls and the job reverts to the player. This is the
   arc's differentiator and the reason the engine-surface crossing was
   authorized.
5. **Web, not line.** Cross-branch interlocks multiply effective content: cement
   needs Construction's high-temperature kilns and Metals' iron; electricity
   needs cement (plant structures) and copper (wiring); computing needs
   electricity and silicon. Each node gates other branches' late tiers.
6. **Authoring-first, then layered systems.** Content is authored with the
   existing knowledge/effect/requires model (no engine surface). The reusable
   power surface (below) is the one system change, authorized here, and is
   layered before the first power slice.

## 2. The reusable power surface (authorized architecture)

**Decision (2026-12-19):** Electricity (industry) and Computing (space) both add
a power resource and a power→multiplier effect. Rather than duplicate the power
wiring for each era, a **single, general power surface** is built and reused.
This echoes the Steam Power authorization — a deliberate engine-surface crossing
for the arc's defining mechanic.

**What it models.** A **power resource** is banked in
`HumanCamp.resources.{<era>Power}` (save schema, default 0, validated).
**Powered buildings** generate it while fed by their input (electricity: fuel or
water flow; computing: electricity). The banked power applies a **capped
multiplicative bonus** to a chosen job/resource line through `campSupply`. If the
input runs out, generation stops, the multiplier collapses, and the line reverts
to manual/low output — skill relocated, never removed.

**General shape (era-specific via parameters, not new code paths):**

```
POWER_PER_UNIT      output per running powered unit (e.g. 1.0 Mk/s; 1.0 Ek/s)
RATE_CAP            cap on banked-generation "power available" driving the multiplier
MULTIPLIER          multiplier per unit of power available (e.g. +0.1/unit → ×2 cap)
INPUT_PER_UNIT      input drained per running unit per step (fuel/water/electricity)
LINE                which productivity line the multiplier applies to (woodcutting / ...)
```

**Wiring points (generalized, not per-era):**

- `campSupply`: a single `powerSupply(camp)` reader iterates the era's powered
  buildings, computes generation − input drain, applies the multiplier to the
  configured `LINE`, and reports the rate. One code path serves steam,
  electricity, and computing.
- `stepCamp`: accumulates the power stock the same way `mechanicalPower`
  already accumulates — capped in `campCapacity`.
- `campRates`: reports the power rate the same way.
- Unlock/discovery gates each era's powered buildings; the era's gating material
  (cement for electricity, silicon for computing) is the `requires` gate — same
  pattern as `crucible_steel` gating the steam engine.
- Save schema: add `<era>Power?` to `HumanCamp.resources` with the existing
  finite/non-negative validation; bump the schema version when the first power
  resource is added to a _new_ field (electricity), following the first-colony
  preservation rule. **Steam's `mechanicalPower` is currently a bespoke
  proto-version of this surface — it is migrated onto the general surface in a
  small refactor slice**, so all three eras share one engine path.

**Why a surface, not bespoke:** building electricity's power from scratch and
then computing's would duplicate the generation/multiplier/stall logic three
times and diverge. One surface keeps the arc's three powers consistent and
makes each later power slice smaller, not larger.

**Risk:** migrating merged Steam Power onto the surface is a behavior-preserving
refactor; it must be red→green and e2e-covered before Electricity adopts the
surface. Keep Steam Power fully tested before the refactor.

## 3. Slice ladder (deliver one connected, tested slice per PR)

Each slice is a design doc (sourced historical ladder + idle-game note) →
red→green tests → PR via the D21 path (branch → PR → green `verify` →
squash-merge `--squash --delete-branch`). Authoring-only slices add no engine
surface or schema bump; power slices do.

1. **Cement / Concrete** — _industry's gating material, **content-authoring**._
   (This PR. §4 below.) No engine surface, no schema bump.
2. **Electricity** — _the era's power on the reusable surface._ Electrical Power
   resource, power→productivity multiplier, power plants (gate on cement +
   copper wiring), then factories. **Engine surface + schema bump.**
3. **Steel processes** — Bessemer (1856), open-hearth, alloy steels.
   Content-authoring material deepening; cheap structural steel feeds cement
   (rebar) and railways.
4. **Railways / transport logistics** — move goods, extend reach. May touch
   engine surface (logistics) — scope before building.
5. **Computing** — the space-era power on the same reusable surface.
6. **Rocket alloys / space expansion** — silicon/semiconductors, then the
   planetary expansion and milestone tail.

### Density headroom (authoring, between numbered slices)

The thin ladders get one node each when density is wanted — the template the
Salt-Curing/Tailoring slice (PR #40) established. E.g. a second Cement node
(hydraulic-lime variant) or a second Electricity node (microgrid). Authoring
only; mergeable between numbered slices.

## 4. Slice 1 — Cement / Concrete (researched, build-ready)

The industry gating material, delivered as a gradual historical ladder. It sits
directly on the existing **lime/firing** branch and interlocks Construction
(insulated kilns) and Metals (iron).

### 4a. Sourced historical sequence

Standard textbook sequence (secondary sources: encyclopaedia of construction /
materials history; the mapping is a documented game abstraction, matching the
`science:` strings on every pre-modern node):

| Step (date)                                        | What it added                                             | Capability in game terms                          |
| -------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------- |
| Roman `opus caementicium` (c. 200 BCE)             | Lime + volcanic ash (puzolana) sets hard, even underwater | The original binder; proves hydraulic set is real |
| Smeaton's "patent" lime (1756)                     | Realised clay-rich lime sets underwater for masonry       | First _hydraulic_ lime — a binder usable anywhere |
| Vicat hydraulic lime (1818–1830)                   | Standardised hydraulic binders by clay content            | Predictable set; cheap, low-temperature           |
| Aspdin Portland cement (1824)                      | Burned lime + clay to clinker, then ground                | The modern cement — needs a hot kiln              |
| Reinforced concrete (Monier 1849; Hennebique 1892) | Concrete + iron rebar carries tension                     | Structural concrete — needs iron/steel            |
| Prestressed / precast concrete (20th c.)           | Internal stress before loading                            | Advanced late tier — large spans, factory parts   |

### 4b. Game ladder (branch `Cement`; gradual knowledge cost)

```
lime_burning(14, existing) → hydraulic_lime(18) → portland_cement(26)
                               → reinforced_concrete(40)
                                     → prestress_concrete(48)
```

Interlocks that make it a web:

- `portland_cement` requires **`insulated_kilns`** (Construction, K44) — cement
  needs a hotter kiln than brick/lime. A pure Knowledge climb never opens it;
  the village must fire the kiln, exactly like the Construction-branch reach
  invariant in the roadmap.
- `reinforced_concrete` requires **`iron_tools`** (Metals) — rebar is iron.
- `hydraulic_lime` requires `lime_burning` only — reachable early, the cheap
  first step.

Per-node `science:` / effect (to be finalized when authored):

- `hydraulic_lime`: "Clay-rich lime sets even underwater — Smeaton's dock
  engines, standardized by Vicat. A cheap binder that works where water gets in."
  Effect: flat `campCapacity` bonus (preserved/fibre) — a low-tier storage win.
- `portland_cement`: "Aspdin burned lime and clay to clinker and ground it —
  cement that sets like rock. The binder of the industrial age." Effect: unlocks
  the concrete resource + cement kiln; a capacity jump.
- `concrete` / `reinforced_concrete`: "Concrete takes compression; iron rebar
  takes tension. Hennebique's reinforced concrete made beams, tanks and silos."
  Effect: `campCapacity` + housing payoff; new buildings.
- `prestress_concrete`: "Pre-stress the rebar before the load arrives, so spans
  go farther and parts ship ready." Effect: large late-capacity/storage win.

### 4c. New buildings (authoring)

- **Cement Kiln** — burns limestone at high temperature (needs `portland_cement`)
  into Cement, a new firing ingredient. Reuses the Kiln/Firing batch pattern.
- **Concrete Mixer** — combines Cement + Stone (+ Water) into Concrete.
- **Rebar / Structure Yard** — Iron + Cement into Reinforced panels; feeds
  housing/capacity buildings.

No new resource type beyond `Concrete` (a storage resource, like Bricks), no new
worker role, no engine surface, no schema bump.

### 4d. Testing (red→green)

- Unit: each node's `has()` effect in `campProductivity`/`campCapacity`; the
  Cement Kiln batch pattern; Concrete as a firing ingredient.
- **Reachability e2e**: prove the interlocked climb is real — a village must fire
  ≥ batches of bricks → open `insulated_kilns` → `portland_cement` → `concrete`
  → `iron_tools` → `reinforced_concrete`. This is the Cement-branch analog of the
  Construction-branch reach invariant; verify the kiln, not a pure Knowledge
  climb.
- `remembering.test.ts`: auto-discovers every node — bump the recorded-count
  assertion by the number of new nodes this slice adds.
- `npm run check` (format/lint/typecheck/unit/build) and production e2e green on
  the head commit; screenshots under `output/cement/`.

## 5. Acceptance (slice 1 — Cement)

- The Cement/Concrete branch is content-authoring only: no new engine surface,
  no schema bump, no new worker role.
- All nodes are reachable in real play (verified e2e), including the Construction
  and Metals interlocks.
- `npm run check` and production e2e green on the head commit.

## 6. Open questions for the owner

1. **Breadth.** Full cement→space arc (slices 1–6 above) vs. a focused industry
   tail (cement + electricity) before checking in again? Recommended: ship
   Cement + Electricity, keep the arc doc as the map.
2. **Refactor timing.** Migrate merged Steam Power onto the reusable surface
   _before_ Electricity (cleanest) or let Electricity use the surface and
   migrate Steam later as a follow-up? Recommended: build the surface, migrate
   Steam, then Electricity — so electricity ships on the clean surface.
3. **Win state.** Space Age win vs. an endless post-space tail remains
   unresolved in the roadmap; this arc does not require a decision to proceed
   (each slice is self-contained).

## 7. Notes

- Historical source is secondary (encyclopaedia/textbook sequences); the mapping
  is a documented game abstraction, never a measured yield — matching the
  `science:` strings already used on every pre-modern node.
- Balance is provisional; pin coefficients in red→green tests, tune in playtest.
