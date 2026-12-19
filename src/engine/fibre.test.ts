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
  campCapacity,
  canDiscover,
  discoverCamp,
  discoveryAvailable,
  fibrePreview,
  startFibre,
} from './settlement';
function village(extraBuildings: Record<string, number> = {}) {
  const c = createHumanCamp();
  c.housing = 24;
  c.resources = {
    food: 300,
    wood: 300,
    stone: 160,
    knowledge: 200,
    population: 12,
  };
  c.workers = {
    foraging: 2,
    woodcutting: 1,
    stoneworking: 1,
    farming: 2,
    observing: 2,
    studying: 2,
  };
  c.buildings = {
    'human.shelter': 4,
    'human.hearth': 3,
    'human.workshop': 2,
    'human.meeting_hall': 1,
    ...extraBuildings,
  };
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  c.settlementProgress = {
    villageEstablished: true,
    populationPeak: 12,
    revealedDiscoveries: {},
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
describe('paid active-only fibre weaving and reserve reliability', () => {
  it('reads output, fuel and spare-hand crew from the Fibre Shed and pays wood once', () => {
    const empty = village();
    const shed = village({ 'human.fibre_shed': 1 });

    // no shed means nothing can start
    expect(fibrePreview(empty, 1)).toMatchObject({
      wood: 0,
      output: 0,
      work: 0,
      crew: 0,
      canStart: false,
    });
    // one shed: ten fibre, four wood fuel, six work, one spare-hand tender
    expect(fibrePreview(shed, 1)).toMatchObject({
      output: 10,
      wood: 4,
      work: 6,
      crew: 1,
      canStart: true,
    });

    // capacity stacks per shed and doubles under the Treatments upgrade
    const untreated = village({ 'human.fibre_shed': 1 });
    untreated.discoveries['human.treating'] = false;
    // Tailoring and hydraulic lime add a constant fibre-capacity bonus in this
    // all-discovered village; unset both so this case measures woven capacity
    // by shed count and the Treatments doubling alone.
    untreated.discoveries['human.tailoring'] = false;
    untreated.discoveries['human.hydraulic_lime'] = false;
    shed.discoveries['human.tailoring'] = false;
    shed.discoveries['human.hydraulic_lime'] = false;
    expect(campCapacity(untreated).fibre).toBe(60);
    expect(campCapacity(shed).fibre).toBe(90);
    const three = village({ 'human.fibre_shed': 3 });
    three.discoveries['human.treating'] = false;
    three.discoveries['human.tailoring'] = false;
    three.discoveries['human.hydraulic_lime'] = false;
    expect(campCapacity(three).fibre).toBe(180);
    const threeOn = village({ 'human.fibre_shed': 3 });
    threeOn.discoveries['human.tailoring'] = false;
    threeOn.discoveries['human.hydraulic_lime'] = false;
    expect(campCapacity(threeOn).fibre).toBe(270);

    const started = startFibre(shed, 1);
    expect(started.resources.wood).toBe(300 - 4);
    expect(started.fibre?.output).toBe(10);
    expect(started.fibre?.workLeft).toBe(6);
    expect(started.fibre?.woodPaid).toBe(4);
    // a second start is refused, nothing changes, and it survives a reload
    expect(startFibre(started, 1)).toBe(started);
    expect(reload(started)).toEqual(started);
    expect(reload(shed)).toEqual(shed);
  });

  it('credits a finished batch exactly once and is exact across saved partial steps', () => {
    const started = startFibre(village({ 'human.fibre_shed': 1 }), 1);
    const whole = advanceCamp(started, 32137);
    let split = reload(advanceCamp(started, 137));
    for (const ms of [13, 1001, 20000, 2999, 7987])
      split = advanceCamp(split, ms);
    expect(split).toEqual(whole);
    expect(whole.fibre).toBeUndefined(); // job cleared once credited
    expect(whole.resources.fibre).toBe(10);
    expect(
      whole.history!.filter((e) => e.message === 'Prepared 10 Fibre.'),
    ).toHaveLength(1);
    expect(reload(started)).toEqual(started);
  });

  it('holds a paying batch when storage fills and credits it exactly once after capacity frees', () => {
    let c = village({ 'human.fibre_shed': 1 });
    const cap = campCapacity(c).fibre;
    // start with exactly one batch of headroom, then lock storage shut
    c.resources.fibre = cap - 10;
    c = startFibre(c, 1);
    c.resources.fibre = campCapacity(c).fibre;
    c = reload(advanceCamp(c, 100000));
    expect(c.fibre?.workLeft).toBe(0);
    expect(c.resources.fibre).toBe(campCapacity(c).fibre);

    // freeing capacity credits the held output once and clears the job
    c.resources.fibre = campCapacity(c).fibre - 10;
    c = advanceCamp(c, 250);
    expect(c.fibre).toBeUndefined();
    expect(c.resources.fibre).toBe(campCapacity(c).fibre);
    expect(
      c.history!.filter((e) => e.message === 'Prepared 10 Fibre.'),
    ).toHaveLength(1);
    expect(reload(c)).toEqual(c);
  });

  it('gates fibre on the village and lets the chain follow its prerequisites', () => {
    // Unset a fibre discovery to test its availability gate in isolation.
    const naked = (unset: string[]) => {
      const c = village();
      for (const id of unset) c.discoveries[id] = false;
      return c;
    };
    const pre = naked(['human.fibre']);
    pre.settlementProgress!.villageEstablished = false;
    expect(canDiscover(pre, 'human.fibre')).toBe(false);
    expect(discoveryAvailable(pre, 'human.fibre')).toBe(false);

    const post = naked(['human.fibre']);
    post.settlementProgress!.villageEstablished = true;
    expect(canDiscover(post, 'human.fibre')).toBe(true);

    // later steps require the earlier link, not just knowledge
    const mid = naked(['human.weaving', 'human.treating']);
    expect(canDiscover(mid, 'human.weaving')).toBe(true); // fibre present
    expect(canDiscover(mid, 'human.treating')).toBe(false); // needs weaving
  });

  it('accepts valid batches and rejects malformed ones while leaving old camps valid', () => {
    const base = village({ 'human.fibre_shed': 1 });
    const started = startFibre(base, 1);
    expect(validHumanCamp(started)).toBe(true);
    expect(started.fibre?.woodPaid).toBe(4); // fuel is four wood per batch
    expect(validHumanCamp(village())).toBe(true);

    for (const bad of [
      null,
      [],
      { ...started.fibre, version: 2 },
      { ...started.fibre, workLeft: Infinity },
      { ...started.fibre, workLeft: 7 }, // more than batches * 6
      { ...started.fibre, batches: 5 }, // output no longer batches * 10
      { ...started.fibre, output: 15 }, // not a multiple of ten per batch
      { ...started.fibre, woodPaid: 2 }, // fuel is four per batch
    ])
      expect(validHumanCamp({ ...base, fibre: bad })).toBe(false);
    for (const fibre of [-1, NaN, Infinity, null])
      expect(
        validHumanCamp({
          ...base,
          resources: { ...base.resources, fibre },
        }),
      ).toBe(false);
  });

  it('discovers the whole fibre chain through production and records each memory once', () => {
    const fresh = () => {
      const c = village();
      for (const id of [
        'human.fibre',
        'human.weaving',
        'human.treating',
      ] as const)
        c.discoveries[id] = false;
      return c;
    };
    let camp = fresh();
    for (const id of [
      'human.fibre',
      'human.weaving',
      'human.treating',
    ] as const) {
      expect(camp.discoveries[id]).toBe(false);
      camp = discoverCamp(camp, id).camp;
      expect(camp.discoveries[id]).toBe(true);
      expect(reload(camp).discoveryRecord?.[id]).toBeDefined();
    }
  });
});
