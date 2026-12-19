import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign } from './campaign';
import { initialEconomyState } from './economy';
import { createCampaignSave, loadSave, saveToString } from './save';
import { advanceCamp, campCapacity, campSupply } from './settlement';

// A village camp that has climbed the Industry interlocks (steel, cement, copper
// wiring), the Power Plant discovery, and the Computing branch (silicon
// purification + transistor), with a configurable number of fabs, plants and
// observers. Food is kept in surplus so food fulfillment is 1 and the
// knowledge/Computing numbers are clean. The Semiconductor Fab runs on
// Electrical Power stocked in the grid; here we bank power up-front so the fab
// is running in campSupply exactly as in live play.
function computingCamp(
  overrides: {
    wood?: number;
    electrical?: number;
    plants?: number;
    observers?: number;
    fabs?: number;
    population?: number;
  } = {},
) {
  const wood = overrides.wood ?? 200;
  const plants = overrides.plants ?? 0;
  const population = overrides.population ?? 6;
  const camp = createHumanCamp();
  camp.housing = 24;
  camp.resources = {
    food: 400,
    wood,
    stone: 200,
    knowledge: 300,
    population,
    electricalPower: overrides.electrical ?? 0,
  };
  camp.workers = {
    foraging: 1,
    woodcutting: 0,
    stoneworking: 0,
    farming: 1,
    observing: overrides.observers ?? 0,
    studying: 0,
  };
  camp.buildings = {
    'human.hearth': 1,
    'human.power_plant': plants,
    'human.semiconductor_fab': overrides.fabs ?? 0,
  };
  // The Industry gates (steel + cement + copper) and the Computing prerequisites
  // (silicon + transistor) are the discovery prerequisites; set them so the fab
  // is reachable, exactly as in live play.
  camp.discoveries = {
    'human.copper_smelting': true,
    'human.crucible_steel': true,
    'human.portland_cement': true,
    'human.power_plant': true,
    'human.silicon_purification': true,
    'human.transistor': true,
  };
  camp.settlementProgress = {
    villageEstablished: true,
    populationPeak: population,
    revealedDiscoveries: {},
  };
  return camp;
}

describe('computing — power carries the multiplier', () => {
  it('banks Computing Power with a finite capacity', () => {
    // The stock ceiling mirrors Steam/Electricity: 100 Gf banked, multiplier capped.
    expect(campCapacity(computingCamp()).computingPower).toBe(100);
  });

  it('does nothing without a fab: research is manual, no Computing Power', () => {
    // Powered (grid banked) but empty fab slot: no Computing, multiplier 1.
    const camp = computingCamp({ observers: 1, electrical: 100 });
    expect(campSupply(camp).computingPower).toBe(0);
    expect(campSupply(camp).knowledge).toBeCloseTo(0.08, 9);
  });

  it('powered fabs multiply research and generate Computing Power', () => {
    const camp = computingCamp({ observers: 1, electrical: 100, fabs: 1 });
    // 1 fab: power 1, multiplier 1 + 1×0.1 = 1.1; the fab also automates one
    // observer (0.08/s), so the multiplied line is (0.08 + 0.08) × 1.1 = 0.176.
    expect(campSupply(camp).computingPower).toBe(1);
    expect(campSupply(camp).knowledge).toBeCloseTo(0.176, 9);
  });

  it('stalls when the grid runs out: Power collapses and the multiplier reverts', () => {
    const fueled = computingCamp({ observers: 1, electrical: 100, fabs: 1 });
    const dry = computingCamp({ observers: 1, electrical: 0, fabs: 1 });
    expect(campSupply(dry).computingPower).toBe(0);
    // No power, multiplier back to 1 — only the manual observer on knowledge.
    expect(campSupply(dry).knowledge).toBeCloseTo(0.08, 9);
    // And the powered camp still boosts research, so the difference is the compute.
    expect(campSupply(fueled).knowledge).toBeGreaterThan(
      campSupply(dry).knowledge,
    );
  });

  it('caps the Power multiplier at ×2 even with far more fabs', () => {
    const camp = computingCamp({ observers: 1, electrical: 100, fabs: 15 });
    // 15 fabs: power 15 → multiplier 1 + min(15,10)×0.1 = 2.0 (capped); the
    // automated 15×0.08 = 1.2 is folded in and multiplied: (0.08 + 1.2) × 2.
    expect(campSupply(camp).computingPower).toBe(15);
    expect(campSupply(camp).knowledge).toBeCloseTo(2.56, 9);
    // Without the cap the multiplier would be 2.5 and knowledge 3.2 — so this
    // pins the ceiling.
    expect(campSupply(camp).knowledge).toBeLessThan(3.2);
  });

  it('accumulates Computing Power and draws the Electrical grid over a step', () => {
    const camp = computingCamp({ observers: 1, electrical: 100, fabs: 1 });
    const next = advanceCamp(camp, 250);
    // fab rate 1 Gf/s for 0.25 s → 0.25 Gf banked.
    expect(next.resources.computingPower).toBeCloseTo(0.25, 9);
    // Electrical is burned to run the fab (0.1/s) but the banked stock still has
    // plenty left.
    expect(next.resources.electricalPower).toBeLessThan(100);
    expect(next.resources.electricalPower).toBeGreaterThan(99);
  });

  it('persists Computing Power through a save round-trip', () => {
    const camp = computingCamp({ observers: 1, electrical: 100, fabs: 2 });
    const stepped = advanceCamp(camp, 500);
    // fab rate 2 Gf/s for 0.5 s → 1.0 Gf banked.
    expect(stepped.resources.computingPower).toBeCloseTo(1.0, 9);
    const json = saveToString(
      createCampaignSave(structuredClone(initialEconomyState), {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human: stepped,
      }),
    );
    const loaded = loadSave(json);
    expect(loaded.campaign.human!.resources.computingPower).toBeCloseTo(
      stepped.resources.computingPower ?? 0,
      9,
    );
  });
});

