import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign, type HumanCamp } from './campaign';
import { initialEconomyState } from './economy';
import { createCampaignSave, loadSave, saveToString } from './save';
import {
  campProductivity,
  canDiscover,
  discoveryAvailable,
  discoverCamp,
} from './settlement';
import { discoveries } from '../content/settlement';
const saved = (human: HumanCamp) =>
  createCampaignSave(structuredClone(initialEconomyState), {
    ...newCampaign(true),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
// A full village that has learned every farming prerequisite, so Crop Rotation
// is reachable; it is the only discovery left undiscovered so it can be worked.
function village(): HumanCamp {
  const camp = createHumanCamp();
  camp.housing = 24;
  camp.resources = {
    food: 200,
    wood: 200,
    stone: 100,
    knowledge: 400,
    population: 10,
  };
  camp.workers = {
    foraging: 2,
    woodcutting: 1,
    stoneworking: 1,
    farming: 2,
    observing: 1,
    studying: 1,
  };
  camp.buildings = {
    'human.shelter': 4,
    'human.wood_camp': 1,
    'human.hearth': 1,
    'human.stone_camp': 1,
    'human.farm': 2,
    'human.workshop': 1,
    'human.meeting_hall': 1,
  };
  camp.discoveries = Object.fromEntries(
    discoveries.map((d) => [d.id, d.id !== 'human.crop_rotation']),
  );
  camp.settlementProgress = {
    revealedDiscoveries: {},
    villageEstablished: true,
    populationPeak: 10,
  };
  return camp;
}
const reload = (camp: HumanCamp): HumanCamp =>
  loadSave(saveToString(saved(camp))).campaign.human!;
describe('Crop Rotation', () => {
  it('only unlocks after Irrigation Channels, then spends Knowledge alone and raises Farmers by a quarter', () => {
    const c = village();
    expect(discoveryAvailable(c, 'human.crop_rotation')).toBe(true);
    const noIrrigation = {
      ...c,
      discoveries: { ...c.discoveries, 'human.irrigation': false },
    };
    expect(discoveryAvailable(noIrrigation, 'human.crop_rotation')).toBe(false);
    const worked = discoverCamp(c, 'human.crop_rotation');
    expect(worked.success).toBe(true);
    expect(worked.camp.discoveries['human.crop_rotation']).toBe(true);
    expect(worked.camp.resources.knowledge).toBe(c.resources.knowledge - 40);
    // A farming practice, not an alloy: only Knowledge is spent, never Metal.
    expect(campProductivity(worked.camp).farming).toBeCloseTo(
      campProductivity(c).farming * 1.25,
      12,
    );
    expect(reload(worked.camp)).toEqual(worked.camp);
  });
  it('is eligible without enough Knowledge to research it yet', () => {
    const c = village();
    c.resources.knowledge = 39;
    expect(discoveryAvailable(c, 'human.crop_rotation')).toBe(true);
    expect(canDiscover(c, 'human.crop_rotation')).toBe(false);
    c.resources.knowledge = 40;
    expect(canDiscover(c, 'human.crop_rotation')).toBe(true);
  });
});
