# Content Expansion — Graduated Pre-Modern Tech Ladder

**Status:** design approved (2026-12-18). Splitting into merge-held slices.
**Scope:** extend the human chapter's tech ladder gradually through the
pre-modern period. No industrial/modern/space tech yet.

## Design intent (constraints)

1. **Gradual, not jumpy.** Each step of a real historical sequence is its own
   node — no single "unlock steel" leap. A branch climbs in small steps.
2. **Follow historical evidence.** Ladders map to documented histories of
   metallurgy, writing, agriculture and architecture (Bronze Age → Iron Age →
   crucible steel; tokens → proto-cuneiform → alphabet → paper;
   ard → heavy plough → three-field rotation; post-and-lintel → arch →
   vault → dome → flying buttress).
3. **Pre-modern ceiling.** The endgame sits at late-medieval / early-Renaissance
   (~1400–1500 CE): flying buttresses, crucible (wootz) steel, paper,
   three-field rotation. That is a complete "Civilisation → early Technology"
   arc on its own — no steam, no industry, no space.
4. **Skill expression over automation.** Multipliers compound by _build order_;
   the player earns influence by choosing which ladder to top out first, not by
   pressing more buttons.
5. **Evolve Idle mechanics, but more content.** Milestone _breakthroughs_ and
   _per-node cost scaling_ replace idle counters as historical thresholds.
   Content density comes from granularity + cross-branch interlocks +
   choose-your-tradition variety, not just a longer linear grind.

## How discoveries apply (engine contract)

- A discovery is gated by `requires`; unlocking a building is programmatic.
- Effects live in `src/engine/settlement.ts`, not the effect string:
  - `campProductivity()` — per-worker rate multipliers via `has(camp, 'human.XXX')`.
  - `campCapacity()` — storage multipliers the same way (knowledge capacity is
    base + archive/library buildings + flags).
- New **branches** need an entry in the `SettlementView.tsx` branch list;
  existing branches do not.
- **Slices are content-authoring only** until the systems layer (Phase 3): add
  the discovery, add its `has()` effect, add red→green tests. No new engine
  surface.

## Graduated ladders (existing → new)

Knowledge cost is monotonic within a branch. Existing IDs kept; new nodes in
lowercase `human.<snake>`.

### Knowledge (branch, existing — Slice 1)

oral_tradition(8) → tallying(16) → **proto_writing(22)** → shared_measures(28)
→ **alphabet(30)** → apprenticeship(32) → **writing_materials(38)** →
written_records(48).

- `proto_writing`: durable record-keeping (proto-cuneiform); observers ×1.25.
- `alphabet`: phonetic alphabet including vowels; study ×1.25, opens literacy.
- `writing_materials`: papyrus → parchment → paper; knowledge capacity +flat;
  study ×1.15.

### Food (thin today: 2 nodes — Slice 3)

cultivation(6) → seed_selection(10) → **light_plough(16)** →
**draft_animals(22)** → **heavy_plough(28)** → irrigation(32) →
**two_field_rotation(36)** → **three_field_rotation(42)** →
**selective_breeding(48)**.

- `heavy_plough` requires early **Metals** (iron ploughshare) → cross-branch
  interlock. `three_field_rotation` introduces legumes (food ×1.25).

### Metals (branch does not exist yet — Slice 2)

**copper_smelting(14)** → **bronze_working(20)** → **leadBronze(26)** →
**iron_smelting(32)** → **iron_tools(38)** → **carbon_control(44)** →
**crucible_steel(52)**.

- New branch → add `SettlementView` branch list entry + new metal-works building.
- Bronze/iron tools gate deeper Food, Construction and mining output.

### Construction (Slice 4)

existing brick_firing(24) → storehouse_design(32) → masonry(36) →
scribe_training(40) → insulated_kilns(44) → bonded_brickwork(50), plus a
graduated architecture spine: **arch(40)** → **timber_trusses(44)** →
**vault(48)** → **dome(52)** → **flying_buttress(56)** → **ribbed_vault(62)**.

- Ribbed vault / flying buttress enable taller, thinner-walled space
  (library/housing pay-off).

### Containers (Slice 5)

cordage(8) → baskets(12) → clay_preparation(12) → controlled_firing(18) →
pottery(24), plus **glazed_ware(30)** → **faience(36)** → **glassmaking(44)**.

### Preservation / Fibre

Already reasonably gradual (drying → smoking → salt-curing → fermentation;
fibre → weaving → treating). Extend by one node each only if density is
wanted; low priority.

## Content-density multipliers (beat Evolve Idle without lengthening the critical path)

1. **Cross-branch interlocks.** A web, not a line: alphabet unlocks administrative
   surplus (late Food caps); surveying/arch unlocks larger Construction; iron
   gates deep ploughs and stone carving. Each node gates _other_ branches' late
   tiers → effective content multiplies.
2. **Choose-your-tradition.** Past a literacy/iron threshold, replay variety:
   a Mediterranean path (arch/vault/dome), an East-Asian path (paper +
   dougong bracketing, crucible steel), a Mesoamerican path (terracing +
   chinampas). Same resources, different tech identity. Implemented as parallel
   late `requires` chains the player can invest in — not filler.
3. **Breakthroughs (systems layer).** One-time capability jumps gated on
   accumulated tiers — the Evolve Idle mechanic repurposed as historical
   breakthroughs. Pushed to Phase 3.

## Era mapping & ceiling

- origins / adaptation: pre-village (existing).
- civilisation: the eight village branches, ceiling raised to ~62.
- early Technology (pre-modern): the capstone tiers above (crucible steel,
  flying buttress, paper, three-field rotation).
- industry / space: **deferred** — not part of this expansion.

## Slices (each a merge-held PR, red→green, content-authoring only)

1. **Knowledge/writing ladder** — proto_writing, alphabet, writing_materials.
   Existing branch; generation + storage effects only. **START HERE.**
2. **Metals branch** — copper → bronze → iron → steel. New branch, UI list,
   metal-works building.
3. **Food ladder** — plough chain + three-field rotation; heavy_plough → Metals
   interlock.
4. **Construction ladder** — arch → vault → dome → trusses → flying buttress →
   ribbed vault.
5. **Containers ladder** — glazed ware, faience, glassmaking.
6. **Choose-your-tradition + breakthroughs** — the systems layer (Phase 3).

## Testing / workflow notes

- Red→green: tests against current `origin/main` first, then effects.
- Keep `npm run check` green (format + lint + typecheck + unit + build) and
  production e2e before opening a PR.
- New branches touch the `SettlementView` branch list — verify render + e2e.
- Remembering.test.ts auto-discovers every discovery; adding nodes can change its
  recorded-count assertion — update expectations when a slice adds nodes.
- Commit with Prettier applied. Merge held until authorized; squash + delete
  branch on the green commit (see merge-pr-gate).
