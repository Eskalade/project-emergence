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
  advanceCamp,
  assignWorker,
  buildCamp,
  campCapacity,
  campProductivity,
  campRates,
  campSupply,
  discoverCamp,
  discoveryAvailable,
  smeltingCrew,
  smeltingPreview,
  startSmelting,
  studyWorkers,
} from './settlement';
function village() {
  const c = createHumanCamp();
  c.housing = 20;
  c.resources = {
    food: 100,
    wood: 100,
    stone: 60,
    knowledge: 0,
    population: 10,
  };
  c.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 3,
    'human.smelting_furnace': 1,
  };
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  c.workers = {
    foraging: 2,
    woodcutting: 1,
    stoneworking: 0,
    farming: 0,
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
describe('paid active-only smelting and copper working', () => {
  it('pays Wood and Stone once and rejects missing labour/capability/fuel/stone/space or duplicate starts without changing anything', () => {
    const c = village(),
      started = startSmelting(c, 1);
    expect(started.resources.wood).toBe(94);
    expect(started.resources.stone).toBe(57);
    expect(started.resources.metal).toBeUndefined();
    expect(started.smelting?.output).toBe(5);
    expect(startSmelting(started, 1)).toBe(started);
    expect(started.workers).toEqual(c.workers);
    for (const batches of [0, 2, -1, NaN, Infinity])
      expect(startSmelting(c, batches)).toBe(c);
    for (const broken of [
      { ...c, resources: { ...c.resources, wood: 5 } },
      { ...c, resources: { ...c.resources, stone: 2 } },
      { ...c, resources: { ...c.resources, metal: campCapacity(c).metal } },
      { ...c, workers: { ...c.workers, studying: 0 } },
      { ...c, buildings: { ...c.buildings, 'human.smelting_furnace': 0 } },
      { ...c, discoveries: { ...c.discoveries, 'human.smelting': false } },
    ])
      expect(startSmelting(broken, 1)).toBe(broken);
    expect(reload(c)).toEqual(c);
    expect(reload(started)).toEqual(started);
  });
  it('trades assigned Study output for smelting while spare scholars sustain apprenticeship, then restores research', () => {
    const c = village(),
      before = campSupply(c).knowledge;
    let active = startSmelting(c, 1);
    expect(smeltingCrew(active)).toBe(1);
    expect(studyWorkers(active)).toBe(2);
    expect(before - campSupply(active).knowledge).toBeCloseTo(0.3);
    const beforeMetal = active.resources.metal;
    expect(campRates(active).metal).toBe(0);
    expect(active.resources.metal).toBe(beforeMetal);
    active = advanceCamp(active, 20000);
    expect(active.smelting?.workLeft).toBeGreaterThan(0);
    expect(active.resources.metal).toBeUndefined();
    active = advanceCamp(active, 10000);
    expect(active.smelting).toBeUndefined();
    expect(active.resources.metal).toBe(5);
    expect(campSupply(active).knowledge).toBeCloseTo(before);
    const noSpare = startSmelting(
      { ...c, workers: { ...c.workers, studying: 1 } },
      1,
    );
    expect(campSupply(noSpare).knowledge).toBeCloseTo(2 * 0.08 * 1.5); // no active scholar for apprenticeship
  });
  it('pauses safely without assigned workers or food and advances identically across saved partial steps', () => {
    let c = startSmelting(village(), 5);
    c = assignWorker(c, 'studying', -3);
    expect(advanceCamp(c, 10000).smelting).toEqual(c.smelting);
    c = assignWorker(c, 'studying', 3);
    c.resources.food = 0;
    c.workers.foraging = 0;
    expect(advanceCamp(c, 10000).smelting).toEqual(c.smelting);
    c.workers.foraging = 2;
    const whole = advanceCamp(c, 32137);
    let split = reload(advanceCamp(c, 137));
    for (const ms of [13, 1001, 20000, 2999, 7987])
      split = advanceCamp(split, ms);
    expect(split).toEqual(whole);
    expect(whole.smelting!.workLeft).toBeLessThan(c.smelting!.workLeft);
    expect(reload(whole)).toEqual(whole);
  });
  it('captures the paid Wood and Stone so the recorded recipe stays fixed while a repeated start is a no-op', () => {
    const c = startSmelting(village(), 1);
    expect(c.smelting?.woodPaid).toBe(6);
    expect(c.smelting?.stonePaid).toBe(3);
    expect(c.smelting?.output).toBe(5);
    expect(c.smelting?.workLeft).toBe(30);
    expect(startSmelting(c, 1)).toBe(c);
    expect(startSmelting(c, 5)).toBe(c);
    const after = advanceCamp(c, 30000);
    expect(after.smelting).toBeUndefined();
    expect(after.resources.metal).toBe(5);
  });
  it('holds finished smelted Metal when storage vanishes and credits it exactly once after storage frees', () => {
    let c = village();
    c.resources.metal = campCapacity(c).metal - 5;
    c = startSmelting(c, 1);
    c.resources.metal = campCapacity(c).metal;
    c = reload(advanceCamp(c, 30000));
    expect(c.smelting?.workLeft).toBe(0);
    expect(smeltingCrew(c)).toBe(0);
    expect(studyWorkers(c)).toBe(3);
    expect(startSmelting(c, 1)).toBe(c);
    const before = c.resources.metal!;
    c.resources.metal = before - 10; // storage frees
    c = reload(advanceCamp(c, 250));
    expect(c.smelting).toBeUndefined();
    expect(c.resources.metal).toBe(before - 5);
    const again = advanceCamp(reload(c), 1000);
    expect(again.resources.metal).toBe(c.resources.metal);
    expect(
      again.history!.filter((e) => e.message === 'Smelted 5 Metal.'),
    ).toHaveLength(1);
  });
  it('grows Metal capacity with material storage and refuses a batch whose output exceeds capacity', () => {
    let c = village();
    const base = campCapacity(c).metal;
    expect(base).toBe(40 * (2 * 1.25 * 2));
    const fresh = createHumanCamp();
    expect(campCapacity(fresh).metal).toBe(40);
    c.resources.metal = 50;
    c = buildCamp(c, 'human.storeyard').camp;
    expect(campCapacity(c).metal).toBeCloseTo(base * 1.6);
    expect(c.resources.metal).toBe(50);
    c.resources.metal = campCapacity(c).metal - 4;
    expect(smeltingPreview(c, 1).canStart).toBe(false);
  });
  it('spends Metal on Copper Working only after Smelting, then boosts Woodcutting and Stoneworking by 50%', () => {
    const c = village();
    c.discoveries['human.smelting'] = false;
    c.discoveries['human.copper_working'] = false;
    c.resources.knowledge = 60;
    c.resources.metal = 100;
    expect(discoverCamp(c, 'human.copper_working').success).toBe(false);
    const smelt = discoverCamp(c, 'human.smelting');
    expect(smelt.success).toBe(true);
    expect(discoveryAvailable(smelt.camp, 'human.copper_working')).toBe(true);
    const worked = discoverCamp(smelt.camp, 'human.copper_working');
    expect(worked.camp.resources.metal).toBe(90);
    expect(worked.camp.discoveries['human.copper_working']).toBe(true);
    expect(campProductivity(worked.camp).woodcutting).toBeCloseTo(
      campProductivity(smelt.camp).woodcutting * 1.5,
    );
    expect(campProductivity(worked.camp).stoneworking).toBeCloseTo(
      campProductivity(smelt.camp).stoneworking * 1.5,
    );
  });
  it('spends more Metal on Bronze Working only after Copper Working, then boosts Wood, Stone and Farm work', () => {
    const c = village();
    c.discoveries['human.bronze_working'] = false;
    c.resources.knowledge = 40;
    c.resources.metal = 40;
    // Bronze follows the copper tools step and needs the alloying metal + kiln.
    expect(discoveryAvailable(c, 'human.bronze_working')).toBe(true);
    const noCopper = {
      ...c,
      discoveries: { ...c.discoveries, 'human.copper_working': false },
    };
    expect(discoveryAvailable(noCopper, 'human.bronze_working')).toBe(false);
    const worked = discoverCamp(c, 'human.bronze_working');
    expect(worked.success).toBe(true);
    expect(worked.camp.discoveries['human.bronze_working']).toBe(true);
    expect(worked.camp.resources.metal).toBe(20);
    expect(worked.camp.resources.knowledge).toBe(20);
    const copper = campProductivity(c);
    expect(campProductivity(worked.camp).woodcutting).toBeCloseTo(
      copper.woodcutting * 1.75,
    );
    expect(campProductivity(worked.camp).stoneworking).toBeCloseTo(
      copper.stoneworking * 1.75,
    );
    expect(campProductivity(worked.camp).farming).toBeCloseTo(
      copper.farming * 1.25,
    );
    // The discovery and its boosts survive a save/reload unchanged.
    expect(reload(worked.camp)).toEqual(worked.camp);
    // Too little alloying metal to begin the alloy.
    const broke = village();
    broke.discoveries = {
      ...broke.discoveries,
      'human.bronze_working': false,
    };
    broke.resources = { ...broke.resources, metal: 19, knowledge: 40 };
    expect(discoverCamp(broke, 'human.bronze_working').success).toBe(false);
  });
  it('rejects malformed optional resources and smelting jobs while accepting unchanged old camps', () => {
    const c = village();
    expect(reload(c)).toEqual(c);
    for (const metal of [-1, NaN, Infinity, null])
      expect(
        validHumanCamp({ ...c, resources: { ...c.resources, metal } }),
      ).toBe(false);
    const active = startSmelting(c, 1);
    for (const bad of [
      null,
      [],
      { ...active.smelting, version: 2 },
      { ...active.smelting, workLeft: Infinity },
      { ...active.smelting, workLeft: 31 },
      { ...active.smelting, batches: 2 },
      { ...active.smelting, output: 10 },
      { ...active.smelting, woodPaid: 0 },
      { ...active.smelting, stonePaid: 0 },
    ])
      expect(validHumanCamp({ ...c, smelting: bad })).toBe(false);
  });
});
