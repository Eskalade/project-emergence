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
  campCapacity,
  campHousing,
  canBuildCamp,
  canDiscover,
  discoverCamp,
} from './settlement';

const CONSTRUCTION = ['human.mortar', 'human.arches'] as const;

function village() {
  const c = createHumanCamp();
  c.housing = 18;
  c.resources = {
    food: 100,
    wood: 100,
    stone: 120,
    knowledge: 0,
    bricks: 40,
    population: 14,
  };
  c.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 3,
    'human.stone_camp': 2,
  };
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  // Keep the Construction ladder off so each test enables exactly what it needs.
  for (const id of CONSTRUCTION) c.discoveries[id] = false;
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
const full = () => {
  let c = village();
  for (const id of CONSTRUCTION) c.discoveries[id] = true;
  // One Stone Stores (arches +50%) and two Rubble Houses (arches +2 each).
  c = buildCamp(c, 'human.stone_store').camp;
  c = buildCamp(c, 'human.rubble_house').camp;
  c = buildCamp(c, 'human.rubble_house').camp;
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

describe('the construction ladder — mortar and arches', () => {
  it('gates both stone buildings on mortar and substitutes Stone for Bricks', () => {
    const c = village();
    expect(canBuildCamp(c, 'human.stone_store')).toBe(false);
    expect(canBuildCamp(c, 'human.rubble_house')).toBe(false);
    expect(buildCamp(c, 'human.rubble_house').camp).toBe(c); // no-op undiscovered
    c.discoveries['human.mortar'] = true;
    expect(canBuildCamp(c, 'human.stone_store')).toBe(true);
    expect(canBuildCamp(c, 'human.rubble_house')).toBe(true);
    const built = buildCamp(c, 'human.rubble_house').camp;
    // No Bricks are spent: the cost is Wood plus local Stone only.
    expect(built.resources.bricks).toBe(40);
    expect(built.resources.wood).toBeLessThan(100);
    expect(built.resources.stone).toBeLessThan(120);
    expect(built.buildings['human.rubble_house']).toBe(1);
    expect(validHumanCamp(built)).toBe(true);
    expect(reload(built)).toEqual(built);
  });

  it('gives Stone Stores capacity and lets Arches upgrade both buildings', () => {
    const before = campCapacity(village());
    const after = campCapacity(full());
    // +100 base, +50% with Arches = +150.
    expect(after.stone).toBeCloseTo(before.stone + 150);
    // Rubble Houses gain +2 housing with Arches, two of them: +12.
    expect(campHousing(full())).toBe(campHousing(village()) + 12);
  });

  it('discovers mortar and arches only along their requires chain', () => {
    const c = village();
    c.resources.knowledge = 1000;
    c.discoveries['human.masonry'] = false; // block the chain until revealed
    expect(canDiscover(c, 'human.arches')).toBe(false); // needs Mortar
    expect(canDiscover(c, 'human.mortar')).toBe(false); // needs Masonry
    c.discoveries['human.masonry'] = true;
    expect(canDiscover(c, 'human.mortar')).toBe(true); // Masonry + shared measures
    const withMortar = discoverCamp(c, 'human.mortar').camp;
    expect(canDiscover(withMortar, 'human.arches')).toBe(true); // Mortar now known
    const withArches = discoverCamp(withMortar, 'human.arches').camp;
    expect(withArches.discoveries['human.arches']).toBe(true);
    expect(reload(withArches)).toEqual(withArches);
  });

  it('round-trips the stone buildings through save/load and stays valid', () => {
    const c = village();
    c.discoveries['human.mortar'] = true;
    c.discoveries['human.arches'] = true;
    let camp = buildCamp(c, 'human.stone_store').camp;
    camp = buildCamp(camp, 'human.rubble_house').camp;
    camp = buildCamp(camp, 'human.rubble_house').camp;
    expect(camp.buildings['human.stone_store']).toBe(1);
    expect(camp.buildings['human.rubble_house']).toBe(2);
    expect(validHumanCamp(camp)).toBe(true);
    expect(reload(camp)).toEqual(camp);
  });
});
