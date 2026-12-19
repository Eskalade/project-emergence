import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign } from './campaign';
import { initialEconomyState } from './economy';
import { createCampaignSave, loadSave, saveToString } from './save';
import { advanceCamp, campSupply } from './settlement';

// A village camp that has reached the pre-modern Metals capstone (crucible
// steel) and the Steam Engine discovery, with a configurable number of engines
// and woodcutters. Food is kept in surplus so food fulfillment is 1 and the
// wood/power numbers are clean.
function steamCamp(
  overrides: {
    wood?: number;
    engines?: number;
    woodcutters?: number;
    foragers?: number;
    farmers?: number;
    population?: number;
  } = {},
) {
  const wood = overrides.wood ?? 200;
  const engines = overrides.engines ?? 0;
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
    woodcutting: overrides.woodcutters ?? 0,
    stoneworking: 0,
    farming: overrides.farmers ?? 1,
    observing: 0,
    studying: 0,
  };
  camp.buildings = { 'human.steam_engine': engines };
  camp.discoveries = {
    'human.crucible_steel': true,
    'human.steam_engine': true,
  };
  camp.settlementProgress = {
    villageEstablished: true,
    populationPeak: population,
    revealedDiscoveries: {},
  };
  return camp;
}

describe('steam power — automation with skill', () => {
  it('does nothing without an engine: wood is manual, no Mechanical Power', () => {
    const camp = steamCamp({ woodcutters: 1 });
    // 0.25 base woodcutter × crucible-steel 1.25, multiplier 1, no engine wood.
    expect(campSupply(camp).mechanicalPower).toBe(0);
    expect(campSupply(camp).wood).toBeCloseTo(0.3125, 9);
  });

  it('fueled engines automate Woodcutting, boost the line and generate Power', () => {
    const camp = steamCamp({ wood: 200, engines: 1, woodcutters: 1 });
    // 1 engine: power 1, multiplier 1 + 1×0.1 = 1.1, engine wood 0.4, fuel 0.1.
    // wood = (0.3125 + 0.4) × 1.1 − 0.1.
    expect(campSupply(camp).mechanicalPower).toBe(1);
    expect(campSupply(camp).wood).toBeCloseTo(0.68375, 9);
  });

  it('stalls when fuel runs out: Power collapses and the multiplier reverts', () => {
    const fueled = steamCamp({ wood: 200, engines: 1, woodcutters: 1 });
    const dry = steamCamp({ wood: 0, engines: 1, woodcutters: 1 });
    expect(campSupply(dry).mechanicalPower).toBe(0);
    // No engine wood, multiplier back to 1, no fuel drain — only the axe.
    expect(campSupply(dry).wood).toBeCloseTo(0.3125, 9);
    // And the fueled camp still runs, so the difference is the engine.
    expect(campSupply(fueled).wood).toBeGreaterThan(campSupply(dry).wood);
  });

  it('caps the Power multiplier at ×2 even with far more engines', () => {
    const camp = steamCamp({
      wood: 200,
      engines: 15,
      woodcutters: 0,
      foragers: 2,
      farmers: 2,
    });
    // 15 engines: power 15 → multiplier 1 + min(15,10)×0.1 = 2.0 (capped).
    // engine wood 15×0.4 = 6.0; fuel 15×0.1 = 1.5. wood = 6.0 × 2 − 1.5.
    expect(campSupply(camp).mechanicalPower).toBe(15);
    expect(campSupply(camp).wood).toBeCloseTo(10.5, 9);
    // Without the cap the multiplier would be 2.5 and wood 13.5 — so this pins
    // the ceiling.
    const capped = campSupply(camp).wood;
    expect(capped).toBeLessThan(11);
  });

  it('accumulates Mechanical Power and drains fuel over a step', () => {
    const camp = steamCamp({ wood: 50, engines: 1, woodcutters: 1 });
    const next = advanceCamp(camp, 250);
    // power rate 1 Mk/s for 0.25 s → 0.25 Mk banked.
    expect(next.resources.mechanicalPower).toBeCloseTo(0.25, 9);
    // Wood is net positive (production beats the 0.1/s burn) and still fuels it.
    expect(next.resources.wood).toBeCloseTo(50.1709375, 6);
    expect(next.resources.wood).toBeGreaterThan(0);
  });

  it('persists Mechanical Power through a save round-trip', () => {
    const camp = steamCamp({ wood: 50, engines: 2, woodcutters: 1 });
    const stepped = advanceCamp(camp, 500);
    const json = saveToString(
      createCampaignSave(structuredClone(initialEconomyState), {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human: stepped,
      }),
    );
    const loaded = loadSave(json);
    expect(loaded.campaign.human!.resources.mechanicalPower).toBeCloseTo(
      stepped.resources.mechanicalPower ?? 0,
      9,
    );
  });
});
