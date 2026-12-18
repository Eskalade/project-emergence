import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign, type HumanCamp } from './campaign';
import { discoveries } from '../content/settlement';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
import { canDiscover, campCapacity, discoverCamp } from './settlement';

const CERAMICS = [
  'human.glazed_ware',
  'human.faience',
  'human.glassmaking',
] as const;
// Each rung multiplies the shared `containers` factor, so Wood and Stone storage
// climb by the same per-rung multiplier.
const MULTIPLIERS = [1.25, 1.25, 1.35] as const;

function village() {
  const c = createHumanCamp();
  c.housing = 20;
  c.resources = {
    food: 100,
    wood: 100,
    stone: 120,
    knowledge: 0,
    bricks: 20,
    population: 14,
  };
  c.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 3,
    'human.storeyard': 3,
    'human.storehouse': 3,
  };
  c.discoveries = Object.fromEntries(
    discoveries
      .filter((d) => d.branch === 'Containers')
      .map((d) => [d.id, true]),
  );
  // Keep the ceramics tail off so each test enables exactly what it needs.
  for (const id of CERAMICS) c.discoveries[id] = false;
  c.workers = {
    foraging: 2,
    woodcutting: 2,
    stoneworking: 2,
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
  const c = village();
  for (const id of CERAMICS) c.discoveries[id] = true;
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

describe('the ceramics ladder — glazed ware, faience and glassmaking', () => {
  it('sits on the Containers branch and is a village technique', () => {
    for (const id of CERAMICS) {
      const node = discoveries.find((d) => d.id === id);
      expect(node?.branch).toBe('Containers');
      expect(node?.village).toBe(true);
    }
  });

  it('climbs only along its requires chain, one rung at a time', () => {
    const c = village();
    c.resources.knowledge = 1000;
    // Faience cannot begin without the glazed ware that precedes it.
    expect(canDiscover(c, 'human.glazed_ware')).toBe(true);
    const glazed = discoverCamp(c, 'human.glazed_ware').camp;
    expect(canDiscover(glazed, 'human.faience')).toBe(true);
    expect(canDiscover(glazed, 'human.glassmaking')).toBe(false);
    const faience = discoverCamp(glazed, 'human.faience').camp;
    expect(canDiscover(faience, 'human.glassmaking')).toBe(true);
    const glassed = discoverCamp(faience, 'human.glassmaking').camp;
    expect(reload(glassed)).toEqual(glassed);
  });

  it('multiplies Wood and Stone storage by each rung, stacking multiplicatively', () => {
    const base = campCapacity(village());
    const fullCap = campCapacity(full());
    const factor = MULTIPLIERS[0] * MULTIPLIERS[1] * MULTIPLIERS[2];
    expect(base.wood).toBeGreaterThan(0);
    expect(fullCap.wood).toBeCloseTo(base.wood * factor, 6);
    // The same `containers` factor governs Stone, so it stacks by the same ratio.
    expect(fullCap.stone).toBeCloseTo(base.stone * factor, 6);
  });

  it('keeps each rung’s knowledge cost climbing monotonically up the tail', () => {
    let running = 0;
    for (const id of CERAMICS) {
      const node = discoveries.find((d) => d.id === id);
      expect(node?.knowledge, id).toBeGreaterThan(running);
      running = node!.knowledge;
    }
  });
});
