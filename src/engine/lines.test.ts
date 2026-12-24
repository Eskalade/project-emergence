import { dependencies } from './objectivePlan';
import { expect, it } from 'vitest';
import { products, recipes, type Product } from '../content/manufacturing';
import { createHumanCamp, validHumanCamp } from './campaign';
import { activeOrders, sectors, sectorIds } from './lines';
import {
  advanceCamp,
  buildCamp,
  campBuildingCost,
  campCapacity,
  manufacturingCrew,
  manufacturingPreview,
  queueOrder,
  setStockRule,
  startManufacturing,
  workshopSpeed,
} from './settlement';

function city() {
  const c = createHumanCamp();
  Object.assign(c.resources, {
    population: 10,
    food: 100,
    stone: 120,
    wood: 120,
    charcoal: 5,
    lumber: 4,
    parts: 2,
    electricalPower: 20,
    designs: 5,
  });
  c.housing = 18;
  c.buildings = {
    'human.shelter': 3,
    'human.sawmill': 1,
    'human.metal_works': 1,
    'human.timber_line': 1,
    'human.control_room': 1,
  };
  for (const k of [
    'production_planning',
    'sawmilling',
    'ore_dressing',
    'programmable_control',
  ])
    c.discoveries['human.' + k] = true;
  return c;
}
const order = (product: Product) => ({
  product,
  batches: 1 as const,
  powered: false,
});
it('keeps every facility on exactly one line', () => {
  expect(Object.values(sectors).flat().sort()).toEqual([...products].sort());
  const seen = new Set();
  for (const s of sectorIds)
    for (const facility of new Set(
      sectors[s].map((p) => recipes[p].facility),
    )) {
      expect(seen.has(facility)).toBe(false);
      seen.add(facility);
    }
});
it('commissions mid-batch without a second payment, validates saves and scales repeats', () => {
  const c = city();
  delete c.buildings['human.timber_line'];
  const paid = advanceCamp(startManufacturing(c, 'lumber', 1, false), 2000);
  const cost = campBuildingCost(paid, 'human.timber_line');
  const split = buildCamp(paid, 'human.timber_line').camp;
  expect(split.parallel?.timber).toEqual(paid.manufacturing);
  expect(split.manufacturing).toBeUndefined();
  expect(split.resources.wood).toBe(paid.resources.wood - cost.wood);
  expect(campBuildingCost(split, 'human.timber_line').wood).toBeGreaterThan(
    cost.wood,
  );
  const both = startManufacturing(split, 'iron', 1, false);
  const need = dependencies(both, { lumber: 8, iron: 8 });
  for (const id of ['iron', 'lumber'])
    expect(need.find((row) => row.id === id)).toMatchObject({
      paid: 8,
      batches: 0,
    });
  expect(validHumanCamp(JSON.parse(JSON.stringify(both)))).toBe(true);
  expect(validHumanCamp({ ...both, manufacturing: paid.manufacturing })).toBe(
    false,
  );
  expect(
    validHumanCamp({ ...both, parallel: { timber: both.manufacturing } }),
  ).toBe(false);
  expect(
    validHumanCamp({
      ...both,
      parallel: { timber: { ...paid.manufacturing, workLeft: 9999 } },
    }),
  ).toBe(false);
  expect(validHumanCamp({ ...both, buildings: paid.buildings })).toBe(false);
});
it('shares benches and grid boost, pauses under labour pressure and resumes', () => {
  const c = city();
  c.buildings['human.calibration_bench'] = 1;
  const a = startManufacturing(c, 'lumber', 1, false);
  expect(manufacturingPreview(a, 'iron', 1, false).crew).toBe(2);
  const b = startManufacturing(a, 'iron', 1, false);
  expect(activeOrders(b).map((j) => manufacturingCrew(b, j))).toEqual([2, 1]);
  expect(workshopSpeed(b, 1, 1, 'iron')).toBe(1.5);
  expect(workshopSpeed(b, 1, 1, 'lumber')).toBeCloseTo(1.5 * 1.15);
  b.workers.woodcutting = 7;
  const t = advanceCamp(b, 1000);
  expect(t.parallel?.timber?.workLeft).toBe(12);
  expect(t.manufacturing?.workLeft).toBe(11);
  t.workers.woodcutting = 0;
  expect(activeOrders(advanceCamp(t, 12000))).toHaveLength(0);
});
it('never lends a control room twice or spends power for a rejected run', () => {
  const a = startManufacturing(city(), 'iron', 1, false, true);
  expect(a.resources.electricalPower).toBe(16);
  expect(startManufacturing(a, 'lumber', 1, false, true)).toBe(a);
  a.buildings['human.control_room'] = 2;
  const b = startManufacturing(a, 'lumber', 1, false, true);
  expect(b.resources.electricalPower).toBe(12);
  expect(b.resources.designs).toBe(3);
  expect(activeOrders(b).map((j) => manufacturingCrew(b, j))).toEqual([1, 1]);
});
it('skips a blocked queue on other lines only and protects a paid delivery', () => {
  let c = city();
  c.resources.charcoal = 0;
  for (const p of ['iron', 'iron', 'lumber'] as const)
    c = queueOrder(c, order(p));
  c = advanceCamp(c, 250);
  expect(c.parallel?.timber?.product).toBe('lumber');
  expect(c.workshop?.queue).toEqual([order('iron'), order('iron')]);
  c.resources.charcoal = 1;
  c.resources.lumber = campCapacity(c).lumber;
  c = advanceCamp(c, 13000);
  expect(c.resources.iron).toBe(8);
  expect(c.parallel?.timber?.workLeft).toBe(0);
  c.resources.lumber = campCapacity(c).lumber - 8;
  expect(advanceCamp(c, 250).parallel).toBeUndefined();
});
it('starts two targets together and checks each guard before paying', () => {
  let c = city();
  for (const product of ['iron', 'lumber'] as const)
    c = setStockRule(c, { product, target: 8, reserve: false });
  expect(activeOrders(advanceCamp(c, 250))).toHaveLength(2);
  c.discoveries['human.relay_logic'] = true;
  c.resources.wood = 20;
  c = setStockRule(c, {
    product: 'lumber',
    target: 8,
    reserve: false,
    guard: { resource: 'wood', minimum: 10 },
  });
  const t = advanceCamp(c, 250);
  expect(t.manufacturing?.product).toBe('iron');
  expect(t.parallel).toBeUndefined();
});
