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
  campProductivity,
  campRates,
  workerSlots,
  campBuildingCost,
} from './settlement';
import {
  advanceCampEvents,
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
  delayed: null,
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
    expect(campBuildingCost(camp, 'human.hearth').wood).toBe(13);
    const before = camp.resources.wood;
    camp = buildCamp(camp, 'human.hearth').camp;
    expect(camp.resources.wood).toBe(before - 13);
    expect(camp.workers.observing).toBe(1);
    expect(workerSlots(camp, 'observing')).toBe(2);
    expect(campCapacity(camp).knowledge).toBe(75);
    expect(campRates(camp).knowledge).toBeCloseTo(0.08);
    camp = assignWorker(camp, 'observing', 1);
    expect(campRates(camp).knowledge).toBeCloseTo(0.16);
    expect(campBuildingCost(camp, 'human.hearth').wood).toBe(21);
    camp = buildCamp(camp, 'human.hearth').camp;
    expect(campCapacity(camp).knowledge).toBe(100);
    expect(campBuildingCost(camp, 'human.shelter').wood).toBe(14);
    expect(
      buildCamp(
        { ...camp, resources: { ...camp.resources, wood: 700 } },
        'human.hearth',
      ).success,
    ).toBe(true);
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

const foragerLean = (
  override: {
    resources?: Partial<HumanCamp['resources']>;
    simulationSeconds?: number;
  } = {},
): HumanCamp => {
  const camp = createHumanCamp();
  camp.workers = {
    foraging: 0,
    woodcutting: 0,
    stoneworking: 0,
    farming: 0,
    observing: 0,
    studying: 0,
  };
  camp.resources.population = 0;
  const merged: HumanCamp = { ...camp };
  if (override.resources)
    merged.resources = {
      ...camp.resources,
      ...override.resources,
    } as HumanCamp['resources'];
  if (override.simulationSeconds !== undefined)
    merged.simulationSeconds = override.simulationSeconds;
  merged.worldEvents = {
    ...state(),
    sequence: 1,
    last: 'human.forest_larder',
    pending: { id: 'human.leaning_season', sequence: 1 },
  };
  return merged;
};

describe('leaning-season delayed ecological consequences', () => {
  it('pays the immediate gain, schedules a millisecond-delayed drain, and clears the pending choice', () => {
    const camp = foragerLean({
      resources: { food: 100 },
      simulationSeconds: 100,
    });
    const paid = resolveCampEvent(camp, 1, 'harvest', campCapacity(camp));
    expect(paid).not.toBe(camp);
    expect(paid.resources.food).toBe(120); // 100 + 24, capped at the default food cap
    expect(paid.worldEvents!.pending).toBeNull();
    expect(paid.worldEvents!.delayed).toEqual({
      at: 100 * 1000 + 90000,
      event: 'human.leaning_season',
      gain: { food: -12 },
    });
    expect(paid.worldEvents!.resolved['human.leaning_season/harvest']).toBe(1);
    expect(paid.history!.at(-1)!.message).toContain('Harvest richly now');
    expect(paid.history!.at(-1)!.message).toContain('+20 food');
    expect(paid.history!.at(-1)!.message).toContain('delayed -12 food');
  });

  it('schedules a positive delayed bonus for the rotate choice, spending food up front', () => {
    const camp = foragerLean({
      resources: { food: 6, wood: 0, stone: 0 },
      simulationSeconds: 40,
    });
    const paid = resolveCampEvent(camp, 1, 'rotate', campCapacity(camp));
    expect(paid.resources.food).toBe(0);
    expect(paid.resources.wood).toBe(10);
    expect(paid.resources.stone).toBe(6);
    expect(paid.worldEvents!.pending).toBeNull();
    expect(paid.worldEvents!.delayed).toEqual({
      at: 40 * 1000 + 90000,
      event: 'human.leaning_season',
      gain: { food: 18 },
    });
    expect(paid.history!.at(-1)!.message).toContain('Rotate the grounds');
    expect(paid.history!.at(-1)!.message).toContain('delayed +18 food');
  });

  it('fires the scheduled drain on its own clock, not when the next opportunity arrives', () => {
    // The drain is due at simSeconds*1000 + 90000 = 190000ms.
    const camp = foragerLean({
      resources: { food: 100 },
      simulationSeconds: 100,
    });
    const paid = resolveCampEvent(camp, 1, 'harvest', campCapacity(camp));
    // Under the due moment the drain holds; no opportunity appears either.
    const waiting = advanceCampEvents(
      { ...paid, simulationSeconds: 189 },
      campCapacity({ ...paid, simulationSeconds: 189 }),
    );
    expect(waiting.worldEvents!.delayed).not.toBeNull();
    // Crossing the due moment fires it on its own schedule, independent of the
    // next opportunity (which stays gated by foragers).
    const fired = advanceCampEvents(
      { ...paid, simulationSeconds: 190 },
      campCapacity({ ...paid, simulationSeconds: 190 }),
    );
    expect(fired.worldEvents!.delayed).toBeNull();
    expect(fired.resources.food).toBe(120 - 12);
  });

  it('keeps a scheduled drain through save and reload', () => {
    const camp = foragerLean({
      resources: { food: 100 },
      simulationSeconds: 100,
    });
    const paid = resolveCampEvent(camp, 1, 'harvest', campCapacity(camp));
    const held = reload(paid);
    expect(held.resources.food).toBe(120);
    expect(held.worldEvents!.delayed).toEqual({
      at: 190000,
      event: 'human.leaning_season',
      gain: { food: -12 },
    });
    expect(validCampEvents(held.worldEvents!)).toBe(true);
    const fired = advanceCampEvents(
      { ...held, simulationSeconds: 190 },
      campCapacity(held),
    );
    expect(fired.worldEvents!.delayed).toBeNull();
    expect(fired.resources.food).toBe(108);
  });

  it('floors a scheduled drain at zero and leaves unrelated supplies, and caps a scheduled gain, untouched', () => {
    const drain = createHumanCamp();
    drain.workers = {
      ...drain.workers,
      foraging: 0,
      woodcutting: 0,
      stoneworking: 0,
    };
    drain.resources.population = 0;
    drain.resources.food = 5;
    drain.resources.wood = 40;
    drain.worldEvents = {
      ...state(),
      sequence: 3,
      pending: null,
      delayed: { at: 0, event: 'human.leaning_season', gain: { food: -100 } },
    };
    drain.simulationSeconds = 1;
    const drained = advanceCamp(drain, 250);
    expect(drained.resources.food).toBe(0);
    expect(drained.resources.wood).toBe(40);
    expect(drained.worldEvents!.delayed).toBeNull();

    const capped = createHumanCamp();
    capped.workers = {
      ...capped.workers,
      foraging: 0,
      woodcutting: 0,
      stoneworking: 0,
    };
    capped.resources.population = 0;
    capped.resources.food = 118;
    capped.worldEvents = {
      ...state(),
      sequence: 3,
      pending: null,
      delayed: { at: 0, event: 'human.leaning_season', gain: { food: 50 } },
    };
    capped.simulationSeconds = 1;
    const cappedOut = advanceCamp(capped, 250);
    expect(cappedOut.resources.food).toBe(120);
    expect(cappedOut.worldEvents!.delayed).toBeNull();
  });

  it('previews the immediate trade and delayed line for each choice and drops declined ones', () => {
    const camp = foragerLean({ resources: { food: 6 } });
    const harvest = eventChoicePreview(camp, 'harvest', campCapacity(camp))!;
    expect(harvest.affordable).toBe(true);
    expect(harvest.delayed).toEqual({ food: -12 });
    const rotate = eventChoicePreview(camp, 'rotate', campCapacity(camp))!;
    expect(rotate.affordable).toBe(true);
    expect(rotate.actual.wood).toBe(10);
    expect(rotate.actual.stone).toBe(6);
    expect(rotate.delayed).toEqual({ food: 18 });
    // Declining is handled by the UI directly, not as a listed choice.
    expect(eventChoicePreview(camp, 'decline', campCapacity(camp))).toBeNull();
    // A cost that cannot be met still previews the delayed line but is flagged unaffordable.
    const broke = foragerLean({ resources: { food: 2 } });
    const unaffordable = eventChoicePreview(
      broke,
      'rotate',
      campCapacity(broke),
    )!;
    expect(unaffordable.affordable).toBe(false);
    expect(unaffordable.delayed).toEqual({ food: 18 });
  });

  it('accepts a well-formed delayed checkpoint and rejects malformed ones', () => {
    const good = {
      ...state(),
      sequence: 2,
      delayed: {
        at: 190000,
        event: 'human.leaning_season',
        gain: { food: -12 },
      },
    };
    expect(validCampEvents(good)).toBe(true);
    // An old checkpoint that never carried the field still validates.
    expect(validCampEvents(state())).toBe(true);
    for (const bad of [
      { ...good, delayed: { ...good.delayed, at: 'soon' } },
      { ...good, delayed: { ...good.delayed, at: -1 } },
      { ...good, delayed: { ...good.delayed, event: 'human.missing' } },
      { ...good, delayed: { ...good.delayed, gain: { food: 'x' } } },
      { ...good, delayed: { ...good.delayed, gain: [] } },
    ]) {
      expect(validCampEvents(bad)).toBe(false);
      expect(
        validateSaveData({
          ...save(createHumanCamp()),
          campaign: {
            ...save(createHumanCamp()).campaign,
            human: { ...createHumanCamp(), worldEvents: bad },
          },
        }),
      ).toBe(false);
    }
  });

  it('only offers the leaning season where a village and a forager both exist', () => {
    const offer = (village: boolean, foragers: number) => {
      const camp = createHumanCamp();
      camp.workers = { ...camp.workers, foraging: foragers };
      if (village)
        camp.settlementProgress = {
          villageEstablished: true,
          populationPeak: 0,
          revealedDiscoveries: {},
        };
      // forest_larder is the only other foraging windfall; mark it just seen so
      // the leaning season is the sole foraging candidate in the pool.
      camp.worldEvents = {
        ...state(),
        last: 'human.forest_larder',
      };
      return advanceCampEvents(camp, campCapacity(camp));
    };
    const allowed = offer(true, 1);
    expect(allowed.worldEvents!.pending).toEqual({
      id: 'human.leaning_season',
      sequence: 1,
    });
    expect(offer(false, 1).worldEvents!.pending).toBeNull();
    expect(offer(true, 0).worldEvents!.pending).toBeNull();
  });
});

// A project the village commits to once: it spends real materials up front and
// unlocks a permanent farming capability on its own clock, only while food is a
// genuine squeeze.
describe('irrigation project (gated delayed capability)', () => {
  const irrigationCamp = (
    overrides: { population?: number; farming?: number; food?: number } = {},
  ): HumanCamp => {
    const camp = createHumanCamp();
    camp.resources.population = overrides.population ?? 8;
    camp.resources.food = overrides.food ?? 60;
    camp.resources.wood = overrides.food ?? 60;
    camp.resources.stone = overrides.food ?? 60;
    camp.workers = {
      foraging: 0,
      woodcutting: 0,
      stoneworking: 0,
      farming: overrides.farming ?? 1,
      observing: 0,
      studying: 0,
    };
    camp.buildings = { 'human.farm': 1 };
    camp.settlementProgress = {
      villageEstablished: true,
      populationPeak: overrides.population ?? 8,
      revealedDiscoveries: {},
    };
    camp.worldEvents = {
      ...state(),
      sequence: 1,
      last: 'human.forest_larder',
      pending: null,
    };
    return camp;
  };

  // Offer the project exactly as the engine would, so resolve/preview operate on
  // a camp that already carries the pending choice.
  const offer = (
    overrides: { population?: number; farming?: number; food?: number } = {},
  ) => {
    const camp = irrigationCamp(overrides);
    return advanceCampEvents(camp, campCapacity(camp));
  };

  it('offers the project only while food cannot meet demand', () => {
    // Dry: one farmer (0.65/s) cannot cover eight people (0.8/s).
    const dry = advanceCampEvents(
      irrigationCamp(),
      campCapacity(irrigationCamp()),
    );
    expect(dry.worldEvents!.pending).toEqual({
      id: 'human.irrigation_project',
      sequence: 2,
    });
    // Not dry: four farmers cover eight people, so no project is offered.
    const ample = advanceCampEvents(
      irrigationCamp({ farming: 4 }),
      campCapacity(irrigationCamp({ farming: 4 })),
    );
    expect(ample.worldEvents!.pending).toBeNull();
  });

  it('spends wood and stone, schedules the grant, and clears the pending choice', () => {
    const camp = offer({ food: 200 });
    const paid = resolveCampEvent(
      camp,
      camp.worldEvents!.pending!.sequence,
      'open',
      campCapacity(camp),
    );
    expect(paid.resources).toEqual({
      food: 200,
      wood: 160,
      stone: 168,
      knowledge: 0,
      population: 8,
    });
    expect(paid.worldEvents!.pending).toBeNull();
    expect(paid.worldEvents!.delayed).toEqual({
      at: 80000,
      event: 'human.irrigation_project',
      gain: {},
      grant: 'irrigation',
    });
    expect(paid.worldEvents!.resolved['human.irrigation_project/open']).toBe(1);
    const line = paid.history!.at(-1)!.message;
    expect(line).toContain('Open the channels');
    expect(line).toContain('Spent 40 wood, 32 stone');
    expect(line).toContain('unlocks Irrigation');
  });

  it('grants the capability on its own clock and records it as progress', () => {
    const camp = offer({ food: 200 });
    const before = resolveCampEvent(
      camp,
      camp.worldEvents!.pending!.sequence,
      'open',
      campCapacity(camp),
    );
    const at = (seconds: number) =>
      advanceCampEvents(
        { ...before, simulationSeconds: seconds },
        campCapacity({ ...before, simulationSeconds: seconds }),
      );
    // Before the due moment the grant is held.
    expect(at(79).settlementProgress!.irrigation).toBeUndefined();
    // Crossing the due moment unlocks it, independent of any next opportunity.
    const fired = at(80);
    expect(fired.worldEvents!.delayed).toBeNull();
    expect(fired.settlementProgress!.irrigation).toBe(true);
    expect(fired.history!.at(-1)!.message).toContain('Irrigation unlocked');
  });

  it('boosts farming yield by thirty percent once unlocked', () => {
    const base = campProductivity(irrigationCamp());
    const irrigated = irrigationCamp();
    irrigated.settlementProgress!.irrigation = true;
    const boosted = campProductivity(irrigated);
    expect(boosted.farming).toBeCloseTo(base.farming * 1.3);
  });

  it('never reappears after the village has resolved it', () => {
    const camp = offer({ food: 200 });
    const declined = resolveCampEvent(
      camp,
      camp.worldEvents!.pending!.sequence,
      'decline',
      campCapacity(camp),
    );
    // A later draw must not re-offer a project the village already decided on.
    const again = advanceCampEvents(declined, campCapacity(declined));
    expect(again.worldEvents!.pending?.id).not.toBe('human.irrigation_project');
  });

  it('previews the grant line and flags an unaffordable project', () => {
    const rich = offer({ food: 200 });
    const ok = eventChoicePreview(rich, 'open', campCapacity(rich))!;
    expect(ok.affordable).toBe(true);
    expect(ok.grant).toEqual('irrigation');
    const broke = offer({ food: 200 });
    broke.resources.wood = 10;
    const unaffordable = eventChoicePreview(
      broke,
      'open',
      campCapacity(broke),
    )!;
    expect(unaffordable.affordable).toBe(false);
    expect(unaffordable.grant).toEqual('irrigation');
  });

  it('accepts a well-formed delayed grant checkpoint and rejects malformed ones', () => {
    const good = {
      ...state(),
      sequence: 2,
      delayed: {
        at: 80000,
        event: 'human.irrigation_project',
        gain: {},
        grant: 'irrigation',
      },
    };
    expect(validCampEvents(good)).toBe(true);
    expect(
      validateSaveData({
        ...save(createHumanCamp()),
        campaign: {
          ...save(createHumanCamp()).campaign,
          human: { ...createHumanCamp(), worldEvents: good },
        },
      }),
    ).toBe(true);
    for (const bad of [
      { ...good, delayed: { ...good.delayed, grant: 'missing' } },
      { ...good, delayed: { ...good.delayed, grant: 3 } },
      { ...good, delayed: { ...good.delayed, gain: { food: 'x' } } },
    ]) {
      expect(validCampEvents(bad)).toBe(false);
      expect(
        validateSaveData({
          ...save(createHumanCamp()),
          campaign: {
            ...save(createHumanCamp()).campaign,
            human: { ...createHumanCamp(), worldEvents: bad },
          },
        }),
      ).toBe(false);
    }
  });
});
