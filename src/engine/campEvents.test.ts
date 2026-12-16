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
  campCapacity,
  campRates,
  workerSlots,
  campBuildingCost,
} from './settlement';
import {
  eventChoicePreview,
  resolveCampEvent,
  validCampEvents,
  type CampEventState,
} from './campEvents';
const state = (): CampEventState => ({
  version: 1,
  rng: 1234,
  untilMs: 250,
  last: null,
  sequence: 0,
  pending: null,
  resolved: {},
});
const save = (human: HumanCamp) =>
  createCampaignSave(structuredClone(initialEconomyState), {
    ...newCampaign(true),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
const reload = (human: HumanCamp) =>
  loadSave(saveToString(save(human))).campaign.human!;
describe('settlement world events and Hearth expansion', () => {
  it('makes additional Hearths expensive, staffed and useful for Knowledge storage, without changing other prices', () => {
    let camp = createHumanCamp();
    camp.resources.wood = 100;
    camp = buildCamp(
      buildCamp(camp, 'human.shelter').camp,
      'human.hearth',
    ).camp;
    camp = assignWorker(camp, 'observing', 1);
    camp.resources.knowledge = 50;
    expect(campRates(camp).knowledge).toBe(0);
    expect(campBuildingCost(camp, 'human.hearth').wood).toBe(20);
    const before = camp.resources.wood;
    camp = buildCamp(camp, 'human.hearth').camp;
    expect(camp.resources.wood).toBe(before - 20);
    expect(camp.workers.observing).toBe(1);
    expect(workerSlots(camp, 'observing')).toBe(2);
    expect(campCapacity(camp).knowledge).toBe(75);
    expect(campRates(camp).knowledge).toBeCloseTo(0.08);
    camp = assignWorker(camp, 'observing', 1);
    expect(campRates(camp).knowledge).toBeCloseTo(0.16);
    expect(campBuildingCost(camp, 'human.hearth').wood).toBe(50);
    camp = buildCamp(camp, 'human.hearth').camp;
    expect(campCapacity(camp).knowledge).toBe(100);
    expect(campBuildingCost(camp, 'human.shelter').wood).toBe(14);
    expect(
      buildCamp(
        { ...camp, resources: { ...camp.resources, wood: 700 } },
        'human.hearth',
      ).success,
    ).toBe(false);
    expect(reload(camp)).toEqual(camp);
  });
  it('keeps partial-step partitions and save/reload identical through several seeded events', () => {
    const camp = createHumanCamp();
    const whole = advanceCamp(camp, 302137);
    let split = reload(advanceCamp(camp, 100137));
    for (const duration of [13, 1001, 60000, 40986, 100000])
      split = advanceCamp(split, duration);
    expect(split).toEqual(whole);
    expect(whole.worldEvents!.sequence).toBeGreaterThanOrEqual(3);
    expect(reload(whole)).toEqual(whole);
    expect(camp).not.toHaveProperty('worldEvents');
  });
  it('gates event pools by actual capabilities and avoids immediate repeats when alternatives exist', () => {
    let camp = createHumanCamp();
    camp.worldEvents = state();
    let last: string | null = null;
    for (let i = 0; i < 6; i++) {
      camp = advanceCamp(camp, camp.worldEvents!.untilMs);
      expect(['human.forest_larder', 'human.fallen_bough']).toContain(
        camp.worldEvents!.last,
      );
      expect(camp.worldEvents!.last).not.toBe(last);
      last = camp.worldEvents!.last;
    }
    const empty = createHumanCamp();
    empty.workers.foraging = 0;
    empty.workers.woodcutting = 0;
    empty.worldEvents = state();
    const noPool = advanceCamp(empty, 250);
    expect(noPool.worldEvents!.sequence).toBe(0);
    expect(noPool.worldEvents!.untilMs).toBe(60000);
    expect(noPool.history).toBeUndefined();
  });
  it('keeps windfalls separate from production counters and continuous rates, and preserves old over-cap holdings', () => {
    const camp = createHumanCamp();
    camp.workers.foraging = 0;
    camp.worldEvents = state();
    const next = advanceCamp(camp, 250);
    expect(next.resources.wood).toBeCloseTo(28.0625);
    expect(campRates(camp).wood).toBeCloseTo(0.25);
    expect(next.produced).toEqual(camp.produced);
    expect(next.history!.at(-1)!.message).toContain('+8 wood');
    camp.resources.wood = 700;
    expect(advanceCamp(camp, 250).resources.wood).toBe(700);
    expect(advanceCamp(camp, 250).history!.at(-1)!.message).toContain(
      'Storage full',
    );
  });
  it('retains a pending choice while automatic events continue and pays exactly once against a saved token', () => {
    let camp = createHumanCamp();
    camp.buildings['human.hearth'] = 1;
    camp.worldEvents = {
      ...state(),
      sequence: 1,
      last: 'human.passing_maker',
      pending: { id: 'human.passing_maker', sequence: 1 },
    };
    camp = reload(advanceCamp(camp, 100000));
    expect(camp.worldEvents!.sequence).toBeGreaterThan(1);
    expect(camp.worldEvents!.pending!.sequence).toBe(1);
    expect(validCampEvents(camp.worldEvents)).toBe(true);
    const preview = eventChoicePreview(camp, 'joinery', campCapacity(camp))!;
    expect(resolveCampEvent(camp, 2, 'joinery', campCapacity(camp))).toBe(camp);
    const paid = resolveCampEvent(camp, 1, 'joinery', campCapacity(camp));
    expect(paid.resources.food).toBe(camp.resources.food - 8);
    expect(paid.resources.wood).toBe(
      camp.resources.wood + preview.actual.wood!,
    );
    expect(paid.worldEvents!.pending).toBeNull();
    expect(paid.worldEvents!.resolved['human.passing_maker/joinery']).toBe(1);
    expect(resolveCampEvent(paid, 1, 'joinery', campCapacity(paid))).toBe(paid);
    expect(paid.produced).toEqual(camp.produced);
    expect(reload(paid)).toEqual(paid);
  });
  it('never spends on unaffordable or wholly overflowing choices, supports free decline, and caps actual gains', () => {
    const camp = createHumanCamp();
    camp.worldEvents = {
      ...state(),
      sequence: 1,
      pending: { id: 'human.passing_maker', sequence: 1 },
    };
    camp.resources.food = 7;
    expect(resolveCampEvent(camp, 1, 'stories', campCapacity(camp))).toBe(camp);
    camp.resources.food = 60;
    camp.resources.knowledge = 50;
    expect(resolveCampEvent(camp, 1, 'stories', campCapacity(camp))).toBe(camp);
    camp.resources.wood = 99;
    const result = resolveCampEvent(camp, 1, 'joinery', campCapacity(camp));
    expect(result.resources.wood).toBe(100);
    expect(result.resources.food).toBe(52);
    expect(result.history!.at(-1)!.message).toContain('Spent 8 food; +1 wood');
    const declined = resolveCampEvent(camp, 1, 'decline', campCapacity(camp));
    expect(declined.resources).toEqual(camp.resources);
    expect(declined.worldEvents!.pending).toBeNull();
  });
  it('validates event checkpoints non-destructively and keeps older camps without metadata valid', () => {
    const camp = createHumanCamp();
    expect(reload(camp)).toEqual(camp);
    for (const value of [
      [],
      null,
      { ...state(), rng: -1 },
      { ...state(), untilMs: 999 },
      { ...state(), sequence: 0.5 },
      { ...state(), resolved: { bad: -1 } },
      {
        ...state(),
        sequence: 1,
        pending: { id: 'human.fallen_bough', sequence: 1 },
      },
      {
        ...state(),
        sequence: 1,
        pending: { id: 'human.passing_maker', sequence: 2 },
      },
    ]) {
      expect(validCampEvents(value)).toBe(false);
      expect(
        validateSaveData({
          ...save(camp),
          campaign: {
            ...save(camp).campaign,
            human: { ...camp, worldEvents: value },
          },
        }),
      ).toBe(false);
    }
    expect(validateSaveData(save({ ...camp, worldEvents: state() }))).toBe(
      true,
    );
  });
});
