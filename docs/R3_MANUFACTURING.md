# R3 manufacturing

Owner requested implementation of the [manufacturing roadmap](CIVILISATION_REVIEW.md) after R2. Branch codex/r3-manufacturing from dcfe1ea. Acceptance: reachable Iron, Steel, Lumber and Machine Parts with repeatable sinks, a meaningful manual/powered choice, conserved labour and inputs, active-only paid work, old save compatibility, compact prices and pause guidance. Verify the existing first-cell-to-Fab route as well as the new side branch. Keep the current Cement Kiln / Mixer payment and preserve earlier unlocks. No trade, dependencies or deployment.

## Playing the branch

The settlement now contains 85 discoveries and 36 buildings. The five new techniques are optional. Earlier Steam Engine, Power Plant, Concrete and Fab prices stay intact. The existing Cement Kiln + Concrete Mixer use Lime, Wood and Stone in one transaction with cement implicit. Ordinary stone is not iron ore. Stone in the smelting recipe abstracts an ore-bearing rock stock. Charcoal represents fuel and processed carbon.

1. Research Iron Smelting and Char Burning, then **Ore Dressing** (24 Knowledge). Build Metal Works, a Char Kiln and a staffed Workshop. Charcoal uses Study time. Metal Works uses spare hands.
2. **Frame Saws** (30, also needs Iron Tools) opens the Sawmill and Row Houses. Spend the first Iron on sawing, reserve it for Steelworks, or make both with one smelt.
3. **Steel Refining** (36, also needs Crucible Steel) opens Steelworks. **Machine Tools** (44, needs both branches) opens the Machine Shop. Lumber is now either housing or a component.
4. Actually deliver four Machine Parts to reveal **Precision Gauges** (48). Imported stock alone does not qualify. The first four parts can buy a Tool Factory for resource output or Instrument Works for research. A second batch funds the other choice. Neither path locks the other out.

| Order         | Single batch                   | Worker seconds | Powered alternative           |
| ------------- | ------------------------------ | -------------: | ----------------------------- |
| Iron          | 10 Stone + 1 Charcoal → 8 Iron |             12 | —                             |
| Lumber        | 12 Wood → 8 Lumber             |             12 | 4 Mechanical Power, 4 seconds |
| Steel         | 4 Iron + 2 Charcoal → 6 Steel  |             18 | —                             |
| Machine Parts | 4 Steel + 4 Lumber → 4 Parts   |             24 | 8 Mechanical Power, 8 seconds |

One paid manufacturing order at a time. Each copy of the matching facility gives one slot. Preserving, fibre and coppicing take priority over manufacturing if staffing shrinks. Study jobs are separate. A lack of free hands or food pauses work. Reassignment resumes it. Storage must fit the batch. Ready output waits for room, releases labour and credits once. No offline work.

Batch choices 1/5/25 pay the full material bill. Shared setup scales work and power by 1/3/8 respectively. The first prototype charged 200 power for 25 Parts batches against a grid cap of 100. The revised full run costs 64 power and 64 worker seconds, or 192 worker seconds manually. All coefficients are initial gameplay choices. A powered order uses banked Mechanical Power up front and needs no further electricity.

| Repeatable building | Base cost before Shared Measures and 1.15 growth | Benefit                                                        |
| ------------------- | ------------------------------------------------ | -------------------------------------------------------------- |
| Sawmill             | 20 Wood + 2 Iron                                 | Milling slot                                                   |
| Steelworks          | 12 Wood + 20 Stone + 4 Iron                      | Refining slot                                                  |
| Row Houses          | 8 Lumber + 10 Stone                              | 8 housing                                                      |
| Machine Shop        | 4 Lumber + 2 Steel                               | Machining slot                                                 |
| Tool Factory        | 6 Lumber + 4 Parts                               | +15% per copy to staffed farming, woodcutting and stoneworking |
| Instrument Works    | 2 Steel + 4 Parts                                | +1 Study slot and +25% per copy to Study productivity          |

## Handoff

[Versioned recipe terms](../src/content/manufacturing.ts), [content](../src/content/settlement.ts), [settlement accounting](../src/engine/settlement.ts), [validation](../src/engine/campaign.ts), [Industry controls](../src/ui/ManufacturingPanel.tsx). Schema 2 gains optional iron, lumber, steel and parts, produced.parts, and a version 1 manufacturing order (product, batches, powered, workLeft). Version 1 computes paid inputs and output from fixed terms. Preserve these terms or migrate orders before changing recipes. Building payments share the recipe payment helper and skip zero-cost keys. Batch stocks share material storage and have no fictitious continuous income.

The [route test](../src/engine/manufacturingRoute.test.ts) makes purchases and assignments from the first cell with no seeded resources. Origins takes 71.5 seconds. Human chapter milestones were 209s for village, 1366s for first parts and gauges, 1464s for both industrial payoffs, and 1739s for operating Computing. Total 1810.5 active seconds. This is one scripted strategy, not an estimate for new players. The [browser journey](../tests/e2e/manufacturing.spec.ts) starts from an industrial checkpoint with raw stocks and prior technologies. It builds facilities, produces its own Charcoal and manufactured materials, exports and reloads mid-order and buys the Tool Factory. [Accounting tests](../src/engine/manufacturing.test.ts) exercise both investments, capacity, validation, timing, competing labour and bulk orders.

Historical references: [Hopewell Furnace charcoal production](https://www.nps.gov/hofu/learn/historyculture/charcoal-making.htm), [Springfield woodworking and powered shaping](https://www.nps.gov/spar/learn/historyculture/sa-woodworking.htm), [Springfield production and interchangeability](https://www.nps.gov/spar/learn/historyculture/armory-and-city.htm). These are particular historical examples. Prerequisites, recipe ratios, regional progression and efficiency values are game abstractions.

Recipe captures: [desktop](../output/r3/shop-1440.png), [390px](../output/r3/shop-390.png), [320px](../output/r3/shop-320.png). These checks establish reachability and legibility. They do not settle whether the single order limit is enjoyable over longer play.
