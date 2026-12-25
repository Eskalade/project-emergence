import { it, expect } from 'vitest';
import { councilFocus, createHumanCamp, validHumanCamp } from './campaign';
import {
  advanceCamp,
  queueOrder,
  setStockRule,
  toggleWorkshop,
  sendCaravan,
  startCoppice,
  startManufacturing,
  startPreserve,
  campCapacity,
} from './settlement';
import { archive } from './heritage';
import {
  counsel,
  remaining,
  convene,
  stopFocus,
  idleReason,
  redirect,
} from './counsel';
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
  expect(convene(town, 'power', true)).toBe(town);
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

function shift(bulk: boolean, mode: 'manual' | 'wait' | 'none' | 'focus') {
  let c = village();
  c.buildings['human.storeyard'] = 15;
  c.buildings['human.granary'] = 12;
  Object.assign(c.resources, { food: 5000, stone: 6000, charcoal: 600 });
  let clicks = 0,
    orders = 0;
  for (let i = 0; i < 1800; i++) {
    if (!c.manufacturing) {
      c = startManufacturing(
        c,
        'iron',
        bulk && orders % 3 === 2 ? 5 : 1,
        false,
      );
      if (!c.manufacturing) throw Error('stopped at ' + i);
      orders++;
    }
    if (
      !remaining(c) &&
      mode !== 'none' &&
      (mode === 'manual' ||
        (mode === 'focus' &&
          !clicks &&
          (!bulk || c.manufacturing.batches === 5)) ||
        (mode === 'wait' && c.manufacturing.batches === 5))
    ) {
      const next = convene(c, 'crew-iron', mode === 'focus');
      if (next !== c) clicks++;
      c = next;
    }
    c = advanceCamp(c, 1000);
  }
  return { clicks, iron: c.resources.iron };
}

for (const bulk of [false, true])
  it(
    'compares thirty minutes of ' + (bulk ? 'mixed' : 'single') + ' orders',
    () => {
      const manual = shift(bulk, 'manual'),
        repeat = shift(bulk, 'focus'),
        patient = bulk ? shift(true, 'wait') : manual;
      expect(manual.clicks).toBe(20);
      expect(repeat.clicks).toBe(1);
      expect(repeat.iron).toBe(patient.iron);
      expect(repeat.iron!).toBeGreaterThan(shift(bulk, 'none').iron!);
      if (bulk) expect(patient.iron!).toBeGreaterThan(manual.iron!);
    },
    30000,
  );
it('reserves a repeat for the right route, respects cancellation and forgets consent on reload', () => {
  let c = village();
  c.buildings['human.storeyard'] = 8;
  c.resources.stone = 600;
  c = advanceCamp(sendCaravan(c, 2, 'forest', 'barge'), 36000);
  const run = convene(
    sendCaravan(c, 3, 'forest', 'barge'),
    'port-forest',
    true,
  );
  expect(run[councilFocus]?.count).toBe(1);
  expect(remaining(stopFocus(run))).toBe(90);
  const ready = advanceCamp(run, 90000);
  const small = advanceCamp(sendCaravan(ready, 2, 'forest', 'barge'), 1000);
  expect(small[councilFocus]?.count).toBe(1);
  const match = sendCaravan(ready, 3, 'forest', 'barge');
  expect(advanceCamp(match, 1000)[councilFocus]?.count).toBe(2);
  expect(advanceCamp(stopFocus(match), 1000).barge?.remainingMs).toBe(35000);
  const reload = JSON.parse(JSON.stringify(match));
  expect(validHumanCamp(reload)).toBe(true);
  expect(advanceCamp(reload, 1000).barge?.remainingMs).toBe(35000);
  expect(advanceCamp(match, 1000)).toEqual(
    advanceCamp(advanceCamp(match, 125), 875),
  );
});
function evolving() {
  let c = village();
  c.buildings['human.storeyard'] = 15;
  c.buildings['human.granary'] = 12;
  c.buildings['human.sawmill'] = 1;
  Object.assign(c.resources, {
    food: 5000,
    stone: 6000,
    charcoal: 600,
    wood: 6000,
  });
  c = advanceCamp(startManufacturing(c, 'iron', 1, false), 12000);
  return convene(startManufacturing(c, 'iron', 5, false), 'crew-iron', true);
}

