import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign } from './campaign';
import { initialEconomyState } from './economy';
import { createCampaignSave, loadSave, saveToString } from './save';
import { advanceCamp, campCapacity, campSupply } from './settlement';

// A village camp that has climbed the Industry interlocks (steel, cement, copper
// wiring) and the Power Plant discovery, with a configurable number of plants
// and quarry workers. Food is kept in surplus so food fulfillment is 1 and the
// stone/power numbers are clean.
function electricityCamp(
  overrides: {
    wood?: number;
    plants?: number;
    stoneworkers?: number;
    foragers?: number;
    farmers?: number;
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
  };
  camp.workers = {
    foraging: overrides.foragers ?? 1,
    woodcutting: 0,
    stoneworking: overrides.stoneworkers ?? 1,
    farming: overrides.farmers ?? 1,
    observing: 0,
    studying: 0,
  };
  camp.buildings = { 'human.stone_camp': 1, 'human.power_plant': plants };
  // The Industry gates (steel + cement + copper) are the discovery prerequisites
  // for the plant; set them so the plant is reachable, exactly as in live play.
  camp.discoveries = {
    'human.copper_smelting': true,
    'human.crucible_steel': true,
    'human.portland_cement': true,
    'human.power_plant': true,
  };
  camp.settlementProgress = {
    villageEstablished: true,
    populationPeak: population,
    revealedDiscoveries: {},
  };
  return camp;
}

describe('electricity — power carries the multiplier', () => {
  it('banks Electrical Power with a finite capacity', () => {
    // The ×2-cap / stock ceiling mirror Steam: 100 Ek banked, multiplier capped.
    expect(campCapacity(electricityCamp()).electricalPower).toBe(100);
  });

  it('does nothing without a plant: quarry is manual, no Electrical Power', () => {
    const camp = electricityCamp({ stoneworkers: 1 });
    // 0.16 base quarryer × copper-smelting 1.1, multiplier 1, no power.
    expect(campSupply(camp).electricalPower).toBe(0);
    expect(campSupply(camp).stone).toBeCloseTo(0.176, 9);
  });

  it('fueled plants multiply quarrying and generate Power', () => {
    const camp = electricityCamp({ wood: 200, plants: 1, stoneworkers: 1 });
    // 1 plant: power 1, multiplier 1 + 1×0.1 = 1.1, quarry 0.176 × 1.1.
    expect(campSupply(camp).electricalPower).toBe(1);
    expect(campSupply(camp).stone).toBeCloseTo(0.1936, 9);
  });

  it('stalls when fuel runs out: Power collapses and the multiplier reverts', () => {
    const fueled = electricityCamp({ wood: 200, plants: 1, stoneworkers: 1 });
    const dry = electricityCamp({ wood: 0, plants: 1, stoneworkers: 1 });
    expect(campSupply(dry).electricalPower).toBe(0);
    // No power, multiplier back to 1 — only the manual pickaxe on stone.
    expect(campSupply(dry).stone).toBeCloseTo(0.176, 9);
    // And the fueled camp still boosts quarrying, so the difference is the power.
    expect(campSupply(fueled).stone).toBeGreaterThan(campSupply(dry).stone);
  });

  it('caps the Power multiplier at ×2 even with far more plants', () => {
    const camp = electricityCamp({
      wood: 200,
      plants: 15,
      stoneworkers: 1,
      foragers: 2,
      farmers: 2,
    });
    // 15 plants: power 15 → multiplier 1 + min(15,10)×0.1 = 2.0 (capped).
    // quarry 0.176 × 2 = 0.352.
    expect(campSupply(camp).electricalPower).toBe(15);
    expect(campSupply(camp).stone).toBeCloseTo(0.352, 9);
    // Without the cap the multiplier would be 2.5 and stone 0.44 — so this pins
    // the ceiling.
    expect(campSupply(camp).stone).toBeLessThan(0.4);
  });

  it('accumulates Electrical Power and drains Wood fuel over a step', () => {
    const camp = electricityCamp({ wood: 50, plants: 1, stoneworkers: 1 });
    const next = advanceCamp(camp, 250);
    // power rate 1 Ek/s for 0.25 s → 0.25 Ek banked.
    expect(next.resources.electricalPower).toBeCloseTo(0.25, 9);
    // Wood is burned as fuel (0.1/s) but the stock still has plenty left.
    expect(next.resources.wood).toBeGreaterThan(0);
    expect(next.resources.wood).toBeLessThan(50);
  });

  it('persists Electrical Power through a save round-trip', () => {
    const camp = electricityCamp({ wood: 50, plants: 2, stoneworkers: 1 });
    const stepped = advanceCamp(camp, 500);
    // power rate 2 Ek/s for 0.5 s → 1.0 Ek banked.
    expect(stepped.resources.electricalPower).toBeCloseTo(1.0, 9);
    const json = saveToString(
      createCampaignSave(structuredClone(initialEconomyState), {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human: stepped,
      }),
    );
    const loaded = loadSave(json);
    expect(loaded.campaign.human!.resources.electricalPower).toBeCloseTo(
      stepped.resources.electricalPower ?? 0,
      9,
    );
  });
});
