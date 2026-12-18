import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign, type HumanCamp } from './campaign';
import { discoveries, type DiscoveryId } from '../content/settlement';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
import { campProductivity, canDiscover, discoverCamp } from './settlement';

// The Food ladder’s six new rung multipliers, in climb order.
const FOOD = [
  'human.light_plough',
  'human.draft_animals',
  'human.heavy_plough',
  'human.two_field_rotation',
  'human.three_field_rotation',
  'human.selective_breeding',
] as readonly DiscoveryId[];
const MULTIPLIERS = [1.2, 1.2, 1.5, 1.2, 1.25, 1.2] as const;

function village() {
  const c = createHumanCamp();
  c.housing = 20;
  c.resources = {
    food: 100,
    wood: 100,
    stone: 120,
    knowledge: 0,
    population: 14,
  };
  c.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 3,
    'human.farm': 3,
    'human.stone_camp': 2,
  };
  // Everything is known except the six new Food nodes, so the multipliers tested
  // below isolate exactly what each rung adds on top of the existing ladder.
  c.discoveries = Object.fromEntries(
    discoveries.filter((d) => !FOOD.includes(d.id)).map((d) => [d.id, true]),
  );
  c.workers = {
    foraging: 2,
    woodcutting: 1,
    stoneworking: 2, // a staffed Stoneworker lets irrigation’s conditional apply
    farming: 3,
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
  const c = village();
  for (const id of FOOD) c.discoveries[id] = true;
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

describe('the Food ladder — ploughing, draft power, rotation and breeding', () => {
  it('is a village Food technique, one historical step at a time', () => {
    for (const id of FOOD) {
      const node = discoveries.find((d) => d.id === id);
      expect(node?.branch).toBe('Food');
      expect(node?.village).toBe(true);
    }
    const c = village();
    c.resources.knowledge = 2000;
    const ploughed = discoverCamp(c, 'human.light_plough').camp;
    expect(canDiscover(ploughed, 'human.draft_animals')).toBe(true);
    expect(canDiscover(ploughed, 'human.heavy_plough')).toBe(false);
    const drafters = discoverCamp(ploughed, 'human.draft_animals').camp;
    // Draft animals + the known Metals iron share unlock the heavy plough.
    expect(canDiscover(drafters, 'human.heavy_plough')).toBe(true);
    const heavy = discoverCamp(drafters, 'human.heavy_plough').camp;
    expect(canDiscover(heavy, 'human.two_field_rotation')).toBe(true);
    expect(canDiscover(heavy, 'human.three_field_rotation')).toBe(false);
    const twoField = discoverCamp(heavy, 'human.two_field_rotation').camp;
    const threeField = discoverCamp(
      twoField,
      'human.three_field_rotation',
    ).camp;
    expect(canDiscover(threeField, 'human.selective_breeding')).toBe(true);
    expect(reload(threeField)).toEqual(threeField);
  });

  it('gates the heavy plough on the Metals iron share, not draft power alone', () => {
    const c = village();
    c.discoveries['human.iron_tools'] = false; // isolate the Metals interlock
    c.resources.knowledge = 1000;
    const ploughed = discoverCamp(c, 'human.light_plough').camp;
    const drafters = discoverCamp(ploughed, 'human.draft_animals').camp;
    // Draft animals are known but no iron share → heavy plough and its tail are
    // still locked, exactly the cross-branch interlock the design calls for.
    expect(canDiscover(drafters, 'human.heavy_plough')).toBe(false);
    expect(canDiscover(drafters, 'human.two_field_rotation')).toBe(false);
    drafters.discoveries['human.iron_tools'] = true;
    expect(canDiscover(drafters, 'human.heavy_plough')).toBe(true);
    const heavy = discoverCamp(drafters, 'human.heavy_plough').camp;
    expect(canDiscover(heavy, 'human.two_field_rotation')).toBe(true);
  });

  it('compounds every rung into farming, stacked multiplicatively', () => {
    const base = campProductivity(village());
    const farm = campProductivity(full());
    expect(base.farming).toBeGreaterThan(0);
    const factor = MULTIPLIERS.reduce((a, b) => a * b, 1);
    expect(farm.farming).toBeCloseTo(base.farming * factor);
  });

  it('keeps each rung’s knowledge cost climbing monotonically up the ladder', () => {
    let running = 0;
    for (const id of FOOD) {
      const node = discoveries.find((d) => d.id === id);
      expect(node?.knowledge, id).toBeGreaterThan(running);
      running = node!.knowledge;
    }
  });
});
