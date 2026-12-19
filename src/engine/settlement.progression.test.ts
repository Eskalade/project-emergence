import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign, type HumanCamp } from './campaign';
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
  buildCamp,
  canBuildCamp,
  campBuildingCost,
  campCapacity,
  campRates,
  campSupply,
  discoverCamp,
  discoveryAvailable,
  freeWorkers,
  refreshCampProgress,
  workerSlots,
} from './settlement';
const saved = (human: HumanCamp) =>
  createCampaignSave(structuredClone(initialEconomyState), {
    ...newCampaign(true),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
const reload = (camp: HumanCamp) =>
  loadSave(saveToString(saved(camp))).campaign.human!;
function developed() {
  const camp = createHumanCamp();
  camp.buildings = {
    'human.shelter': 1,
    'human.hearth': 1,
    'human.stone_camp': 1,
    'human.farm': 1,
    'human.workshop': 1,
  };
  camp.resources.population = 8;
  camp.housing = 8;
  camp.workers = {
    foraging: 1,
    woodcutting: 1,
    stoneworking: 2,
    farming: 2,
    observing: 1,
    studying: 1,
  };
  return camp;
}
describe('practical settlement progression', () => {
  it('requires capability, earned production and explicit Knowledge payments, with no stock-to-achievement shortcut', () => {
    let camp = createHumanCamp();
    camp.resources.knowledge = 50;
    camp.resources.food = 500;
    camp.resources.stone = 80;
    expect(discoverCamp(camp, 'human.stoneworking').camp).toBe(camp);
    expect(buildCamp(camp, 'human.farm').camp).toBe(camp);
    camp = buildCamp(camp, 'human.shelter').camp;
    camp = buildCamp(camp, 'human.hearth').camp;
    expect(discoveryAvailable(camp, 'human.stoneworking')).toBe(true);
    expect(camp.discoveries).toEqual({});
    camp = discoverCamp(camp, 'human.stoneworking').camp;
    expect(camp.resources.knowledge).toBe(47);
    expect(discoverCamp(camp, 'human.stoneworking').camp).toBe(camp);
    expect(discoveryAvailable(camp, 'human.cultivation')).toBe(false);
    expect(discoveryAvailable(camp, 'human.toolmaking')).toBe(false);
    camp = advanceCamp(camp, 37500);
    expect(discoveryAvailable(camp, 'human.cultivation')).toBe(true);
    const before = camp;
    camp.resources.knowledge = 5;
    expect(discoverCamp(camp, 'human.cultivation').camp).toBe(before);
    camp.resources.knowledge = 6;
    camp = discoverCamp(camp, 'human.cultivation').camp;
    expect(camp.resources.knowledge).toBe(0);
    expect(camp.discoveries['human.cultivation']).toBe(true);
    expect(discoveryAvailable(camp, 'human.food_storage')).toBe(true);
    expect(reload(camp)).toEqual(camp);
  });
  it('opens specialist slots without staffing them and preserves saved excess assignments without excess output', () => {
    let camp = createHumanCamp();
    camp = buildCamp(camp, 'human.shelter').camp;
    expect(assignWorker(camp, 'observing', 1)).toBe(camp);
    camp = buildCamp(camp, 'human.hearth').camp;
    expect(camp.workers.observing).toBe(0);
    expect(campSupply(camp).knowledge).toBe(0);
    camp = assignWorker(camp, 'observing', 1);
    expect(workerSlots(camp, 'observing')).toBe(1);
    expect(assignWorker(camp, 'observing', 1)).toBe(camp);
    expect(campSupply(camp).knowledge).toBeCloseTo(0.08);
    camp.workers.observing = 2; // valid older assignment; no silent deletion
    expect(validateSaveData(saved(camp))).toBe(true);
    expect(campSupply(camp).knowledge).toBeCloseTo(0.08);
    expect(advanceCamp(camp, 1000).workers.observing).toBe(2);
    camp = assignWorker(camp, 'observing', -1);
    expect(freeWorkers(camp)).toBe(2);
    expect(camp.workers.observing).toBe(1);
    expect(assignWorker(camp, 'studying', 1)).toBe(camp);
  });
  it('uses actual food fulfillment for materials and Knowledge while farmers keep working through shortages', () => {
    const camp = developed();
    camp.resources.food = 0;
    const wellFed = advanceCamp(camp, 1000);
    expect(wellFed.resources.food).toBeCloseTo(0.84);
    expect(wellFed.resources.stone).toBeCloseTo(0.32);
    expect(wellFed.resources.knowledge).toBeCloseTo(0.24);
    const partial = developed();
    partial.resources.food = 0;
    partial.workers.farming = 0;
    const supply = campSupply(partial);
    expect(supply.fulfillment).toBeCloseTo(0.4651, 4);
    expect(supply.wood).toBeCloseTo(0.1163, 4);
    expect(supply.stone).toBeCloseTo(0.1488, 4);
    expect(supply.knowledge).toBeCloseTo(0.1116, 4);
    const step = advanceCamp(partial, 250),
      rates = campRates(partial);
    for (const id of ['food', 'wood', 'stone', 'knowledge'] as const)
      expect(rates[id]).toBeCloseTo(
        (step.resources[id] - partial.resources[id]) * 4,
        12,
      );
    expect(step.resources.food).toBe(0);
    expect(step.resources.population).toBe(8);
    const starved = {
      ...partial,
      workers: { ...partial.workers, foraging: 0 },
    };
    expect(campSupply(starved).knowledge).toBe(0);
    expect(advanceCamp(starved, 1000).resources.stone).toBe(0);
  });
  it('accounts for each building cost atomically and makes farming, study and storage actual capabilities', () => {
    const camp = developed();
    camp.discoveries = {
      'human.cultivation': true,
      'human.food_storage': true,
    };
    camp.resources.wood = 100;
    camp.resources.stone = 6;
    expect(campBuildingCost(camp, 'human.farm')).toEqual({
      bricks: 0,
      wood: 21,
      stone: 7,
      fibre: 0,
      concrete: 0,
    });
    expect(canBuildCamp(camp, 'human.farm')).toBe(false);
    expect(buildCamp(camp, 'human.farm').camp).toBe(camp);
    camp.resources.stone = 8;
    const moreFarm = buildCamp(camp, 'human.farm').camp;
    expect(moreFarm.resources.wood).toBe(79);
    expect(moreFarm.resources.stone).toBe(1);
    expect(workerSlots(moreFarm, 'farming')).toBe(4);
    const granary = buildCamp(camp, 'human.granary').camp;
    expect(granary.resources).toMatchObject({ wood: 84, stone: 0 });
    expect(campCapacity(granary).food).toBe(300);
    granary.resources.food = 120;
    expect(advanceCamp(granary, 1000).resources.food).toBeCloseTo(120.84);
    expect(campSupply(granary).knowledge).toBeCloseTo(0.24);
    expect(buildCamp(granary, 'human.granary').camp).toBe(granary);
  });
  it('caps new Stone/Knowledge gains, retains all old stocks and counts only simulated gross production', () => {
    const camp = developed();
    camp.resources.food = 120;
    camp.resources.stone = 79.99;
    camp.resources.knowledge = 49.99;
    const next = advanceCamp(camp, 1000);
    expect(next.resources.stone).toBe(80);
    expect(next.resources.knowledge).toBe(50);
    expect(next.produced.stone).toBeCloseTo(0.32);
    expect(next.produced.food).toBeCloseTo(1.7);
    expect(campRates(next)).toMatchObject({ food: 0, stone: 0, knowledge: 0 });
    next.resources.stone = 400;
    next.resources.knowledge = 200;
    expect(advanceCamp(next, 1000).resources).toMatchObject({
      stone: 400,
      knowledge: 200,
    });
    expect(reload(next)).toEqual(next);
  });
  it('persists discoveries, reveals, peak population and a once-only village achievement without optional buildings', () => {
    let camp = createHumanCamp();
    camp.resources.population = 8;
    camp.housing = 8;
    camp.discoveries = {
      'human.cultivation': true,
      'human.cooperation': true,
      'saved.future': true,
    };
    camp.buildings = { 'human.meeting_hall': 1 };
    camp.workers.foraging = 0;
    camp = refreshCampProgress(camp);
    expect(camp.settlementProgress?.villageEstablished).toBe(false);
    camp = assignWorker(camp, 'foraging', 2);
    expect(camp.settlementProgress?.villageEstablished).toBe(true);
    expect(camp.settlementProgress?.populationPeak).toBe(8);
    expect(
      camp.history?.filter((e) => e.message === 'Village established.'),
    ).toHaveLength(1);
    camp = assignWorker(camp, 'foraging', -2);
    camp = advanceCamp(reload(camp), 1000);
    expect(camp.settlementProgress?.villageEstablished).toBe(true);
    expect(
      camp.history?.filter((e) => e.message === 'Village established.'),
    ).toHaveLength(1);
    expect(camp.discoveries['saved.future']).toBe(true);
    expect(camp.buildings['human.workshop']).toBeUndefined();
    expect(camp.buildings['human.granary']).toBeUndefined();
    camp.settlementProgress!.revealedDiscoveries['saved.future'] = true;
    expect(reload(camp)).toEqual(camp);
  });
  it('validates additive progress non-destructively and retains old schema2 camps without it', () => {
    const camp = createHumanCamp();
    expect(reload(camp)).toEqual(camp);
    const valid = refreshCampProgress(camp).settlementProgress!;
    for (const progress of [
      null,
      { ...valid, populationPeak: 0.5 },
      { ...valid, populationPeak: -1 },
      { ...valid, villageEstablished: 1 },
      { ...valid, revealedDiscoveries: [] },
      { ...valid, revealedDiscoveries: { bad: 1 } },
    ])
      expect(
        validateSaveData({
          ...saved(camp),
          campaign: {
            ...saved(camp).campaign,
            human: { ...camp, settlementProgress: progress },
          },
        }),
      ).toBe(false);
    expect(camp).not.toHaveProperty('settlementProgress');
  });
  it('matches frame partitions and export/import with specialists, reveals, arrivals and history', () => {
    const camp = developed();
    camp.discoveries['human.stoneworking'] = true;
    camp.housing = 10;
    const whole = advanceCamp(camp, 75137);
    let split = reload(advanceCamp(camp, 137));
    for (const ms of [13, 1001, 20000, 2999, 50000, 987])
      split = advanceCamp(split, ms);
    expect(split).toEqual(whole);
    expect(
      split.settlementProgress?.revealedDiscoveries['human.toolmaking'],
    ).toBe(true);
    expect(split.resources.population).toBe(9);
    expect(reload(split)).toEqual(split);
  });
  it('bleeds a villager only after sustained starvation and clears pressure once food returns', () => {
    const starving = () => {
      const camp = createHumanCamp();
      camp.resources.food = 0;
      camp.resources.preserved = 0;
      camp.workers = { ...camp.workers, foraging: 0, farming: 0 };
      return camp;
    };
    // Below the 30s threshold, no villager is lost even under a total shortage.
    const partial = advanceCamp(starving(), 20000);
    expect(partial.resources.population).toBe(6);
    expect(partial.starvationProgress).toBeCloseTo(20);
    // A mid-starvation supply clears the pressure before any loss accrues.
    const restored = advanceCamp(
      { ...partial, resources: { ...partial.resources, food: 100 } },
      20000,
    );
    expect(restored.resources.population).toBe(6);
    expect(restored.starvationProgress).toBe(0);
    // A fresh, full 30s of total shortage costs exactly one villager, then resets.
    const collapsed = advanceCamp(starving(), 30000);
    expect(collapsed.resources.population).toBe(5);
    expect(collapsed.starvationProgress).toBe(0);
  });
  it('never declines past one villager and never grows while starving', () => {
    const starving = () => {
      const camp = createHumanCamp();
      camp.resources.food = 0;
      camp.workers = { ...camp.workers, foraging: 0, farming: 0 };
      return camp;
    };
    // A starving camp reaches neither decline-below-one nor the arrival timer.
    const camp = starving();
    camp.resources.population = 1;
    expect(advanceCamp(camp, 60000).resources.population).toBe(1);
    const growth = advanceCamp(starving(), 45000);
    expect(growth.arrivalProgressMs).toBe(0);
    expect(growth.resources.food).toBe(0);
  });
  it('reports an exact runway and starving flag only under a real shortfall', () => {
    const short = createHumanCamp();
    short.resources.food = 30;
    short.resources.preserved = 6;
    short.workers = { ...short.workers, foraging: 0, farming: 0 };
    const supply = campSupply(short);
    expect(supply.starving).toBe(false);
    expect(supply.foodNet).toBeCloseTo(-0.6);
    // (30 fresh + 6 reserve) drained at 0.6/s = 60s until starvation begins.
    expect(supply.runway).toBeCloseTo(36 / 0.6);
    const reserveLeft = {
      ...short,
      resources: { ...short.resources, food: 0, preserved: 6 },
    };
    // Reserve still bridges: not starving, runway counts down to its end.
    expect(campSupply(reserveLeft).starving).toBe(false);
    expect(campSupply(reserveLeft).runway).toBeCloseTo(6 / 0.6);
    const drained = {
      ...reserveLeft,
      resources: { ...reserveLeft.resources, preserved: 0 },
    };
    // Reserve spent too: starving now, runway zero.
    expect(campSupply(drained).starving).toBe(true);
    expect(campSupply(drained).runway).toBe(0);
  });
});
