import { it, expect } from 'vitest';
import {
  createHumanCamp,
  newCampaign,
  validHumanCamp,
  type HumanCamp,
} from './campaign';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
function reload(human: HumanCamp) {
  return loadSave(
    saveToString(
      createCampaignSave(structuredClone(initialEconomyState), {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human,
      }),
    ),
  ).campaign.human!;
}
import {
  advanceCamp,
  campSupply,
  campCapacity,
  setStockRule,
  stockPlan,
  tradePreview,
  freeWorkers,
} from './settlement';
function city() {
  const c = createHumanCamp();
  Object.assign(c.resources, {
    iron: 20,
    parts: 10,
    designs: 10,
    electricalPower: 24,
    steel: 8,
    lumber: 8,
  });
  c.workers.foraging = 5;
  c.buildings = {
    'human.instrument_works': 1,
    'human.control_room': 1,
    'human.machine_shop': 1,
    'human.design_studio': 1,
  };
  for (const id of [
    'production_planning',
    'telegraphy',
    'relay_logic',
    'programmable_control',
    'machine_tools',
    'computer_aided_design',
  ])
    c.discoveries['human.' + id] = true;
  return c;
}
const auto = {
  product: 'relays',
  target: 30,
  reserve: false,
  robotic: true,
} as const;
it('falls back from five to one, protects the battery and resumes paid work without spare workers', () => {
  const c = city();
  expect(freeWorkers(c)).toBe(0);
  const guarded = {
    ...auto,
    guard: { resource: 'electricalPower', minimum: 20 },
  } as const;
  expect(stockPlan(c, auto).batches).toBe(5);
  expect(stockPlan(c, guarded).batches).toBe(1);
  const paid = advanceCamp(setStockRule(c, guarded), 250);
  expect(paid.resources).toMatchObject({
    designs: 9,
    electricalPower: 20,
    iron: 18,
  });
  expect(paid.manufacturing?.robotic).toBe(true);
  const end = advanceCamp(reload(paid), 60000);
  expect(end.resources.relays).toBe(6);
  expect(stockPlan(end, guarded).reason).toBe('Keep 20 Electrical Power');
  expect(advanceCamp(setStockRule(c, auto), 60000).resources).toMatchObject({
    relays: 30,
    designs: 5,
    electricalPower: 4,
  });
  expect(
    advanceCamp(
      setStockRule(c, { product: 'relays', target: 30, reserve: false }),
      60000,
    ).resources.relays,
  ).toBeUndefined();
});
it('skips a blocked target, with numerical control halving robotic parts time', () => {
  const c = setStockRule(
    setStockRule(city(), { ...auto, product: 'parts', target: 14 }),
    { ...auto, guard: { resource: 'electricalPower', minimum: 22 } },
  );
  expect(advanceCamp(c, 13000).manufacturing?.product).toBe('parts');
  c.discoveries['human.numerical_control'] = true;
  expect(advanceCamp(c, 13000).resources.parts).toBe(14);
});
it('rejects impossible automation and malformed saved conditions', () => {
  const c = city();
  expect(setStockRule(c, { ...auto, product: 'designs' })).toBe(c);
  const bad = setStockRule(c, auto);
  bad.workshop!.rules[0]!.guard = { resource: 'wood', minimum: -1 };
  expect(validHumanCamp(bad)).toBe(false);
  delete c.buildings['human.control_room'];
  expect(setStockRule(c, auto)).toBe(c);
});
it('boosts both lanes, pairs racks only with running fabs and scales storage', () => {
  const c = city();
  const b = structuredClone(c);
  Object.assign(b.buildings, {
    'human.telegraph_office': 1,
    'human.server_rack': 3,
    'human.computer_centre': 1,
    'human.data_archive': 1,
    'human.semiconductor_fab': 1,
  });
  for (const lane of ['barge', 'caravan'] as const)
    expect(tradePreview(b, 1, 'forest', lane).seconds).toBeLessThan(
      tradePreview(c, 1, 'forest', lane).seconds,
    );
  expect(campCapacity(b).knowledge - campCapacity(c).knowledge).toBe(200);
  expect(campCapacity(b).computingPower - campCapacity(c).computingPower).toBe(
    50,
  );
  expect(campSupply(b).computingPower).toBe(1.5);
  b.resources.electricalPower = 0;
  expect(campSupply(b).computingPower).toBe(0);
});
it('trades design throughput for research headroom over five minutes', () => {
  const c = city();
  c.workers.foraging = 4;
  c.buildings['human.data_archive'] = 1;
  Object.assign(c.resources, {
    knowledge: 180,
    computingPower: 100,
    paper: 10,
    designs: 0,
  });
  const rule = { product: 'designs', target: 12, reserve: false } as const;
  const plain = advanceCamp(setStockRule(c, rule), 300000);
  const protectedCity = advanceCamp(
    setStockRule(c, {
      ...rule,
      guard: { resource: 'knowledge', minimum: 100 },
    }),
    300000,
  );
  expect(plain.resources).toMatchObject({ designs: 12, knowledge: 0 });
  expect(protectedCity.resources).toMatchObject({ designs: 4, knowledge: 120 });
});
