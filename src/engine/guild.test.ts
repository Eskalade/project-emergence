import { takeOver, delegate } from './delegation';
import {
  toggleWorkshop,
  setStockRule,
  queueOrder,
  startManufacturing,
  advanceCamp,
} from './settlement';
import { test, expect } from 'vitest';
import { validHumanCamp, mandate, createHumanCamp } from './campaign';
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

test('L4 independent delegation safety screen', { timeout: 60000 }, () => {
  const q: Guild = new Map();
  for (let i = 0; i < 3200; i++) train(q, workload(i, i % 2 === 0));
  for (const interrupted of [false, true]) {
    const cases = Array.from({ length: 96 }, (_, i) =>
      workload(913500 + i, interrupted),
    );
    const rows = compare(cases, q);
    const best = rows
      .filter((r) => r.name !== 'Guild' && r.name !== 'Untrained')
      .sort((a, b) => a.time - b.time)[0]!;
    const guild = rows.at(-1)!;
    const control = best.name;
    if (control === 'Guild') throw Error('Expected fixed strategy');
    const loss = cases.map(
      (w) => evaluate(w, q).time - evaluate(w, control).time,
    );
    const safe =
      guild.done === cases.length &&
      guild.time < best.time - 0.1 &&
      guild.idle <= best.idle + 0.01 &&
      guild.shortages <= best.shortages &&
      guild.power <= best.power &&
      guild.changes <= best.changes &&
      guild.waste <= best.waste &&
      Math.max(...loss) <= 0;
    console.log({
      interrupted,
      best,
      guild,
      safe,
      worst: Math.max(...loss),
      losses: loss.filter((n) => n > 0).length,
    });
    expect(safe).toBe(false);
    expect(guild.power).toBeGreaterThan(best.power);
    expect(guild.changes).toBeGreaterThan(best.changes);
    expect(Math.max(...loss)).toBeGreaterThan(0);
  }
});

test('fixed delegation completes once, survives time partitions and never restores permission from a save', () => {
  const c = workshop();
  const report = experiment(c)!;
  const active = delegate(c, report);
  expect(active[mandate]?.remaining).toEqual(report.fixedPath);
  expect(active.resources).toEqual(c.resources);
  expect(takeOver(active)[mandate]).toBeUndefined();
  const paid = advanceCamp(active, 250);
  const reload = JSON.parse(JSON.stringify(paid));
  expect(validHumanCamp(reload)).toBe(true);
  expect(reload[mandate]).toBeUndefined();
  expect(reload.manufacturing).toEqual(paid.manufacturing);
  const manual = advanceCamp(takeOver(paid), 30000);
  expect(manual.manufacturing).toBeUndefined();
  expect(manual.resources).toEqual(advanceCamp(reload, 30000).resources);
  const end = advanceCamp(active, 300000);
  expect(end[mandate]).toBeUndefined();
  expect(end.resources.parts).toBeGreaterThanOrEqual(16);
  expect(end.memory?.deliveries.map((d) => d.product)).toEqual(
    report.fixedPath.map((m) => m.product),
  );
  expect(advanceCamp(advanceCamp(active, 37317), 262683)).toEqual(end);
});
test('manual orders, pauses, edits and stale approvals have priority over fixed execution', () => {
  const c = workshop(),
    report = experiment(c)!;
  expect(delegate(c, { ...report, fixedPath: [] })).toBe(c);
  expect(delegate(c, { ...report, at: -300 })).toBe(c);
  const active = delegate(c, report);
  expect(active[mandate]).toBeTruthy();
  expect(toggleWorkshop(active)[mandate]).toBeUndefined();
  expect(
    setStockRule(active, { product: 'lumber', target: 8, reserve: true })[
      mandate
    ],
  ).toBeUndefined();
  const manual = startManufacturing(active, 'paper', 1, false);
  expect(manual[mandate]).toBeUndefined();
  expect(manual.manufacturing?.product).toBe('paper');
  const queued = queueOrder(active, {
    product: 'paper',
    powered: false,
    batches: 1,
  });
  expect(queued[mandate]).toBeUndefined();
  expect(advanceCamp(queued, 250).manufacturing?.product).toBe('paper');
  const replaced = advanceCamp(
    { ...active, objective: { kind: 'stock', id: 'lumber', target: 8 } },
    250,
  );
  expect(replaced[mandate]).toBeUndefined();
  expect(replaced.manufacturing).toBeUndefined();
  const starved = advanceCamp(
    { ...active, workers: { ...c.workers, woodcutting: 4 } },
    250,
  );
  expect(starved[mandate]).toBeUndefined();
  expect(starved.manufacturing).toBeUndefined();
  const paid = advanceCamp(active, 250);
  const stalled = advanceCamp(
    { ...paid, workers: { ...paid.workers, woodcutting: 4 } },
    300000,
  );
  expect(stalled[mandate]).toBeUndefined();
  expect(stalled.manufacturing?.workLeft).toBe(paid.manufacturing?.workLeft);
});
test('late reserve pressure stops the approved plan before spending', () => {
  const c = workshop();
  c.objective = { kind: 'stock', id: 'lumber', target: 16 };
  c.workshop = {
    version: 1,
    rules: [{ product: 'lumber', target: 16, reserve: true }],
    queue: [],
    paused: false,
  };
  const active = delegate(c, experiment(c)!);
  const paid = advanceCamp(active, 250);
  expect(paid[mandate]).toBeTruthy();
  expect(paid.resources.wood).toBeCloseTo(68.0625);
  const short = advanceCamp(
    { ...paid, resources: { ...paid.resources, wood: 13 } },
    12000,
  );
  expect(short.resources.lumber).toBe(8);
  expect(short.resources.wood).toBeCloseTo(16);
  expect(short[mandate]).toBeUndefined();
});

test(
  'fresh fixed schedules under live labour interruptions stay within consent',
  { timeout: 30000 },
  () => {
    let approved = 0,
      completed = 0;
    for (let i = 0; i < 16; i++) {
      const { c } = fixture(924842 + i);
      const report = experiment(c)!;
      const grant = delegate(c, report);
      if (!grant[mandate]) continue;
      approved++;
      const paid = advanceCamp(grant, 250);
      expect(paid.manufacturing).toBeDefined();
      const paused = advanceCamp(
        { ...paid, workers: { ...paid.workers, woodcutting: 4 } },
        15000,
      );
      expect(paused.manufacturing?.workLeft).toBe(paid.manufacturing?.workLeft);
      const end = advanceCamp({ ...paused, workers: paid.workers }, 285000);
      expect(end[mandate]).toBeUndefined();
      const made = end.memory?.deliveries ?? [];
      expect(made.map((d) => [d.product, d.batches, d.mechanical])).toEqual(
        report.fixedPath
          .slice(0, made.length)
          .map((m) => [
            m.product,
            m.batches,
            m.powered
              ? recipes[m.product].power * (m.batches === 5 ? 3 : 1)
              : 0,
          ]),
      );
      if (
        c.objective?.kind === 'stock' &&
        (end.resources[c.objective.id] ?? 0) >= c.objective.target
      )
        completed++;
    }
    console.log('Live interruption trials', { approved, completed });
    expect(approved).toBe(16);
    expect(completed).toBe(approved);
  },
);
