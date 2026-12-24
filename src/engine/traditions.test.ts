import { it, expect } from 'vitest';
import { createHumanCamp, validHumanCamp } from './campaign';
import {
  advanceCamp,
  campSupply,
  campCapacity,
  preservingPreview,
  startPreserve,
  startManufacturing,
  tradePreview,
  workshopSpeed,
} from './settlement';
import { advanceCampEvents, resolveCampEvent } from './campEvents';
import { adopt, earned, traditionIds } from './traditions';
import { emptyOrbit } from './orbit';
import { projectSpeed } from './projects';
function village() {
  const c = createHumanCamp();
  c.settlementProgress = {
    villageEstablished: true,
    populationPeak: 6,
    revealedDiscoveries: {},
  };
  c.worldEvents = {
    version: 1,
    rng: 33,
    last: null,
    sequence: 0,
    resolved: {},
    pending: null,
    untilMs: 250,
  };
  c.buildings = {
    'human.hearth': 1,
    'human.workshop': 1,
    'human.meeting_hall': 1,
  };
  c.resources.knowledge = 12;
  return c;
}
it('uses paired workers and charges only for a switch to an earned tradition', () => {
  const c = village();
  c.workers.observing = 1;
  c.workers.studying = 1;
  c.discoveries = {
    'human.oral_tradition': true,
    'human.apprenticeship': true,
    'human.pottery': true,
    'human.fermentation': true,
  };
  expect(traditionIds.filter((id) => earned(c, id))).toEqual(['teaching']);
  const t = adopt(c, 'teaching');
  expect(t.resources.knowledge).toBe(12);
  expect(campSupply(t).knowledge - campSupply(c).knowledge).toBeCloseTo(0.06);
  expect(adopt(t, 'crocks')).toBe(t);
  expect(validHumanCamp({ ...t, tradition: 'crocks' })).toBe(false);
  expect(validHumanCamp({ ...t, tradition: 'unknown' })).toBe(false);
  t.chronicle = { version: 1, records: { lean: 0 }, clocks: {} };
  t.buildings['human.smokehouse'] = 1;
  const k = adopt(t, 'crocks');
  expect(k.resources.knowledge).toBe(0);
  expect(adopt(k, 'teaching')).toBe(k);
  expect(preservingPreview(k, 1).wood).toBe(0);
  expect(startPreserve(k, 1).preserving?.woodPaid).toBe(0);
  expect(validHumanCamp(startPreserve(k, 1))).toBe(true);
});
it('only credits recovered fuel when a paid batch actually fits', () => {
  const c = village();
  c.discoveries = { 'human.steelmaking': true, 'human.shared_measures': true };
  c.produced.parts = 8;
  c.buildings['human.steelworks'] = 1;
  c.resources.iron = 4;
  c.resources.charcoal = 2;
  let t = startManufacturing(adopt(c, 'foundry'), 'steel', 1, false);
  expect(t.resources.charcoal).toBe(0);
  t.resources.steel = campCapacity(t).steel;
  t = advanceCamp(t, 20000);
  expect(t.manufacturing?.workLeft).toBe(0);
  expect(t.resources.charcoal).toBe(0);
  t.resources.steel = 0;
  t = advanceCamp(t, 2000);
  expect(t.resources.charcoal).toBe(1);
  expect(t.resources.steel).toBe(6);
});
it('changes rail fuel, library output and planetary coverage independently', () => {
  const c = village();
  for (const id of [
    'printing',
    'written_records',
    'mathematics',
    'telegraphy',
    'railways',
    'deep_space',
    'engineering',
  ])
    c.discoveries['human.' + id] = true;
  c.buildings['human.library'] = 1;
  c.buildings['human.school'] = 1;
  c.chronicle = { version: 1, clocks: {}, records: { library: 0, trade: 0 } };
  const rail = adopt(c, 'exchange');
  expect(tradePreview(rail, 1, 'ridge', 'caravan', 3, true).fuel).toBe(3);
  const library = adopt(c, 'tables');
  expect(workshopSpeed(library, 1, 0, 'designs')).toBe(2);
  expect(workshopSpeed(rail, 1, 0, 'designs')).toBe(1);
  c.works = { version: 1, scans: ['ice', 'basalt', 'light'], focus: 'ice' };
  expect(adopt(c, 'survey')).toBe(c);
  c.orbit = { ...emptyOrbit, satellite: 1, labs: 1, moon: 1, mars: 1 };
  const atlas = adopt(c, 'survey');
  for (const p of ['steel', 'rails', 'designs'] as const)
    expect(projectSpeed(atlas, p, false)).toBe(1.25);
  expect(projectSpeed(atlas, 'boosters', false)).toBe(1);
});
it('responds to shortages without replacing an unpaid offer and survives reload', () => {
  const c = village();
  c.buildings['human.steelworks'] = 1;
  c.resources.lumber = 3;
  const offer = advanceCamp(c, 250);
  expect(offer.worldEvents?.pending?.id).toBe('human.kiln_scraps');
  const waiting = advanceCamp(JSON.parse(JSON.stringify(offer)), 150000);
  expect(validHumanCamp(waiting)).toBe(true);
  expect(waiting.worldEvents?.pending).toEqual(offer.worldEvents?.pending);
  const paid = resolveCampEvent(waiting, 1, 'offcuts', campCapacity(waiting));
  expect(paid.resources.lumber).toBe(1);
  expect(paid.resources.charcoal).toBe(4);
  expect(resolveCampEvent(paid, 1, 'offcuts', campCapacity(paid))).toBe(paid);
});
it('skips full or unaffordable offers and responds to food, power, teaching and missions', () => {
  const c = village();
  const due = () =>
    advanceCampEvents(c, campCapacity(c)).worldEvents?.pending?.id;
  c.resources.food = 5;
  expect(due()).toBe('human.lean_market');
  c.resources.food = 60;
  c.buildings['human.semiconductor_fab'] = 1;
  c.resources.briquettes = 2;
  expect(due()).toBe('human.black_start');
  c.resources.briquettes = 0;
  c.discoveries['human.oral_tradition'] = true;
  c.workers.observing = 1;
  c.workers.studying = 1;
  expect(due()).toBe('human.teaching_fair');
  c.workers.studying = 0;
  c.orbit = { ...emptyOrbit, flight: { id: 'satellite', remaining: 80 } };
  c.discoveries['human.computer_aided_design'] = true;
  c.resources.computingPower = 5;
  expect(due()).toBe('human.downlink');

  c.resources.designs = campCapacity(c).designs;
  c.resources.wood = campCapacity(c).wood;
  c.resources.knowledge = campCapacity(c).knowledge;
  c.resources.food = campCapacity(c).food;
  expect(advanceCampEvents(c, campCapacity(c)).worldEvents?.sequence).toBe(0);
});

it('offers tools to parallel lines and gives ordinary events a turn after a response', () => {
  const c = village();
  c.buildings['human.machine_shop'] = 1;
  c.buildings['human.sawmill'] = 1;
  c.buildings['human.metal_works'] = 1;
  c.buildings['human.timber_line'] = 1;
  c.discoveries = {
    'human.ore_dressing': true,
    'human.sawmilling': true,
    'human.production_planning': true,
  };
  Object.assign(c.resources, { wood: 40, stone: 20, charcoal: 4, bearings: 3 });
  const busy = startManufacturing(
    startManufacturing(c, 'iron', 1, false),
    'lumber',
    1,
    false,
  );
  const offer = advanceCampEvents(busy, campCapacity(busy));
  expect(offer.worldEvents?.pending?.id).toBe('human.tool_pool');
  const declined = resolveCampEvent(offer, 1, 'decline', campCapacity(offer));
  declined.worldEvents!.untilMs = 250;
  expect(
    advanceCampEvents(declined, campCapacity(declined)).worldEvents?.last,
  ).not.toBe('human.tool_pool');
});
