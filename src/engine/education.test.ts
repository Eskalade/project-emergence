import { it, expect } from 'vitest';
import { createHumanCamp, validHumanCamp } from './campaign';
import {
  advanceCamp,
  buildCamp,
  campCapacity,
  campProductivity,
  campSupply,
  canDiscover,
  education,
  manufacturingPreview,
  queueOrder,
  setStockRule,
  startManufacturing,
  tradePreview,
  workerSlots,
} from './settlement';

function town() {
  const c = createHumanCamp();
  c.settlementProgress = {
    populationPeak: 12,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  c.housing = 12;
  c.resources = {
    ...c.resources,
    population: 12,
    food: 100,
    knowledge: 100,
    wood: 80,
    stone: 80,
  };
  c.workers = { ...c.workers, studying: 2, woodcutting: 0, foraging: 4 };
  c.buildings = {
    'human.library': 1,
    'human.school': 1,
    'human.paper_mill': 1,
    'human.printing_press': 1,
    'human.university': 1,
  };
  for (const id of [
    'papermaking',
    'printing',
    'higher_learning',
    'production_planning',
    'experimentation',
  ])
    c.discoveries['human.' + id] = true;
  return c;
}
it('requires institutions and matches library and society pairs one to one', () => {
  const c = town();
  expect(canDiscover(c, 'human.mathematics')).toBe(true);
  delete c.buildings['human.university'];
  expect(canDiscover(c, 'human.mathematics')).toBe(false);
  c.buildings['human.society'] = 2;
  c.buildings['human.school'] = 3;
  expect(education(c).studyBonus).toBe(10);
  c.discoveries['human.mathematics'] = true;
  c.buildings['human.university'] = 1;
  expect(education(c).studyBonus).toBe(35);
  expect(workerSlots(c, 'studying')).toBe(7);
  expect(workerSlots(c, 'observing')).toBe(2);
  expect(campCapacity(c).knowledge).toBe(225);
});
it('only available Study workers and running Fabs support labs', () => {
  const c = town();
  c.buildings['human.laboratory'] = 3;
  c.buildings['human.semiconductor_fab'] = 1;
  c.discoveries['human.modelling'] = true;
  expect(campSupply(c).labKnowledge).toBeCloseTo(0.4);
  c.resources.electricalPower = 10;
  expect(campSupply(c).labKnowledge).toBeCloseTo(0.8);
  c.workers.studying = 0;
  expect(campSupply(c).labKnowledge).toBe(0);
});
it('activates field effects only under the relevant conditions', () => {
  const c = town();
  c.buildings['human.trading_post'] = 1;
  c.buildings['human.market'] = 1;
  c.buildings['human.river_dock'] = 1;
  const before = campProductivity(c);
  for (const id of ['natural_science', 'engineering', 'organisation'])
    c.discoveries['human.' + id] = true;
  expect(campProductivity(c).farming).toBeCloseTo(before.farming * 1.15);
  expect(campProductivity(c).stoneworking).toBeCloseTo(
    before.stoneworking * 1.15,
  );
  expect(tradePreview(c).capacity).toBe(2);
  expect(tradePreview(c, 2, 'forest', 'barge').capacity).toBe(4);
  c.workers.studying = 0;
  expect(campProductivity(c).farming).toBe(before.farming);
  c.workers.foraging = 0;
  c.resources.food = 0;
  expect(advanceCamp(c, 1000).starvationProgress).toBeCloseTo(1);
  c.buildings['human.clinic'] = 5;
  expect(advanceCamp(c, 1000).starvationProgress).toBeCloseTo(0.5);
  expect(campCapacity(c).food).toBe(245);
});
it('requires gauges for instruments, pays exact inputs, rejects invalid stocks and holds printed output', () => {
  const c = town();
  c.discoveries['human.engineering'] = true;
  c.buildings['human.instrument_works'] = 1;
  c.resources.parts = 2;
  c.resources.steel = 1;
  c.resources.mechanicalPower = 8;
  expect(startManufacturing(c, 'instruments', 1, true)).toBe(c);
  c.discoveries['human.precision_gauges'] = true;
  const job = startManufacturing(c, 'instruments', 1, true);
  expect(job.resources).toMatchObject({
    steel: 0,
    parts: 0,
    mechanicalPower: 0,
  });
  expect(advanceCamp(job, 8000).resources.instruments).toBe(4);
  for (const id of ['instruments', 'books', 'paper'])
    expect(
      validHumanCamp({ ...c, resources: { ...c.resources, [id]: -1 } }),
    ).toBe(false);
  c.resources.paper = 6;
  const printing = startManufacturing(c, 'books', 1, true);
  expect(printing.resources).toMatchObject({
    wood: 78,
    paper: 0,
    mechanicalPower: 2,
  });
  printing.resources.books = campCapacity(c).books;
  const held = advanceCamp(printing, 7000);
  expect(held.manufacturing?.workLeft).toBe(0);
  held.resources.books = 0;
  expect(advanceCamp(held, 500).resources.books).toBe(4);
});
it('compares spending the first instruments on a lab versus a bench with identical workers', () => {
  const c = town();
  c.resources.instruments = 4;
  c.resources.books = 2;
  c.resources.lumber = 6;
  c.resources.knowledge = 0;
  const lab = buildCamp(c, 'human.laboratory').camp;
  const bench = buildCamp(c, 'human.calibration_bench').camp;
  expect(buildCamp(lab, 'human.calibration_bench').success).toBe(false);
  expect(buildCamp(bench, 'human.laboratory').success).toBe(false);
  function run(start: typeof c) {
    let state = start;
    for (let i = 0; i < 4; i++)
      state = queueOrder(state, {
        product: i % 2 ? 'books' : 'paper',
        powered: false,
        batches: 1,
      });
    return advanceCamp(state, 30250);
  }
  const a = run(lab),
    b = run(bench);
  expect(a.resources.books).toBe(4);
  expect(b.resources.books).toBe(10);
  expect(a.resources.knowledge - b.resources.knowledge).toBeCloseTo(6.05);
  delete bench.buildings['human.printing_press'];
  expect(manufacturingPreview(bench, 'books', 1, false).crew).toBe(0);
});
it('sustains linked targets with a paper reserve and stops when stocked', () => {
  let c = town();
  for (const [product, target] of [
    ['books', 8],
    ['paper', 12],
  ] as const)
    c = setStockRule(c, { product, target, reserve: true });
  c = advanceCamp(c, 90000);
  expect(c.resources).toMatchObject({ books: 8, paper: 12, wood: 56 });
  expect(c.manufacturing).toBeUndefined();
});
