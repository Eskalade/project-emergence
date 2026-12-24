import { it, expect } from 'vitest';
import {
  createHumanCamp,
  validHumanCamp,
  newCampaign,
  type HumanCamp,
} from './campaign';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
import {
  advanceCamp,
  economicSample,
  queueOrder,
  setStockRule,
  startManufacturing,
  startCharcoal,
  toggleWorkshop,
} from './settlement';
import { observations, signals } from './memory';

function village() {
  const c = createHumanCamp();
  c.settlementProgress = {
    populationPeak: 8,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  c.buildings = {
    'human.meeting_hall': 1,
    'human.shelter': 3,
    'human.sawmill': 1,
    'human.timber_line': 1,
    'human.metal_works': 1,
    'human.steelworks': 1,
    'human.char_kiln': 1,
    'human.workshop': 1,
  };
  c.housing = 12;
  c.workers.studying = 1;
  Object.assign(c.resources, { wood: 60, food: 100, stone: 40, iron: 10 });
  for (const id of [
    'production_planning',
    'charcoal',
    'ore_dressing',
    'steelmaking',
    'sawmilling',
    'relay_logic',
  ])
    c.discoveries['human.' + id] = true;
  return c;
}
function reload(c: HumanCamp) {
  return loadSave(
    saveToString(
      createCampaignSave(structuredClone(initialEconomyState), {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human: c,
      }),
    ),
  ).campaign.human!;
}
it('keeps the last ten active minutes across fractional steps and reloads', () => {
  const c = village();
  expect(reload(c)).toEqual(c);
  expect(advanceCamp(createHumanCamp(), 30000).memory).toBeUndefined();
  const whole = advanceCamp(c, 623456);
  const split = advanceCamp(reload(advanceCamp(c, 137123)), 486333);
  expect(split).toEqual(whole);
  const m = whole.memory!;
  expect(m.samples).toHaveLength(60);
  expect(m.samples[0]?.at).toBe(30);
  expect(m.samples.at(-1)?.at).toBe(620);
  expect(reload(whole)).toEqual(whole);
  expect(JSON.stringify(m).length).toBeLessThan(100000);
});
it('separates sustained and recurring deficits and reports the live recovery immediately', () => {
  let c = village();
  for (const n of [0, 0, 3, 0, 0]) {
    c.workers.foraging = n;
    c = advanceCamp(c, 10000);
  }
  const samples = c.memory!.samples;
  expect(
    observations(samples, economicSample(c)).find((r) => r.signal === 'food'),
  ).toMatchObject({ hits: 4, runs: 2, current: true });
  c.workers.foraging = 3;
  expect(
    observations(samples, economicSample(c)).find((r) => r.signal === 'food'),
  ).toMatchObject({ hits: 4, runs: 2, current: false });
  expect(samples[0]?.workers.foraging).toBe(0);
});
it('tracks actual delivery time across saves including short and simultaneous orders', () => {
  let c = village();
  c.resources.mechanicalPower = 20;
  c.resources.charcoal = 2;
  c = startManufacturing(
    startManufacturing(c, 'iron', 1, false),
    'lumber',
    1,
    true,
  );
  const running = reload(advanceCamp(c, 2000));
  c = advanceCamp(running, 12000);
  expect(c.memory!.deliveries).toMatchObject([
    // Four work units at 1.15x finish on the fourteenth quarter-second tick.
    { product: 'lumber', seconds: 3.5, mechanical: 4 },
    { product: 'iron', seconds: 12 },
  ]);
  expect(c.memory!.samples[0]!.running).toEqual({ iron: 1 });
  expect(advanceCamp(c, 610000).memory?.deliveries).toEqual([]);
  const old = startManufacturing(village(), 'lumber', 1, false);
  delete old.parallel!.timber!.startedAt;
  expect(advanceCamp(reload(old), 20000).memory?.deliveries).toEqual([]);
});
it('respects lane heads, paused starts, paid inputs and guarded automation without changing orders', () => {
  const c = village();
  const target = setStockRule(c, {
    product: 'lumber',
    target: 8,
    reserve: false,
    guard: { resource: 'wood', minimum: 55 },
  });
  const queued = queueOrder(target, {
    product: 'steel',
    batches: 1,
    powered: false,
  });
  const snapshot = structuredClone(queued);
  const read = economicSample(queued);
  expect(read.queue).toEqual(['steel']);
  expect(read.targets).toEqual({ lumber: 8 });
  expect(read.waits).toEqual([
    { product: 'steel', block: 'input', input: 'charcoal' },
    { product: 'lumber', block: 'reserve' },
  ]);
  expect(queued).toEqual(snapshot);
  expect(economicSample(toggleWorkshop(queued)).waits).toEqual([]);
  expect(economicSample(startCharcoal(queued, 1)).waits).toEqual([
    { product: 'lumber', block: 'reserve' },
  ]);
});
it('remembers project deficits and credits paid intermediates before suggesting an order', () => {
  const c = village();
  c.resources.charcoal = 4;
  c.objective = { kind: 'stock', id: 'steel', target: 6 };
  const sample = economicSample(c);
  expect(sample.gaps).toEqual({ steel: 6 });
  expect(signals(sample)).toContainEqual({ product: 'steel', block: 'goal' });
  const paid = advanceCamp(startManufacturing(c, 'steel', 1, false), 10000);
  expect(paid.memory!.samples[0]?.gaps).toEqual({});
  const g = village();
  g.objective = { kind: 'build', id: 'human.tracking_array', target: 1 };
  const s = economicSample(g);
  expect(s.gaps.circuits).toBeGreaterThan(0);
  expect(s.gaps.relays).toBeGreaterThan(0);
});
it('rejects excessive, unknown, future and contradictory observations', () => {
  const c = advanceCamp(village(), 10000),
    m = c.memory!,
    s = m.samples[0]!;
  for (const patch of [
    { samples: Array(61).fill(s) },
    { samples: [s, s] },
    { version: 2 },
    { samples: [{ ...s, at: 20 }] },
    { samples: [{ ...s, stock: { unknown: 1 } }] },
    { samples: [{ ...s, workers: {} }] },
    {
      samples: [
        {
          ...s,
          waits: [{ product: 'iron', block: 'input', input: 'unknown' }],
        },
      ],
    },
    { deliveries: [{ at: 1, product: 'iron', seconds: 30 }] },
  ]) {
    expect(validHumanCamp({ ...c, memory: { ...m, ...patch } })).toBe(false);
  }
  const next = startManufacturing(c, 'lumber', 1, false);
  next.parallel!.timber!.startedAt = 20;
  expect(validHumanCamp(next)).toBe(false);
});
