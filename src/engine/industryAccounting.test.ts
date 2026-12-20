import { it, expect } from 'vitest';
import { createHumanCamp } from './campaign';
import {
  mixConcrete,
  campCapacity,
  kilnCrew,
  charKilnCrew,
  limeCrew,
  startCoppice,
  advanceCamp,
  freeWorkers,
  startPreserve,
  startFibre,
  campSupply,
} from './settlement';
it('one spare hand cannot do two paid jobs', () => {
  const c = createHumanCamp();
  c.buildings = { 'human.drying_rack': 1, 'human.fibre_shed': 1 };
  c.resources.wood = 40;
  c.workers.foraging += freeWorkers(c) - 1;
  const p = startPreserve(c, 1);
  expect(p.preserving).toBeDefined();
  expect(startFibre(p, 1)).toBe(p);
  const f = startFibre(c, 1);
  expect(f.fibre).toBeDefined();
  expect(startPreserve(f, 1)).toBe(f);
  const restored = { ...p, fibre: f.fibre! };
  const next = advanceCamp(restored, 6000);
  expect(next.resources.preserved).toBe(10);
  expect(next.fibre?.workLeft).toBe(6);
  expect(advanceCamp(next, 6000).resources.fibre).toBe(10);
});
it('limits partial power and shares wood across machines', () => {
  const c = createHumanCamp();
  c.workers.woodcutting = 0;
  c.buildings['human.power_plant'] = 1;
  c.resources.wood = 0.00001;
  expect(advanceCamp(c, 250).resources.electricalPower).toBeCloseTo(0.0001, 9);
  c.resources.wood = 0.025;
  c.buildings['human.steam_engine'] = 1;
  expect(campSupply(c).mechanicalPower).toBeCloseTo(0.5);
  expect(campSupply(c).electricalPower).toBeCloseTo(0.5);
  c.resources.electricalPower = 0.005;
  c.buildings['human.semiconductor_fab'] = 1;
  expect(campSupply(c).computingPower).toBeCloseTo(0.2);
});

it('mixes atomically with both facilities, inputs and storage', () => {
  const c = createHumanCamp();
  c.discoveries['human.portland_cement'] = true;
  Object.assign(c.resources, { lime: 4, stone: 8, wood: 2 });
  c.buildings['human.cement_kiln'] = 1;
  expect(mixConcrete(c)).toBe(c);
  c.buildings['human.concrete_mixer'] = 1;
  const made = mixConcrete(c);
  expect(made.resources).toMatchObject({
    wood: 0,
    stone: 0,
    lime: 0,
    concrete: 16,
  });
  expect(mixConcrete(made)).toBe(made);
  c.resources.concrete = campCapacity(c).concrete - 15;
  expect(mixConcrete(c)).toBe(c);
});
it('reserves a spare hand during harvest and releases it during regrowth', () => {
  const c = createHumanCamp();
  c.buildings = { 'human.wood_camp': 1, 'human.drying_rack': 1 };
  c.discoveries['human.coppicing'] = true;
  c.resources.wood = 0;
  c.workers.foraging += freeWorkers(c) - 1;
  const a = startCoppice(c, 1);
  expect(a.woodland).toBeDefined();
  expect(startPreserve(a, 1)).toBe(a);
  expect(startPreserve(advanceCamp(a, 12000), 1).preserving).toBeDefined();
});
it('does not double-book a remaining Study worker across paid kilns', () => {
  const c = createHumanCamp();
  c.workers.studying = 1;
  c.buildings = {
    'human.workshop': 1,
    'human.kiln': 1,
    'human.char_kiln': 1,
    'human.lime_kiln': 1,
  };
  const job = {
    version: 1,
    batches: 1,
    output: 4,
    workLeft: 10,
    stonePaid: 6,
    woodPaid: 4,
  } as const;
  const busy = { ...c, firing: job, charcoal: job, lime: job };
  expect([kilnCrew(busy), charKilnCrew(busy), limeCrew(busy)]).toEqual([
    1, 0, 0,
  ]);
});
