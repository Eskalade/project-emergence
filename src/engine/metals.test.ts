import { describe, it, expect } from 'vitest';
import {
  createHumanCamp,
  newCampaign,
  validHumanCamp,
  type HumanCamp,
} from './campaign';
import { discoveries } from '../content/settlement';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
import {
  buildCamp,
  campProductivity,
  canBuildCamp,
  canDiscover,
  discoverCamp,
  workerSlots,
} from './settlement';

const METALS = [
  'human.copper_smelting',
  'human.bronze_working',
  'human.lead_bronze',
  'human.iron_smelting',
  'human.iron_tools',
  'human.carbon_control',
  'human.crucible_steel',
] as const;

function village() {
  const c = createHumanCamp();
  c.housing = 20;
  c.resources = {
    food: 100,
    wood: 100,
    stone: 60,
    knowledge: 0,
    population: 14,
  };
  c.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 3,
    'human.stone_camp': 2,
  };
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  // Keep the Metals ladder off so each test enables exactly what it needs.
  for (const id of METALS) c.discoveries[id] = false;
  c.workers = {
    foraging: 2,
    woodcutting: 1,
    stoneworking: 4,
    farming: 2,
    observing: 2,
    studying: 3,
  };
  c.settlementProgress = {
    revealedDiscoveries: {},
    populationPeak: 10,
    villageEstablished: true,
  };
  return c;
}
const ladder = () => {
  const c = village();
  for (const id of METALS) c.discoveries[id] = true;
  return c;
};
const reload = (c: HumanCamp) =>
  loadSave(
    saveToString(
      createCampaignSave(structuredClone(initialEconomyState), {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human: c,
      }),
    ),
  ).campaign.human!;

describe('the metals ladder — smelting, tools and cross-branch interlocks', () => {
  it('gates the Metal Works on copper smelting and adds a Stoneworker slot', () => {
    const c = village();
    expect(workerSlots(c, 'stoneworking')).toBe(4); // two Stone Camps
    expect(canBuildCamp(c, 'human.metal_works')).toBe(false);
    expect(buildCamp(c, 'human.metal_works').camp).toBe(c); // no-op undiscovered
    c.discoveries['human.copper_smelting'] = true;
    expect(canBuildCamp(c, 'human.metal_works')).toBe(true);
    const built = buildCamp(c, 'human.metal_works').camp;
    expect(built.buildings['human.metal_works']).toBe(1);
    expect(workerSlots(built, 'stoneworking')).toBe(5); // +1 slot
    expect(validHumanCamp(built)).toBe(true);
    expect(reload(built)).toEqual(built);
  });

  it('compounds stoneworking across the copper-to-steel smelting ladder', () => {
    const base = campProductivity(village());
    const full = campProductivity(ladder());
    expect(base.stoneworking).toBeGreaterThan(0); // hafted tools baseline
    expect(full.stoneworking).toBeCloseTo(
      base.stoneworking * 1.1 * 1.5 * 1.25 * 1.5 * 1.2,
    );
  });

  it('spreads iron tools into woodcutting and farming as cross-branch boosts', () => {
    const base = campProductivity(village());
    const full = campProductivity(ladder());
    expect(full.woodcutting).toBeCloseTo(base.woodcutting * 1.2 * 1.25);
    expect(full.farming).toBeCloseTo(base.farming * 1.1);
  });

  it('discovers the ladder only along its requires chain', () => {
    const c = village();
    c.resources.knowledge = 1000;
    // bronze_working needs copper_smelting first, even with ample knowledge.
    expect(canDiscover(c, 'human.bronze_working')).toBe(false);
    let camp = discoverCamp(c, 'human.copper_smelting').camp;
    expect(camp.discoveries['human.copper_smelting']).toBe(true);
    for (const id of [
      'human.bronze_working',
      'human.lead_bronze',
      'human.iron_smelting',
      'human.iron_tools',
      'human.carbon_control',
      'human.crucible_steel',
    ] as const) {
      camp = discoverCamp(camp, id).camp;
      expect(camp.discoveries[id]).toBe(true);
    }
    expect(reload(camp)).toEqual(camp);
  });
});