describe('computing — research automation', () => {
  it('automates research proportional to running fabs, boosted by the multiplier', () => {
    // 1 powered fab multiplies knowledge AND automates one observer (0.08/s):
    // the multiplied line is (0.08 + 0.08) × 1.1 = 0.176, more than the manual
    // only 0.08 — automation folds additive knowledge into the multiplied line.
    const camp = computingCamp({ observers: 1, electrical: 100, fabs: 1 });
    expect(campSupply(camp).knowledge).toBeCloseTo(0.176, 9);
    expect(campSupply(camp).knowledge).toBeGreaterThan(
      campSupply(computingCamp({ observers: 1, electrical: 100 })).knowledge,
    );
  });

  it('stalls its automation with the multiplier when the grid runs out', () => {
    // 2 powered fabs: multiplier 1.2, automation 2×0.08 = 0.16 → (0.08 + 0.16)
    // × 1.2 = 0.288.
    const fueled = computingCamp({ observers: 1, electrical: 100, fabs: 2 });
    expect(campSupply(fueled).knowledge).toBeCloseTo(0.288, 9);
    // Drained grid: both the multiplier and the automation revert (1 / 0), so
    // research collapses back to the manual-only 0.08.
    const dry = computingCamp({ observers: 1, electrical: 0, fabs: 2 });
    expect(campSupply(dry).knowledge).toBeCloseTo(0.08, 9);
    expect(campSupply(fueled).knowledge).toBeGreaterThan(
      campSupply(dry).knowledge,
    );
  });

  it('caps its automation output with the Power multiplier', () => {
    // 20 fabs: automation 20×0.08 = 1.6 folded in; the multiplier is capped at
    // ×2 → (0.08 + 1.6) × 2 = 3.36. Without the cap the multiplier would be
    // 3.0 and the line 1.68 × 3 = 5.04 — so this pins the ceiling.
    const camp = computingCamp({ observers: 1, electrical: 100, fabs: 20 });
    expect(campSupply(camp).computingPower).toBe(20);
    expect(campSupply(camp).knowledge).toBeCloseTo(3.36, 9);
    expect(campSupply(camp).knowledge).toBeLessThan(5.04);
  });

  it('automates research without a staffed observer or a hearth slot', () => {
    // No manual observer (and the factory's single hearth could host one), yet
    // one powered fab still produces research — automation is rate folded into
    // the multiplied line, not a worker you must staff into a hearth slot.
    const camp = computingCamp({ observers: 0, electrical: 100, fabs: 1 });
    // Automation 0.08, multiplier 1.1 → 0.08 × 1.1 = 0.088.
    expect(campSupply(camp).knowledge).toBeCloseTo(0.088, 9);
  });
});
