import { expect, it } from 'vitest';
import { createHumanCamp, validHumanCamp } from './campaign';
import { commission, networkIds, projectSpeed, scanDelay } from './projects';
import {
  advanceCamp,
  launch,
  manufacturingCrew,
  startManufacturing,
} from './settlement';
import { emptyOrbit } from './orbit';
import { activeOrders } from './lines';
function city() {
  const c = createHumanCamp();
  Object.assign(c.resources, {
    population: 10,
    food: 100,
    wood: 120,
    stone: 100,
    charcoal: 6,
    rails: 8,
    lumber: 8,
    bearings: 10,
    steel: 8,
    motors: 4,
    parts: 12,
    circuits: 12,
    instruments: 6,
    processors: 4,
    designs: 12,
    relays: 8,
    briquettes: 6,
    computingPower: 40,
    electricalPower: 80,
    payloads: 4,
    boosters: 4,
  });
  c.housing = 18;
  c.buildings = {
    'human.launch_pad': 1,
    'human.shelter': 3,
    'human.control_room': 1,
    'human.sawmill': 1,
    'human.metal_works': 1,
    'human.timber_line': 1,
  };
  for (const k of [
    'railways',
    'programmable_control',
    'production_planning',
    'sawmilling',
    'ore_dressing',
    'orbital_flight',
    'docking',
    'deep_space',
  ])
    c.discoveries['human.' + k] = true;
  c.orbit = { ...emptyOrbit, satellite: 1, labs: 1, moon: 1 };
  return c;
}
function built() {
  let c = city();
  for (const id of networkIds)
    for (const step of [0, 1, 2])
      c = commission(c, { kind: 'works', id, step });
  expect(validHumanCamp(c)).toBe(true);
  return c;
}
const spares = { kind: 'works', id: 'freight', step: 3 } as const;
it('rechecks stage, tech and funds before each irreversible purchase', () => {
  const c = city(),
    first = { ...spares, step: 0 };
  expect(commission(c, spares)).toBe(c);
  const next = commission(c, first);
  expect(next.resources.rails).toBe(4);
  expect(commission(next, first)).toBe(next);
  c.resources.lumber = 0;
  expect(commission(c, first)).toBe(c);
  c.resources.lumber = 8;
  delete c.discoveries['human.railways'];
  expect(commission(c, first)).toBe(c);
});
it('shares a machine slot and spends active service time once across two staffed orders', () => {
  let c = commission(built(), spares);
  expect(commission(c, spares)).toBe(c);
  c = advanceCamp(c, 5000);
  expect(c.works?.boost?.ticks).toBe(360);
  c = startManufacturing(
    startManufacturing(c, 'iron', 1, false),
    'lumber',
    1,
    false,
  );
  expect(activeOrders(c).map((j) => manufacturingCrew(c, j))).toEqual([2, 1]);
  c = advanceCamp(c, 1000);
  expect(c.works?.boost?.ticks).toBe(356);
  expect(c.manufacturing?.workLeft).toBe(9);
  c.workers.woodcutting = 8;
  c = advanceCamp(c, 1000);
  expect(c.works?.boost?.ticks).toBe(356);
  c.workers.woodcutting = 1;
  c.works!.boost!.ticks = 1;
  c = advanceCamp(c, 250);
  expect(c.works?.boost).toBeUndefined();
  const renewed = commission(c, spares);
  expect(renewed.works?.boost?.ticks).toBe(360);
  expect(renewed.resources.parts).toBe(c.resources.parts! - 2);
});
it('allows two robots with one room and pauses a staffed service until released', () => {
  let c = commission(built(), spares);
  c = startManufacturing(
    startManufacturing(c, 'iron', 1, false, true),
    'lumber',
    1,
    false,
    true,
  );
  expect(activeOrders(c).map((j) => manufacturingCrew(c, j))).toEqual([1, 1]);
  c = advanceCamp(c, 1000);
  expect(c.works?.boost?.ticks).toBe(360);
  c = commission(c, { kind: 'end', id: 'freight' });
  c = commission(c, { ...spares, id: 'control' });
  expect(advanceCamp(c, 1000).works?.boost?.ticks).toBe(356);
  expect(projectSpeed(c, 'iron', true)).toBe(1.5);
});
it('charges one task per flight and retains the mission reward', () => {
  const c = launch(built(), 'mars');
  const nav = commission(c, { kind: 'flight', id: 'navigate' });
  expect(nav.orbit?.flight?.remaining).toBe(270);
  expect(nav.resources.computingPower).toBe(36);
  expect(commission(nav, { kind: 'flight', id: 'freight' })).toBe(nav);
  const data = commission(c, { kind: 'flight', id: 'freight' });
  expect(data.orbit?.flight?.remaining).toBe(360);
  expect(data.works?.boost?.ticks).toBe(360);
  expect(advanceCamp(nav, 67500).orbit?.mars).toBe(1);
});
it('keeps scans after arrival and switches a single focus without rebilling', () => {
  const c = launch(city(), 'mars');
  const solar = { kind: 'survey', id: 'light' } as const;
  expect(scanDelay(c, 'light')).toBe(60);
  expect(commission(c, solar)).toBe(c);
  const ice = commission(c, { kind: 'survey', id: 'ice' });
  const next = commission(advanceCamp(ice, 90000), solar);
  expect(projectSpeed(next, 'iron', false)).toBe(1);
  expect(projectSpeed(next, 'designs', false)).toBe(1.25);
  const focus = commission(next, { kind: 'survey', id: 'ice' });
  expect(focus.resources).toEqual(next.resources);
  expect(projectSpeed(focus, 'iron', false)).toBe(1.25);
  expect(validHumanCamp(focus)).toBe(true);
});
it('rejects impossible services, scans and flight tasks without changing old saves', () => {
  const c = city();
  expect(validHumanCamp(c)).toBe(true);
  for (const bad of [
    { control: 4 },
    { boost: { id: 'freight', ticks: 1 } },
    { control: 3, boost: { id: 'control', ticks: 361 } },
    { scans: ['ice'], focus: 'ice' },
    { focus: 'light' },
  ])
    expect(validHumanCamp({ ...c, works: { version: 1, ...bad } })).toBe(false);
  const f = launch(c, 'mars');
  expect(
    validHumanCamp({
      ...f,
      works: { version: 1, scans: ['light'], focus: 'light' },
    }),
  ).toBe(false);
  expect(
    validHumanCamp({
      ...f,
      orbit: { ...f.orbit, flight: { ...f.orbit?.flight, task: 'control' } },
    }),
  ).toBe(false);
});
