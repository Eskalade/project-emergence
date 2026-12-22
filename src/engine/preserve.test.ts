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
  startPreserve,
  preservingPreview,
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
  c.discoveries = Object.fromEntries(
    discoveries
      .filter((d) => d.branch !== 'Experience')
      .map((d) => [d.id, true]),
  );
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
describe('paid active-only food preservation and reserve reliability', () => {
  it('reads tier, output, fuel and spare-hand crew from the best building and pays fuel once', () => {
    const drying = village({ 'human.drying_rack': 3 });
    const smoking = village({ 'human.drying_rack': 2, 'human.smokehouse': 1 });
    const cellar = village({
      'human.drying_rack': 1,
      'human.smokehouse': 1,
      'human.cellar': 1,
    });
    // Salt-curing adds a constant preserved buffer in this all-discovered
    // village; unset it so this case measures reserve growth by building tier
    // and the fermentation upgrade alone.
    drying.discoveries['human.curing'] = false;
    cellar.discoveries['human.curing'] = false;

    // tier 1: sun-dried, no fuel, smallest batch
    expect(preservingPreview(drying, 1)).toMatchObject({
      output: 10,
      wood: 0,
      work: 6,
      crew: 2, // spare hands win over the three drying slots
    });
    // tier 2: smoking trades wood fuel for more output
    expect(preservingPreview(smoking, 1)).toMatchObject({
      output: 25,
      wood: 2,
    });
    // tier 3: a salt cellar is the largest, most fuelled reserve
    expect(preservingPreview(cellar, 1)).toMatchObject({
      output: 100,
      wood: 4,
    });

    // reserve capacity grows with buildings and the fermentation upgrade
    expect(campCapacity(cellar).preserved).toBeCloseTo((20 + 40 + 90) * 1.5);
    expect(campCapacity(drying).preserved).toBeCloseTo(20 * 3 * 1.5);

    const started = startPreserve(cellar, 1);
    expect(started.resources.food).toBe(300 - 100);
    expect(started.resources.wood).toBe(300 - 4);
    expect(started.preserving?.output).toBe(100);
    expect(started.preserving?.workLeft).toBe(4);
    // a second start is refused, nothing changes, and it survives a reload
    expect(startPreserve(started, 1)).toBe(started);
    expect(reload(started)).toEqual(started);
    expect(reload(cellar)).toEqual(cellar);
  });

  it('bridges a fresh-food shortfall from the reserve, spends only what it covers, and is exact across saved steps', () => {
    // No fresh workers: demand is 12 x 0.1 = 1.2/s = 0.3 per 250ms step.
    const seeded = () => {
      const c = village({ 'human.cellar': 1 });
      c.resources.food = 60;
      c.workers.foraging = 0;
      c.workers.farming = 0;
      // Isolate the per-capita demand this test documents: drop the structures
      // that now carry Food upkeep so the deficit is purely 12 x 0.1/s.
      for (const id of ['human.hearth', 'human.workshop'])
        delete c.buildings[id];
      return c;
    };
    const noReserve = seeded();
    const withReserve = seeded();
    withReserve.resources.preserved = 40;

    const steps = 100;
    const drained = advanceCamp(noReserve, steps * 250);
    const bridged = advanceCamp(withReserve, steps * 250);

    expect(drained.resources.food).toBeCloseTo(60 - 0.3 * steps); // starves from stock
    expect(bridged.resources.food).toBe(60); // reserve covered the whole shortfall
    expect(bridged.resources.preserved).toBeCloseTo(40 - 0.3 * steps); // spent 30, not more

    const whole = advanceCamp(bridged, 32137);
    let split = reload(advanceCamp(bridged, 137));
    for (const ms of [13, 1001, 20000, 2999, 7987])
      split = advanceCamp(split, ms);
    expect(split).toEqual(whole);
    expect(reload(bridged)).toEqual(bridged);
  });

  it('holds a paying batch when storage fills and credits it exactly once after capacity frees', () => {
    let c = village({ 'human.cellar': 1 });
    const cap = campCapacity(c).preserved;
    // start with exactly one batch of headroom, then lock storage shut
    c.resources.preserved = cap - 100;
    c = startPreserve(c, 1);
    c.resources.preserved = campCapacity(c).preserved;
    c = reload(advanceCamp(c, 100000));
    expect(c.preserving?.workLeft).toBe(0);
    expect(c.resources.preserved).toBe(campCapacity(c).preserved);

    // freeing capacity credits the held output once and clears the job
    c.resources.preserved = campCapacity(c).preserved - 100;
    c = advanceCamp(c, 250);
    expect(c.preserving).toBeUndefined();
    expect(c.resources.preserved).toBe(campCapacity(c).preserved);
    expect(
      c.history!.filter((e) => e.message === 'Preserved 100 Food.'),
    ).toHaveLength(1);
    expect(reload(c)).toEqual(c);
  });

  it('gates drying on the village and lets the chain follow its prerequisites', () => {
    // Unset a preservation discovery to test its availability gate in isolation.
    const naked = (unset: string[]) => {
      const c = village();
      for (const id of unset) c.discoveries[id] = false;
      return c;
    };
    const pre = naked(['human.drying']);
    pre.settlementProgress!.villageEstablished = false;
    expect(canDiscover(pre, 'human.drying')).toBe(false);
    expect(discoveryAvailable(pre, 'human.drying')).toBe(false);

    const post = naked(['human.drying']);
    post.settlementProgress!.villageEstablished = true;
    expect(canDiscover(post, 'human.drying')).toBe(true);

    // later steps require the earlier link, not just knowledge
    const noSmoking = naked(['human.smoking']);
    expect(canDiscover(noSmoking, 'human.smoking')).toBe(true); // drying present
    expect(canDiscover(noSmoking, 'human.sealed_storage')).toBe(false); // needs smoking

    const noSealed = naked(['human.sealed_storage']);
    expect(canDiscover(noSealed, 'human.sealed_storage')).toBe(true);
    expect(canDiscover(noSealed, 'human.fermentation')).toBe(false); // needs sealed
  });

  it('accepts valid batches across tiers and rejects malformed ones while leaving old camps valid', () => {
    const base = village({ 'human.cellar': 1 });
    const started = startPreserve(base, 1);
    expect(validHumanCamp(started)).toBe(true);
    const drying = startPreserve(village({ 'human.drying_rack': 1 }), 1);
    expect(drying.preserving?.woodPaid).toBe(0); // sun-dried, no fuel
    expect(validHumanCamp(drying)).toBe(true);
    expect(validHumanCamp(village())).toBe(true);

    for (const bad of [
      null,
      [],
      { ...started.preserving, version: 2 },
      { ...started.preserving, workLeft: Infinity },
      { ...started.preserving, workLeft: 7 }, // more than batches * 6
      { ...started.preserving, batches: 5 }, // output no longer batches * tier
      { ...started.preserving, output: 15 }, // not 10/25/100 per batch
      { ...started.preserving, woodPaid: 1 }, // cellar fuel is 4 per batch
    ])
      expect(validHumanCamp({ ...base, preserving: bad })).toBe(false);
    for (const preserved of [-1, NaN, Infinity, null])
      expect(
        validHumanCamp({
          ...base,
          resources: { ...base.resources, preserved },
        }),
      ).toBe(false);
  });

  it('discovers the whole preservation chain through production and records each memory once', () => {
    const fresh = () => {
      const c = village();
      for (const id of [
        'human.drying',
        'human.smoking',
        'human.sealed_storage',
        'human.fermentation',
      ] as const)
        c.discoveries[id] = false;
      return c;
    };
    let camp = fresh();
    for (const id of [
      'human.drying',
      'human.smoking',
      'human.sealed_storage',
      'human.fermentation',
    ] as const) {
      expect(camp.discoveries[id]).toBe(false);
      camp = discoverCamp(camp, id).camp;
      expect(camp.discoveries[id]).toBe(true);
      expect(reload(camp).discoveryRecord?.[id]).toBeDefined();
    }
  });
});