it('redirects a half-hour shift from bulk iron to lumber without false idle cues during steady production', () => {
  function run(switchOnIdle: boolean) {
    let c = evolving(),
      firstIdle = 0;
    for (let i = 0; i < 1800; i++) {
      if (!c.manufacturing)
        c = startManufacturing(c, i < 600 ? 'iron' : 'lumber', 5, false);
      if (idleReason(c)) {
        firstIdle ||= i;
        if (switchOnIdle) c = convene(c, 'crew-lumber', true);
      }
      c = advanceCamp(c, 1000);
    }
    return { firstIdle, focus: c[councilFocus], stock: c.resources.lumber };
  }
  const before = run(false),
    after = run(true);

  expect(before.firstIdle).toBeGreaterThan(600);
  expect(before.firstIdle).toBeLessThan(735);
  expect(before.focus?.key).toBe('crew-iron');
  expect(after.focus?.key).toBe('crew-lumber');
  expect(after.stock!).toBeGreaterThan(before.stock!);
}, 30000);
it('holds through short gaps, explains undersized work and clears automatically when the target returns', () => {
  const start = evolving();
  const justBefore = advanceCamp(start, 134750);
  expect(idleReason(justBefore)).toBeUndefined();
  const ready = advanceCamp(justBefore, 250);
  expect(idleReason(ready)).toMatch(/No matching/);
  const small = startManufacturing(ready, 'iron', 1, false);
  expect(idleReason(small)).toContain('below 5');
  const matching = startManufacturing(ready, 'iron', 5, false);
  expect(idleReason(matching)).toBeUndefined();
  const full = {
    ...matching,
    resources: { ...matching.resources, iron: campCapacity(matching).iron },
  };
  expect(idleReason(full)).toBe('Output storage full');
  expect(idleReason(advanceCamp(full, 1000))).toBe('Output storage full');
  const resumed = advanceCamp(matching, 250);
  expect(resumed[councilFocus]?.count).toBe(2);
  expect(idleReason(resumed)).toBeUndefined();
});
it('redirecting during recovery changes permission only and never funds fuel', () => {
  const c = evolving();
  c.buildings['human.aux_generator'] = 1;
  c.resources.briquettes = 1;
  const active = archive(advanceCamp(c, 24000), 'shortage', 1);
  expect(redirect(active, 'power')).toBe(active);
  expect(redirect(active, 'crew-lumber')).toBe(active);
  const trained = advanceCamp(
    startManufacturing(active, 'lumber', 1, false),
    12000,
  );
  const run = startManufacturing(trained, 'lumber', 5, false);
  const switched = redirect(run, 'crew-lumber');
  expect(switched[councilFocus]).toMatchObject({
    key: 'crew-lumber',
    count: 0,
    batches: 5,
  });
  expect(JSON.stringify(switched)).toBe(JSON.stringify(run));
  expect(remaining(switched)).toBe(54);
  expect(
    redirect(advanceCamp(switched, 54000), 'crew-iron')[councilFocus]?.key,
  ).toBe('crew-lumber');
  const again = startManufacturing(
    advanceCamp(switched, 54000),
    'lumber',
    5,
    false,
  );
  expect(advanceCamp(again, 250)[councilFocus]?.count).toBe(1);
});

