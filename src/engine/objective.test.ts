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
import { dependencies, objectivePlan } from './objectivePlan';
import {
  buildCamp,
  campBuildingCost,
  advanceCamp,
  launch,
  discoverCamp,
  setStockRule,
} from './settlement';
import { emptyOrbit } from './orbit';

it('uses actual next-building prices, credits shared stock once and only completes on purchase', () => {
  const c = createHumanCamp();
  c.objective = { kind: 'build', id: 'human.tracking_array', target: 2 };
  c.buildings = { 'human.tracking_array': 1, 'human.electronics_works': 1 };
  c.discoveries = { 'human.telemetry': true, 'human.printed_circuits': true };
  const cost = campBuildingCost(c, 'human.tracking_array');
  Object.assign(c.resources, cost, { circuits: 0 });
  const before = structuredClone(c);
  const p = objectivePlan(c)!;
  expect(p.rows.find((r) => r.id === 'relays')).toMatchObject({
    required: cost.relays! + 2,
    held: cost.relays,
  });
  expect(p.rows.find((r) => r.id === 'circuits')).toMatchObject({
    batches: 1,
    status: 'Auto off',
  });
  expect(c).toEqual(before);
  Object.assign(c.resources, cost);
  expect(objectivePlan(c)).toMatchObject({ ready: true, done: false });
  expect(
    objectivePlan(buildCamp(c, 'human.tracking_array').camp),
  ).toMatchObject({ done: true, rows: [] });
});
it('rounds shared batches once, respects paid output and never credits an unpaid queue', () => {
  const c = createHumanCamp();
  const need = () => dependencies(c, { processors: 1, circuits: 4 });
  expect(need().find((r) => r.id === 'circuits')).toMatchObject({
    required: 6,
    batches: 1,
  });
  expect(need().find((r) => r.id === 'instruments')?.required).toBe(1);
  c.workshop = {
    version: 1,
    queue: [{ product: 'circuits', batches: 1, powered: false }],
    paused: false,
    rules: [],
  };
  c.buildings['human.electronics_works'] = 1;
  c.discoveries['human.printed_circuits'] = true;
  expect(need().find((r) => r.id === 'circuits')?.status).toBe(
    'Queued · unpaid',
  );
  c.manufacturing = {
    product: 'circuits',
    version: 1,
    batches: 1,
    powered: false,
    workLeft: 12,
  };
  expect(need().find((r) => r.id === 'circuits')).toMatchObject({
    paid: 6,
    batches: 0,
  });
  expect(need().some((r) => r.id === 'instruments')).toBe(false);
});
it('reports guard blocks and stock changes without enabling or altering rules', () => {
  let c = createHumanCamp();
  c.buildings['human.instrument_works'] = 1;
  c.discoveries = {
    'human.telegraphy': true,
    'human.production_planning': true,
    'human.relay_logic': true,
  };
  Object.assign(c.resources, { iron: 5, parts: 4 });
  c = setStockRule(c, {
    product: 'relays',
    target: 6,
    reserve: false,
    guard: { resource: 'wood', minimum: 25 },
  });
  c.objective = { kind: 'stock', id: 'relays', target: 6 };
  expect(objectivePlan(c)?.direct[0]?.status).toBe('Keep 25 Wood');
  c.resources.relays = 6;
  expect(objectivePlan(c)?.done).toBe(true);
  c.resources.relays = 4;
  expect(objectivePlan(c)?.done).toBe(false);
});
it('keeps research goals through export and waits for the actual discovery', () => {
  const c = createHumanCamp();
  c.objective = { kind: 'research', id: 'human.food_storage' };
  c.discoveries['human.cultivation'] = true;
  c.resources.knowledge = 5;
  const loaded = reload(c);
  expect(objectivePlan(loaded)).toMatchObject({ ready: true, done: false });
  expect(
    objectivePlan(discoverCamp(loaded, 'human.food_storage').camp)?.done,
  ).toBe(true);
});
it('tracks flight prerequisites, paid timers and completion across reload', () => {
  const c = createHumanCamp();
  c.objective = { kind: 'launch', id: 'mars', target: 1 };
  c.buildings['human.launch_pad'] = 1;
  c.discoveries = {
    'human.deep_space': true,
    'human.orbital_flight': true,
    'human.docking': true,
  };
  c.orbit = { ...emptyOrbit, labs: 1, satellite: 1 };
  Object.assign(c.resources, { boosters: 2, payloads: 2, electricalPower: 30 });
  expect(objectivePlan(c)?.reason).toBe('Survey the Moon');
  c.orbit.moon = 1;
  const active = reload(launch(c, 'mars'));
  expect(objectivePlan(active)).toMatchObject({
    rows: [],
    done: false,
    reason: 'In flight · 90s',
  });
  expect(objectivePlan(advanceCamp(active, 90000))?.done).toBe(true);
});
it('preserves older saves and rejects malformed references', () => {
  const c = createHumanCamp();
  expect(reload(c).objective).toBeUndefined();
  for (const objective of [
    { kind: 'build', id: 'human.fake', target: 1 },
    { kind: 'stock', id: 'iron', target: -1 },
    { kind: 'launch', id: 'mars', target: 2 },
    null,
  ])
    expect(validHumanCamp({ ...c, objective })).toBe(false);
});
it('warns when a single batch cannot fit even though the target fits', () => {
  const c = createHumanCamp();
  c.resources.circuits = 39;
  c.buildings['human.electronics_works'] = 1;
  c.objective = { kind: 'stock', id: 'circuits', target: 40 };
  expect(objectivePlan(c)?.direct[0]?.status).toBe(
    'Make room for a full batch',
  );
});
