import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign, type HumanCamp } from './campaign';
import { initialEconomyState } from './economy';
import { createCampaignSave, loadSave, saveToString } from './save';
import {
  campProductivity,
  canDiscover,
  campCapacity,
  discoveryAvailable,
  discoverCamp,
  startCoppice,
  advanceCamp,
  regrowing,
  coppicePreview,
} from './settlement';
import { discoveries } from '../content/settlement';
const saved = (human: HumanCamp) =>
  createCampaignSave(structuredClone(initialEconomyState), {
    ...newCampaign(true),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
// A village that has learned everything up to (but not including) Coppicing, so
// the Woodlands delayed choice is the only open decision. One Wood Camp, a
// woodcutter and spare hands ready to harvest a managed stand.
function village(): HumanCamp {
  const camp = createHumanCamp();
  camp.housing = 24;
  camp.resources = {
    food: 200,
    wood: 20,
    stone: 100,
    knowledge: 200,
    population: 10,
  };
  camp.workers = {
    foraging: 2,
    woodcutting: 1,
    stoneworking: 0,
    farming: 2,
    observing: 2,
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
    discoveries
      .filter((d) => d.id !== 'human.coppicing' && d.branch !== 'Experience')
      .map((d) => [d.id, true]),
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
describe('Coppicing', () => {
  it('only unlocks after Fibre, spends Knowledge alone, then turns a harvest into a regrowth', () => {
    const c = village();
    expect(discoveryAvailable(c, 'human.coppicing')).toBe(true);
    const noFibre = {
      ...c,
      discoveries: { ...c.discoveries, 'human.fibre': false },
    };
    expect(discoveryAvailable(noFibre, 'human.coppicing')).toBe(false);
    const learned = discoverCamp(c, 'human.coppicing');
    expect(learned.success).toBe(true);
    expect(learned.camp.discoveries['human.coppicing']).toBe(true);
    expect(learned.camp.resources.knowledge).toBe(c.resources.knowledge - 16);
    // A woodland practice, not an alloy: only Knowledge is spent, never Wood.
    expect(learned.camp.resources.wood).toBe(c.resources.wood);
    expect(reload(learned.camp)).toEqual(learned.camp);
  });
  it('is eligible without enough Knowledge to research it yet', () => {
    const c = village();
    c.resources.knowledge = 15;
    expect(discoveryAvailable(c, 'human.coppicing')).toBe(true);
    expect(canDiscover(c, 'human.coppicing')).toBe(false);
    c.resources.knowledge = 16;
    expect(canDiscover(c, 'human.coppicing')).toBe(true);
  });
  it('needs a Wood Camp and refuses to coppice when the store is full', () => {
    const c = village();
    const bare = { ...c, buildings: { ...c.buildings, 'human.wood_camp': 0 } };
    expect(coppicePreview(bare, 1).canStart).toBe(false);
    c.resources.wood = campCapacity(c).wood;
    expect(coppicePreview(c, 1).canStart).toBe(false);
    expect(startCoppice(c, 1)).toEqual(c);
  });
  it('credits a windfall bounded by storage, halves Woodcutting while it regrows, then recovers', () => {
    const c = discoverCamp(village(), 'human.coppicing').camp;
    const base = campProductivity(c).woodcutting;
    expect(base).toBeGreaterThan(0);
    const started = startCoppice(c, 1);
    expect(started.woodland?.harvest).toBe(1);
    expect(started.woodland?.woodGained).toBe(20);
    expect(regrowing(started)).toBe(false);
    let next = started;
    for (let i = 0; i < 240; i++) {
      next = advanceCamp(next, 1000);
      if (next.woodland && next.woodland.regrowLeft > 0) break;
    }
    expect(next.woodland).toBeDefined();
    expect(next.resources.wood).toBeGreaterThanOrEqual(c.resources.wood + 20);
    expect(regrowing(next)).toBe(true);
    const during = campProductivity(next).woodcutting;
    expect(during).toBeCloseTo(base * 0.5, 12);
    let recovered = next;
    for (let i = 0; i < 600; i++) {
      recovered = advanceCamp(recovered, 1000);
      if (!recovered.woodland) break;
    }
    expect(recovered.woodland).toBeUndefined();
    expect(campProductivity(recovered).woodcutting).toBeCloseTo(base, 12);
    expect(reload(next)).toEqual(next);
  });
});
