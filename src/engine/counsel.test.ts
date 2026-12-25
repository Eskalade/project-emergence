import { it, expect } from 'vitest';
import { createHumanCamp, validHumanCamp } from './campaign';
import {
  advanceCamp,
  sendCaravan,
  startCoppice,
  startManufacturing,
  startPreserve,
  campCapacity,
} from './settlement';
import { archive } from './heritage';
import { counsel, remaining, convene } from './counsel';
import { discoveries } from '../content/settlement';
function village() {
  const c = createHumanCamp();
  c.settlementProgress = {
    populationPeak: 6,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  c.buildings = {
    'human.trading_post': 2,
    'human.river_dock': 1,
    'human.market': 1,
    'human.wood_camp': 1,
    'human.metal_works': 1,
    'human.drying_rack': 1,
  };
  Object.assign(c.resources, { food: 120, stone: 150, charcoal: 10, wood: 20 });
  return c;
}
it('a river settlement can race a repeat shipment or tend the forest, never both', () => {
  let c = sendCaravan(village(), 2, 'forest', 'barge');
  expect(counsel(c)).toEqual([]);
  c = advanceCamp(startCoppice(c, 1), 50000);
  c.resources.wood = 0;
  c.resources.stone = 100;
  c.resources.food = 120;
  c = advanceCamp(startCoppice(c, 1), 12000);
  c = sendCaravan(c, 2, 'forest', 'barge');
  expect(counsel(c).map((x) => x.key)).toEqual(['port-forest', 'grove']);
  const boat = convene(c, 'port-forest'),
    woods = convene(c, 'grove');
  expect(convene(boat, 'grove')).toBe(boat);
  expect(boat.resources).toEqual(c.resources);
  expect(advanceCamp(boat, 20000).barge).toBeUndefined();
  expect(advanceCamp(woods, 20000).barge).toBeDefined();
  expect(advanceCamp(woods, 12000).woodland).toBeUndefined();
  expect(advanceCamp(boat, 12000).woodland).toBeDefined();
  expect(remaining(advanceCamp(boat, 89999))).toBe(1);
  expect(remaining(advanceCamp(boat, 90000))).toBe(0);
  expect(validHumanCamp(woods)).toBe(true);
  for (const patch of [{ at: 9999 }, { gain: -1 }, { practice: 'nonsense' }])
    expect(
      validHumanCamp({
        ...woods,
        heritage: {
          ...woods.heritage,
          decision: { ...woods.heritage!.decision, ...patch },
        },
      }),
    ).toBe(false);
});
it('only a matching delivered order teaches templates, with normal payment and storage', () => {
  const order = (c: ReturnType<typeof village>) =>
    startManufacturing(c, 'iron', 1, false);
  const first = order(village());
  expect(convene(first, 'crew-iron')).toBe(first);
  const repeat = order(advanceCamp(first, 12000));
  const fast = convene(repeat, 'crew-iron');
  expect(advanceCamp(fast, 6000).memory?.deliveries.at(-1)?.assisted).toBe(
    true,
  );
  expect(fast.manufacturing?.workLeft).toBe(6);
  expect(advanceCamp(fast, 6000).resources.iron).toBe(16);
  expect(advanceCamp(repeat, 6000).resources.iron).toBe(8);
  expect(advanceCamp(repeat, 12000).resources).toEqual(
    advanceCamp(fast, 12000).resources,
  );
  repeat.resources.iron = campCapacity(repeat).iron;
  expect(convene(repeat, 'crew-iron')).toBe(repeat);
});
it('a grid emergency competes with a food response and spends exactly one fuel', () => {
  const c = village();
  c.buildings['human.aux_generator'] = 1;
  c.resources.briquettes = 1;
  const run = startPreserve(c, 1);
  expect(counsel(run)).toEqual([]);
  const town = archive(archive(run, 'miss', 80), 'shortage', 2);
  expect(counsel(town).map((x) => x.key)).toEqual(['pantry', 'power']);
  const food = convene(town, 'pantry');
  expect(food.preserving!.workLeft).toBeLessThan(run.preserving!.workLeft);
  const grid = convene(town, 'power');
  expect(grid.resources).toMatchObject({ electricalPower: 10, briquettes: 0 });
  expect(convene(grid, 'power')).toBe(grid);
  town.resources.electricalPower = campCapacity(town).electricalPower - 9;
  expect(convene(town, 'power')).toBe(town);
});
it('remembers a real refrigeration outage and buys time without changing grid priorities', () => {
  const c = village();
  c.buildings['human.aux_generator'] = 1;
  c.buildings['human.cold_store'] = 1;
  c.resources.briquettes = 2;
  c.grid = { version: 1, auxiliary: false, priority: ['cooling'] };
  const dark = advanceCamp(c, 1000);
  expect(dark.heritage?.notes.shortage).toBeDefined();
  const lit = advanceCamp(convene(dark, 'power'), 10000);
  expect(lit.grid).toEqual(c.grid);
  expect(lit.resources.briquettes).toBe(1);
  expect(lit.heritage?.notes.restored).toBeDefined();
  expect(advanceCamp(dark, 10000).heritage?.notes.restored).toBeUndefined();
});
it('a robot shop learns from its own paid output and retains its power bill', () => {
  const c = village();
  c.buildings['human.control_room'] = 1;
  c.buildings['human.instrument_works'] = 1;
  Object.assign(c.resources, {
    designs: 8,
    electricalPower: 24,
    iron: 20,
    parts: 10,
  });
  const first = startManufacturing(c, 'relays', 1, false, true);
  expect(first.manufacturing?.robotic).toBe(true);
  const done = advanceCamp(first, 20000);
  const human = startManufacturing(done, 'relays', 1, false);
  expect(human.manufacturing).toBeDefined();
  expect(counsel(human)).toEqual([]);
  const second = startManufacturing(done, 'relays', 1, false, true);
  const chosen = convene(second, 'robot-relays');
  expect(chosen.manufacturing?.assisted).toBe(true);
  expect(chosen.resources).toEqual(second.resources);
  expect(validHumanCamp(chosen)).toBe(true);
});
it('waiting for a larger repeat order beats spending the decision on a short job', () => {
  const order = (c: ReturnType<typeof village>, n: 1 | 5) =>
    startManufacturing(c, 'iron', n, false);
  const c = village();
  c.buildings['human.storeyard'] = 3;
  const repeat = order(advanceCamp(order(c, 1), 12000), 1);
  const run = (early: boolean) => {
    const first = advanceCamp(
      early ? convene(repeat, 'crew-iron') : repeat,
      early ? 6000 : 12000,
    );
    const bulk = order(first, 5);
    expect(bulk.manufacturing?.batches).toBe(5);
    const result = convene(bulk, 'crew-iron');
    expect(result.manufacturing?.workLeft).toBe(early ? 36 : 24);
    return advanceCamp(result, early ? 30000 : 24000);
  };
  const early = run(true),
    patient = run(false);
  expect(patient.simulationSeconds).toBe(early.simulationSeconds);
  expect(patient.resources.iron).toBe(56);
  expect(early.resources.iron).toBe(16);
  expect(advanceCamp(early, 6000).resources.iron).toBe(56);
});
it('a changed food plan creates a lasting lesson after the forecast rolls off', () => {
  const c = village();
  c.buildings['human.granary'] = 2;
  const forecast = advanceCamp(c, 60000);
  const paid = startPreserve(forecast, 5);
  expect(paid.preserving).toBeDefined();
  const result = advanceCamp(paid, 60000);
  expect(result.heritage?.notes.miss).toBeDefined();
  const later = advanceCamp(result, 660000);
  expect(later.council!.history[0]!.at).toBeGreaterThan(60);
  expect(counsel(startPreserve(later, 1)).some((o) => o.key === 'pantry')).toBe(
    true,
  );
});
