import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign, type HumanCamp } from './campaign';
import { discoveries } from '../content/settlement';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
import {
  buildCamp,
  campCapacity,
  campHousing,
  canDiscover,
  discoverCamp,
} from './settlement';

const SPINE = [
  'human.timber_trusses',
  'human.vault',
  'human.dome',
  'human.flying_buttress',
  'human.ribbed_vault',
] as const;

function base() {
  const c = createHumanCamp();
  c.housing = 20;
  c.resources = {
    food: 100,
    wood: 100,
    stone: 120,
    knowledge: 1000,
    bricks: 40,
    population: 14,
  };
  c.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 3,
    'human.stone_camp': 2,
    'human.brick_house': 1,
  };
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  // The spine climbs from Arches. Clear the brick-house upgrades that would
  // otherwise mask the spine's own housing gain, and keep only the spine off.
  for (const id of SPINE) c.discoveries[id] = false;
  c.discoveries['human.bonded_brickwork'] = false;
  c.discoveries['human.limecrete'] = false;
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

describe('the architecture spine — trusses, vaults, domes and buttresses', () => {
  it('sits on the Construction branch and is a village technique', () => {
    for (const id of SPINE) {
      const node = discoveries.find((d) => d.id === id);
      expect(node?.branch).toBe('Construction');
      expect(node?.village).toBe(true);
    }
  });

  it('climbs only along its requires chain, one historical step at a time', () => {
    const c = base();
    c.resources.knowledge = 1000;
    expect(canDiscover(c, 'human.timber_trusses')).toBe(true); // needs only Arches
    const trussed = discoverCamp(c, 'human.timber_trusses').camp;
    expect(trussed.discoveries['human.timber_trusses']).toBe(true);
    expect(canDiscover(trussed, 'human.vault')).toBe(true);
    // The dome cannot begin without the vault that precedes it.
    expect(canDiscover(trussed, 'human.dome')).toBe(false);
    const vaulted = discoverCamp(trussed, 'human.vault').camp;
    expect(canDiscover(vaulted, 'human.dome')).toBe(true);
    expect(canDiscover(vaulted, 'human.flying_buttress')).toBe(false);
    const domed = discoverCamp(vaulted, 'human.dome').camp;
    expect(canDiscover(domed, 'human.flying_buttress')).toBe(true);
    expect(canDiscover(domed, 'human.ribbed_vault')).toBe(false);
    const buttressed = discoverCamp(domed, 'human.flying_buttress').camp;
    expect(canDiscover(buttressed, 'human.ribbed_vault')).toBe(true);
    expect(reload(buttressed)).toEqual(buttressed);
  });

  it('gives each Brick House +1 housing per rung and +2 at the ribbed capstone', () => {
    const before = campHousing(base());
    let camp = base();
    let expected = before;
    for (const id of SPINE) {
      camp = discoverCamp(camp, id).camp;
      expected += id === 'human.ribbed_vault' ? 2 : 1;
      expect(campHousing(camp)).toBe(expected);
    }
    expect(reload(camp)).toEqual(camp);
  });

  it('raises a library’s Knowledge storage only with the deepest spans', () => {
    let camp = base();
    camp = buildCamp(camp, 'human.library').camp;
    // Climb to the dome first: flying buttresses require the dome behind them.
    for (const id of [
      'human.timber_trusses',
      'human.vault',
      'human.dome',
    ] as const)
      camp = discoverCamp(camp, id).camp;
    const cap = campCapacity(camp).knowledge;
    expect(cap).toBeGreaterThan(0);
    camp = discoverCamp(camp, 'human.flying_buttress').camp;
    expect(campCapacity(camp).knowledge).toBe(cap + 100);
    camp = discoverCamp(camp, 'human.ribbed_vault').camp;
    expect(campCapacity(camp).knowledge).toBe(cap + 100 + 150);
  });

  it('keeps every rung’s cost climbing monotonically along the spine', () => {
    let running = 0;
    for (const id of SPINE) {
      const node = discoveries.find((d) => d.id === id);
      expect(node?.knowledge, id).toBeGreaterThan(running);
      running = node!.knowledge;
    }
  });
});
