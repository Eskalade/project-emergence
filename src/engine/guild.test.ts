import { startManufacturing, advanceCamp } from './settlement';
import { test, expect } from 'vitest';
import { createHumanCamp } from './campaign';
import {
  controls,
  legal,
  compare,
  evaluate,
  experiment,
  guildWorld,
  random,
  train,
  variant,
  type Guild,
} from './guild';
import { recipes, type Product } from '../content/manufacturing';
function workshop() {
  const c = createHumanCamp();
  c.settlementProgress = {
    populationPeak: 8,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  c.discoveries['human.production_planning'] = true;
  for (const p of [
    'iron',
    'steel',
    'lumber',
    'parts',
    'paper',
    'books',
    'rails',
    'bearings',
  ] as const) {
    const r = recipes[p];
    c.buildings[r.facility] = 1;
    c.discoveries[r.discovery] = true;
  }
  Object.assign(c.resources, {
    wood: 80,
    stone: 70,
    iron: 20,
    charcoal: 30,
    steel: 0,
    lumber: 0,
  });
  c.objective = { kind: 'stock', id: 'parts', target: 16 };
  return c;
}
function fixture(seed: number) {
  const c = workshop();
  const draw = random(seed);
  for (let i = 0; i < 5; i++) draw();
  const goal: Product = (['parts', 'rails', 'bearings', 'books'] as const)[
    Math.floor(draw() * 4)
  ]!;
  c.objective = {
    kind: 'stock',
    id: goal,
    target: recipes[goal].yield * (2 + Math.floor(draw() * 4)),
  };
  c.buildings['human.factory'] = Math.floor(draw() * 4);
  Object.assign(c.resources, {
    steel: Math.floor(draw() * 8),
    lumber: Math.floor(draw() * 8),
    paper: Math.floor(draw() * 8),
    iron: 4 + Math.floor(draw() * 21),
    mechanicalPower: 4 * Math.floor(draw() * 6),
    wood: 12 + Math.floor(draw() * 80),
  });
  return { c, draw };
}
function workload(seed: number, interrupt = false) {
  const { c, draw } = fixture(seed);
  return variant(guildWorld(c)!, draw, interrupt);
}
test(
  'frozen policy beats fixed schedules on fresh paired workloads',
  { timeout: 60000 },
  () => {
    const q: Guild = new Map();
    for (let i = 0; i < 3200; i++) train(q, workload(i, i % 2 === 0));
    for (const interrupted of [false, true]) {
      const cases = Array.from({ length: 96 }, (_, i) =>
        workload(641900 + i, interrupted),
      );
      const rows = compare(cases, q);
      console.log(
        'fallback',
        cases.filter((w) => {
          const r = evaluate(w, q);
          return 'fallback' in r && r.fallback;
        }).length,
      );
      console.table(rows);
      const strongest = rows.slice(0, -1).sort((a, b) => a.time - b.time)[0]!;
      const margins = cases.map(
        (w) =>
          evaluate(
            w,
            strongest.name === 'Guild' ? 'Setup aware' : strongest.name,
          ).time - evaluate(w, q).time,
      );
      console.log(
        'wins, losses, max loss',
        margins.filter((n) => n > 0.01).length,
        margins.filter((n) => n < -0.01).length,
        Math.min(...margins),
      );
      const guild = rows.at(-1)!;
      expect(guild.time).toBeLessThan(strongest.time);
      expect(guild.done).toBeGreaterThanOrEqual(
        Math.max(...rows.map((r) => r.done)),
      );
    }
  },
);
test('rehearsal followed manually in the real settlement', () => {
  const c = workshop();
  c.objective = { kind: 'stock', id: 'bearings', target: 24 };
  Object.assign(c.resources, {
    mechanicalPower: 20,
    parts: 5,
    lumber: 2,
    steel: 3,
    iron: 16,
  });
  c.buildings['human.factory'] = 3;
  const copy = structuredClone(c);
  const report = experiment(c)!;
  expect(c).toEqual(copy);
  expect(report.ahead).toBe(true);
  expect(report.first).toMatchObject({ product: 'lumber', powered: false });
  const w = guildWorld(c)!;
  function play(path: typeof report.path) {
    let live = c;
    for (const m of path) {
      const next = startManufacturing(
        live,
        m.product,
        m.batches,
        m.powered,
        m.robotic,
      );
      expect(next).not.toBe(live);
      live = next;
      while (live.manufacturing && live.simulationSeconds < 300)
        live = advanceCamp(live, 250);
    }
    expect(live.resources.bearings).toBeGreaterThanOrEqual(24);
    return live.simulationSeconds;
  }
  const actual = play(report.path);
  const times = controls.map((name) => play(evaluate(w, name).path));
  console.log('Played bearings', actual, times);
  expect(actual).toBeLessThan(Math.min(...times));
});
test('reserve, guard, pause, manual priority and active history', () => {
  const c = workshop();
  c.resources.wood = 12;
  c.workshop = {
    version: 1,
    rules: [{ product: 'lumber', target: 8, reserve: true }],
    queue: [],
    paused: false,
  };
  expect(legal(guildWorld(c)!, 'lumber', 1)).toBe(false);
  c.discoveries['human.relay_logic'] = true;
  c.workshop.rules = [
    {
      product: 'lumber',
      target: 8,
      reserve: false,
      guard: { resource: 'wood', minimum: 5 },
    },
  ];
  expect(legal(guildWorld(c)!, 'lumber', 1)).toBe(false);
  c.resources.wood = 17;
  expect(legal(guildWorld(c)!, 'lumber', 1)).toBe(true);
  c.workshop.paused = true;
  expect(experiment(c)).toBeUndefined();
  c.workshop.paused = false;
  c.workshop.queue.push({ product: 'steel', batches: 1, powered: false });
  expect(experiment(c)).toBeUndefined();
  const fresh = workshop();
  expect(experiment(advanceCamp(fresh, 20000))?.history).toBe(2);
});

// Independent end-to-end check of the smaller, player-triggered fit.
// Rehearse at the start and then follow the proposed sequence manually.
test(
  'play local recommendations in new settlements',
  { timeout: 60000 },
  () => {
    let leads = 0,
      tied = 0,
      power = 0;
    const totals = [0, 0, 0, 0];
    for (let i = 0; i < 24; i++) {
      const { c } = fixture(782041 + i);
      const w = guildWorld(c)!;
      const report = experiment(c)!;
      leads += Number(report.ahead);
      const learned = report.rows.at(-1)!;
      const best = report.rows.find((r) => r.name === report.winner)!;
      tied += Number(Math.abs(learned.time - best.time) <= 0.1);
      power += Number(
        learned.time < best.time - 0.1 && learned.power > best.power,
      );
      const paths = [
        report.path,
        evaluate(w, 'Setup aware').path,
        evaluate(w, 'Rotation').path,
        report.learnedPath,
      ];
      for (const [index, path] of paths.entries()) {
        let live = c;
        for (const m of path) {
          while (live.simulationSeconds < 300) {
            const next = startManufacturing(
              live,
              m.product,
              m.batches,
              m.powered,
              m.robotic,
            );
            if (next !== live) {
              live = next;
              break;
            }
            live = advanceCamp(live, 250);
          }
          while (live.manufacturing && live.simulationSeconds < 300)
            live = advanceCamp(live, 250);
        }
        const goal = c.objective!;
        if (goal.kind !== 'stock') throw new Error('Expected stock test');
        const time =
          (live.resources[goal.id] ?? 0) >= goal.target
            ? live.simulationSeconds
            : 300;
        totals[index] = totals[index]! + time;
        if (index === 3 || index === 0) expect(time).toBeLessThan(300);
      }
    }
    console.log(
      'Local leads, tied, power rejected and average seconds',
      leads,
      tied,
      power,
      totals.map((t) => t / 24),
    );
    expect(totals[3]).toBeLessThan(totals[1]!);
    expect(totals[0]).toBeLessThan(totals[2]!);
  },
);