function factory(product: 'boosters' | 'circuits') {
  let c = village();
  Object.assign(c.buildings, {
    'human.rocket_works': 1,
    'human.electronics_works': 1,
    'human.storeyard': 16,
    'human.granary': 12,
  });
  Object.assign(c.resources, {
    food: 5000,
    relays: 500,
    instruments: 500,
    steel: 500,
    parts: 500,
    motors: 500,
  });
  c = advanceCamp(startManufacturing(c, product, 5, false), 90000);
  return convene(
    startManufacturing(c, product, 5, false),
    'crew-' + product,
    true,
  );
}
function intermittent(product: 'boosters' | 'circuits', gaps: number[]) {
  let c = factory(product),
    alerts = 0,
    seconds = 0;
  for (const gap of gaps) {
    let seen = false;
    for (let i = 0; i < gap; i++) {
      if (idleReason(c)) {
        seen = true;
        seconds++;
      }
      c = advanceCamp(c, 1000);
    }
    if (seen) alerts++;
    c = startManufacturing(c, product, 5, false);
    expect(c.manufacturing?.product).toBe(product);
  }
  return { alerts, seconds, uses: c[councilFocus]?.count };
}

it('keeps recurrent booster and circuit gaps quiet after the first interval', () => {
  expect(intermittent('boosters', Array(10).fill(180))).toEqual({
    alerts: 1,
    seconds: 45,
    uses: 10,
  });
  expect(
    intermittent(
      'circuits',
      [150, 165, 180, 155, 170, 190, 155, 175, 185, 165, 150],
    ),
  ).toEqual({ alerts: 1, seconds: 15, uses: 11 });
  expect(
    intermittent(
      'boosters',
      [142, 197, 183, 223, 167, 158, 191, 201, 156, 182],
    ),
  ).toEqual({ alerts: 3, seconds: 48, uses: 10 });
}, 30000);
it('keeps the wait bounded and exposes blocked work even after a slow repeat', () => {
  const first = advanceCamp(factory('boosters'), 230000);
  const second = advanceCamp(
    startManufacturing(first, 'boosters', 5, false),
    135000,
  );
  expect(second[councilFocus]?.count).toBe(2);
  expect(idleReason(second)).toBeUndefined();
  expect(idleReason(advanceCamp(second, 104750))).toBeUndefined();
  expect(idleReason(advanceCamp(second, 105000))).toMatch(/No matching/);
  second.resources.steel = 0;
  const queued = queueOrder(second, {
    product: 'boosters',
    batches: 5,
    powered: false,
  });
  expect(idleReason(queued)).toContain('steel');
  expect(idleReason(toggleWorkshop(queued))).toBe('Workshop paused');
  const taught = advanceCamp(
    startManufacturing(second, 'circuits', 5, false),
    60000,
  );
  const switched = convene(
    startManufacturing(taught, 'circuits', 5, false),
    'crew-circuits',
    true,
  );
  expect(switched[councilFocus]?.key).toBe('crew-circuits');
  expect(idleReason(advanceCamp(switched, 135000))).toMatch(/No matching/);
});
it('keeps stocked lines quiet and surfaces a real shortage when demand returns', () => {
  const c = setStockRule(factory('boosters'), {
    product: 'boosters',
    target: 20,
    reserve: false,
  });
  const ready = advanceCamp(c, 360000);
  expect(ready.resources.boosters).toBe(20);
  expect(idleReason(ready)).toBeUndefined();
  ready.resources.boosters = 0;
  ready.resources.steel = 0;
  expect(idleReason(ready)).toContain('steel');
  ready.resources.steel = 100;
  expect(advanceCamp(ready, 500)[councilFocus]?.count).toBe(2);
});
it('distinguishes a long working rocket line from a finished run blocked by storage', () => {
  const c = advanceCamp(factory('boosters'), 150000);
  const active = startManufacturing(c, 'boosters', 25, false);
  const run = advanceCamp(active, 161000);

  expect(run.manufacturing?.assisted).toBe(true);
  expect(idleReason(run)).toBeUndefined();
  run.resources.boosters = campCapacity(run).boosters;
  const blocked = advanceCamp(run, 80000);
  expect(blocked.manufacturing?.workLeft).toBe(0);
  expect(idleReason(blocked)).toBe('Output storage full');
});
