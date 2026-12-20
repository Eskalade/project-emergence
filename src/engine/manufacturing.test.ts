import { expect, it } from 'vitest';
import { createHumanCamp, validHumanCamp, newCampaign } from './campaign';
import { initialEconomyState } from './economy';
import { loadSave, saveToString, createCampaignSave } from './save';
import {
  advanceCamp,
  assignWorker,
  startManufacturing,
  manufacturingCrew,
  startFibre,
  buildCamp,
  campBuildingCost,
  campCapacity,
  campSupply,
  workerSlots,
  canDiscover,
  campHousing,
  freeWorkers,
} from './settlement';

function village() {
  const c = createHumanCamp();
  c.settlementProgress = {
    populationPeak: 8,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  c.resources = {
    ...c.resources,
    wood: 60,
    stone: 60,
    knowledge: 50,
    mechanicalPower: 8,
    steel: 4,
    lumber: 4,
    charcoal: 4,
  };
  c.buildings = {
    'human.machine_shop': 1,
    'human.sawmill': 1,
    'human.metal_works': 1,
    'human.fibre_shed': 1,
  };
  for (const id of ['machine_tools', 'sawmilling', 'ore_dressing'])
    c.discoveries['human.' + id] = true;
  return c;
}
it('pays exact stock and power once and saves remaining work across partial ticks', () => {
  const c = village();
  const run = startManufacturing(c, 'parts', 1, true);
  expect(run.resources).toMatchObject({
    steel: 0,
    lumber: 0,
    mechanicalPower: 0,
  });
  expect(c.resources.steel).toBe(4);
  expect(startManufacturing(run, 'iron', 1, false)).toBe(run);
  expect(run.manufacturing?.workLeft).toBe(8);
  const partial = advanceCamp(run, 3013);
  const save = createCampaignSave(initialEconomyState, {
    ...newCampaign(),
    activeChapter: 'human',
    originsComplete: true,
    human: partial,
  });
  const reloaded = loadSave(saveToString(save)).campaign.human!;
  expect(reloaded).toEqual(partial);
  const done = advanceCamp(reloaded, 4987);
  expect(done).toEqual(advanceCamp(run, 8000));
  expect(done.resources.parts).toBe(4);
  expect(done.manufacturing).toBeUndefined();
  expect(advanceCamp(done, 10000).produced.parts).toBe(4);
  expect(canDiscover(done, 'human.precision_gauges')).toBe(true);
  c.resources.parts = 100;
  expect(canDiscover(c, 'human.precision_gauges')).toBe(false);
});
it('refuses partial payments, invalid batches, missing facilities, locked recipes and full stores', () => {
  const c = village();
  expect(startManufacturing(c, 'parts', 5, false)).toBe(c);
  expect(startManufacturing(c, 'iron', 1, true)).toBe(c);
  expect(startManufacturing(c, 'steel', 1, false)).toBe(c);
  c.resources.mechanicalPower = 7.99;
  expect(startManufacturing(c, 'parts', 1, true)).toBe(c);
  expect(startManufacturing(c, 'parts', 1, false).manufacturing?.workLeft).toBe(
    24,
  );
  c.resources.parts = campCapacity(c).parts - 3;
  expect(startManufacturing(c, 'parts', 1, false)).toBe(c);
  delete c.buildings['human.sawmill'];
  expect(startManufacturing(c, 'lumber', 1, false)).toBe(c);
  c.discoveries['human.ore_dressing'] = false;
  expect(startManufacturing(c, 'iron', 1, false)).toBe(c);
});
it('conserves spare hands during reassignment, competing jobs and hunger', () => {
  let c = village();
  c.buildings['human.sawmill'] = 3;
  c.resources.lumber = 0;
  c = startManufacturing(c, 'lumber', 5, false);
  expect(c.resources.wood).toBe(0);
  expect(manufacturingCrew(c)).toBe(3);
  c = assignWorker(c, 'foraging', 3);
  expect(advanceCamp(c, 10000).manufacturing?.workLeft).toBe(36);
  c = assignWorker(c, 'foraging', -3);
  expect(advanceCamp(c, 11999).resources.lumber).toBe(0);
  expect(advanceCamp(c, 12000).resources.lumber).toBe(40);
  const one = village();
  one.workers.foraging += freeWorkers(one) - 1;
  const f = startFibre(one, 1);
  expect(f.fibre).toBeDefined();
  expect(startManufacturing(f, 'iron', 1, false)).toBe(f);
  const m = startManufacturing(one, 'iron', 1, false);
  expect(startFibre(m, 1)).toBe(m);
  m.workers.foraging = 0;
  m.resources.food = 0;
  expect(advanceCamp(m, 5000).manufacturing?.workLeft).toBe(12);
});
it('holds finished work over cap, releasing workers until room returns', () => {
  const c = startManufacturing(village(), 'parts', 1, false);
  c.resources.parts = 45;
  const held = advanceCamp(c, 24000);
  expect(held.manufacturing?.workLeft).toBe(0);
  expect(held.produced.parts).toBeUndefined();
  expect(held.resources.parts).toBe(45);
  expect(manufacturingCrew(held)).toBe(0);
  held.resources.parts = 36;
  const done = advanceCamp(held, 250);
  expect(done.resources.parts).toBe(40);
  expect(done.produced.parts).toBe(4);
});
it('pits field tools against precision instruments and preserves escalating prices', () => {
  const c = village();
  c.discoveries['human.precision_gauges'] = true;
  Object.assign(c.resources, { lumber: 8, parts: 4 });
  const t = buildCamp(c, 'human.tool_factory').camp;
  expect(t.resources).toMatchObject({ parts: 0, lumber: 2 });
  expect(campSupply(t).wood).toBeCloseTo(1.15 * campSupply(c).wood);
  expect(campBuildingCost(t, 'human.tool_factory').parts).toBe(5);
  expect(buildCamp(t, 'human.instrument_works').success).toBe(false);
  const i = buildCamp(c, 'human.instrument_works').camp;
  expect(workerSlots(i, 'studying')).toBe(1);
  expect(campSupply(assignWorker(i, 'studying', 1)).knowledge).toBeCloseTo(0.2);
  expect(i.resources).toMatchObject({ steel: 2, parts: 0 });
  expect(campHousing(buildCamp(c, 'human.row_houses').camp)).toBe(
    campHousing(c) + 8,
  );
});
it('accepts legacy and above-cap stocks and rejects malformed jobs', () => {
  expect(validHumanCamp(createHumanCamp())).toBe(true);
  const c = startManufacturing(village(), 'iron', 1, false);
  c.resources.parts = 888;
  expect(validHumanCamp(c)).toBe(true);
  for (const fields of [
    { version: 2 },
    { product: 'fuel' },
    { powered: true },
    { batches: 0 },
    { workLeft: -1 },
    { workLeft: 13 },
    { workLeft: NaN },
  ])
    expect(
      validHumanCamp({
        ...c,
        manufacturing: { ...c.manufacturing, ...fields },
      }),
    ).toBe(false);
  c.resources.lumber = -1;
  expect(validHumanCamp(c)).toBe(false);
});

it('shares setup on a full run without discounting ingredients or exceeding the grid cap', () => {
  const c = village();
  c.buildings['human.storeyard'] = 2;
  Object.assign(c.resources, { mechanicalPower: 64, steel: 100, lumber: 100 });
  const order = startManufacturing(c, 'parts', 25, true);
  expect(order.resources).toMatchObject({
    steel: 0,
    lumber: 0,
    mechanicalPower: 0,
  });
  expect(order.manufacturing?.workLeft).toBe(64);
  expect(validHumanCamp(order)).toBe(true);
  expect(advanceCamp(order, 63999).resources.parts).toBeUndefined();
  expect(advanceCamp(order, 64000).resources.parts).toBe(100);
});
