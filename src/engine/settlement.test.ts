import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign } from './campaign';
import { initialEconomyState } from './economy';
import {
  createCampaignSave,
  loadSave,
  saveToString,
  validateSaveData,
} from './save';
import {
  advanceCamp,
  assignWorker,
  arrivalStatus,
  buildCamp,
  campBuildingCost,
  campHousing,
  campRates,
  campSupply,
  freeWorkers,
} from './settlement';
const saved = (human: ReturnType<typeof createHumanCamp>) =>
  createCampaignSave(structuredClone(initialEconomyState), {
    ...newCampaign(true),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
describe('human settlement economy', () => {
  it('accounts for all people including unassigned workers and reports exact next-step rates', () => {
    const camp = createHumanCamp(),
      before = structuredClone(camp),
      next = advanceCamp(camp, 1000);
    expect(freeWorkers(camp)).toBe(3);
    expect(campSupply(camp).food).toBeCloseTo(0.8, 12);
    expect(campSupply(camp).demand).toBeCloseTo(0.6, 12);
    expect(next.resources.food).toBeCloseTo(60.2, 10);
    expect(next.resources.wood).toBeCloseTo(20.25, 10);
    expect(next.resources.population).toBe(6);
    expect(next.produced.food).toBeCloseTo(0.8, 12);
    expect(next.arrivalProgressMs).toBe(0);
    const step = advanceCamp(camp, 250),
      rates = campRates(camp);
    expect(rates.food).toBeCloseTo(
      (step.resources.food - camp.resources.food) * 4,
      12,
    );
    expect(rates.wood).toBeCloseTo(
      (step.resources.wood - camp.resources.wood) * 4,
      12,
    );
    expect(camp).toEqual(before);
  });
  it('conserves whole workers, refuses unauthorised future jobs and permits releasing preserved assignments', () => {
    let camp = createHumanCamp();
    camp = assignWorker(camp, 'woodcutting', 3);
    expect(freeWorkers(camp)).toBe(0);
    expect(assignWorker(camp, 'foraging', 1)).toBe(camp);
    expect(assignWorker(camp, 'foraging', -3)).toBe(camp);
    expect(assignWorker(camp, 'woodcutting', 0.5)).toBe(camp);
    expect(assignWorker(camp, 'observing', 1)).toBe(camp);
    expect(assignWorker(camp, 'constructor', 1)).toBe(camp);
    camp = assignWorker(camp, 'woodcutting', -1);
    camp = assignWorker(camp, 'foraging', 1);
    expect(Object.values(camp.workers).reduce((a, b) => a + b, 0)).toBe(6);
    const old = createHumanCamp();
    old.workers.observing = 1;
    expect(assignWorker(old, 'observing', -1).workers.observing).toBe(0);
  });
  it('requires real costs and prerequisites, scales shelters, and improves only assigned woodcutters', () => {
    const camp = createHumanCamp();
    expect(buildCamp(camp, 'human.wood_camp').camp).toBe(camp);
    const shelter = buildCamp(camp, 'human.shelter');
    expect(shelter.success).toBe(true);
    expect(shelter.camp.resources.wood).toBe(8);
    expect(campHousing(shelter.camp)).toBe(8);
    expect(campBuildingCost(shelter.camp, 'human.shelter')).toEqual({
      bricks: 0,
      wood: 14,
      stone: 0,
      fibre: 0,
      concrete: 0,
    });
    expect(buildCamp(shelter.camp, 'human.wood_camp').success).toBe(false);
    const funded = advanceCamp(shelter.camp, 8000);
    const built = buildCamp(funded, 'human.wood_camp');
    expect(built.success).toBe(true);
    expect(built.camp.resources.wood).toBeCloseTo(0, 10);
    expect(campRates(built.camp).wood).toBeCloseTo(0.4, 12);
    expect(buildCamp(built.camp, 'human.wood_camp').camp).toBe(built.camp);
    expect(campRates(assignWorker(built.camp, 'woodcutting', -1)).wood).toBe(0);
    expect(camp.buildings).toEqual({});
  });
  it('bounds new storage without deleting older over-cap supplies or unrelated chapter fields', () => {
    const camp = createHumanCamp();
    camp.resources.food = 119.99;
    camp.resources.wood = 99.99;
    const next = advanceCamp(camp, 250);
    expect(next.resources.food).toBe(120);
    expect(next.resources.wood).toBe(100);
    expect(campRates(next)).toEqual({
      relays: 0,
      circuits: 0,
      processors: 0,
      boosters: 0,
      payloads: 0,
      designs: 0,
      bearings: 0,
      rails: 0,
      briquettes: 0,
      motors: 0,
      bricks: 0,
      charcoal: 0,
      concrete: 0,
      lime: 0,
      mechanicalPower: 0,
      electricalPower: 0,
      computingPower: 0,
      iron: 0,
      steel: 0,
      lumber: 0,
      parts: 0,
      paper: 0,
      books: 0,
      instruments: 0,
      preserved: 0,
      fibre: 0,
      food: 0,
      wood: 0,
      stone: 0,
      knowledge: 0,
    });
    camp.resources.food = 500;
    camp.resources.wood = 700;
    camp.resources.stone = 80;
    camp.resources.knowledge = 75;
    camp.buildings['saved.outpost'] = 2;
    const old = advanceCamp(camp, 1000);
    expect(old.resources).toMatchObject({
      food: 500,
      wood: 700,
      stone: 80,
      knowledge: 75,
    });
    expect(old.buildings['saved.outpost']).toBe(2);
    old.workers.foraging = 0;
    expect(advanceCamp(old, 1000).resources.food).toBeCloseTo(499.4, 10);
    expect(validateSaveData(saved(old))).toBe(true);
    const badHistory = saved(old);
    for (const history of [
      [{ kind: ['construction'], message: 'Bad kind', time: 0 }],
      [{ kind: 'construction', message: 'Bad time', time: -1 }],
      Array.from({ length: 61 }, () => ({
        kind: 'construction',
        message: 'Too many',
        time: 0,
      })),
    ]) {
      expect(
        validateSaveData({
          ...badHistory,
          campaign: {
            ...badHistory.campaign,
            human: { ...old, history },
          },
        }),
      ).toBe(false);
    }
  });
  it('throttles wood work to actual food fulfillment without deaths and always allows free recovery', () => {
    let camp = createHumanCamp();
    camp.resources.food = 0;
    camp.workers = { ...camp.workers, foraging: 0, woodcutting: 6 };
    const starved = advanceCamp(camp, 10000);
    expect(starved.resources.food).toBe(0);
    expect(starved.resources.wood).toBe(20);
    expect(starved.resources.population).toBe(6);
    camp = assignWorker(starved, 'woodcutting', -2);
    camp = assignWorker(camp, 'foraging', 2);
    const recovered = advanceCamp(camp, 1000);
    expect(recovered.resources.food).toBeCloseTo(0.2, 10);
    expect(recovered.resources.wood).toBeCloseTo(21, 10);
    const partial = createHumanCamp();
    partial.resources.food = 0;
    partial.workers.foraging = 1;
    partial.workers.woodcutting = 4;
    expect(campSupply(partial).fulfillment).toBeCloseTo(2 / 3, 12);
    expect(advanceCamp(partial, 1000).resources.wood).toBeCloseTo(
      20 + 2 / 3,
      10,
    );
    expect(advanceCamp(partial, 1000).resources.food).toBe(0);
  });
  it('requires continuously available food and housing, preserves earned arrival progress and never auto-assigns arrivals', () => {
    const camp = createHumanCamp();
    expect(advanceCamp(camp, 90000).resources.population).toBe(6);
    const housed = buildCamp(camp, 'human.shelter').camp;
    const almost = advanceCamp(housed, 44999);
    expect(almost.resources.population).toBe(6);
    expect(almost.remainderMs).toBe(249);
    const resumed = loadSave(saveToString(saved(almost))).campaign.human!;
    const joined = advanceCamp(resumed, 1);
    expect(joined.resources.population).toBe(7);
    expect(joined.arrivalProgressMs).toBe(0);
    expect(freeWorkers(joined)).toBe(4);
    expect(joined.workers).toEqual(camp.workers);
    expect(joined.history?.at(-1)?.message).toContain('new worker');
    const changed = { ...almost, workers: { ...almost.workers, foraging: 0 } };
    expect(advanceCamp(changed, 1).arrivalProgressMs).toBe(0);
    expect(advanceCamp(changed, 1).resources.population).toBe(6);
    const low = { ...housed, resources: { ...housed.resources, food: 9 } };
    expect(arrivalStatus(low)).toBe('food');
  });
  it('matches arbitrary frame partitions and save/load in a partial step with no absent-time reward', () => {
    const camp = buildCamp(createHumanCamp(), 'human.shelter').camp;
    const total = 75137,
      whole = advanceCamp(camp, total);
    let split = advanceCamp(camp, 137);
    split = loadSave(saveToString({ ...saved(split), timestamp: 1 })).campaign
      .human!;
    for (const dt of [13, 1001, 20000, 2999, 50000, 987])
      split = advanceCamp(split, dt);
    // 137 + partitions = 75137 milliseconds.
    expect(split).toEqual(whole);
    expect(
      loadSave(saveToString({ ...saved(split), timestamp: 1 })).campaign.human,
    ).toEqual(split);
    expect(() => advanceCamp(camp, -1)).toThrow();
    expect(() => advanceCamp(camp, 0.5)).toThrow();
  });
});
