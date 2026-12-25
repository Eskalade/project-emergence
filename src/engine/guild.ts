import {
  products,
  recipes,
  orderTerms,
  type Product,
  type StockRule,
} from '../content/manufacturing';
import type { CampResource } from '../content/settlement';
import type { HumanCamp } from './campaign';
import { activeOrders } from './lines';
import { objectivePlan } from './objectivePlan';
import {
  campSupply,
  economicSample,
  manufacturingPreview,
  productAvailable,
  workshopSpeed,
} from './settlement';

type Stock = Partial<Record<CampResource, number>>;
type Run = 1 | 5;
interface Shop {
  product: Product;
  seconds: number;
  bulk: number;
  rule?: StockRule;
}
export interface World {
  stock: Stock;
  cap: Stock;
  rates: Stock;
  goal: Stock;
  shops: Shop[];
  cut: number;
}
export const horizon = 300;
export const controls = [
  'Rotation',
  'Lowest stock',
  'Dependencies',
  'Objective',
  'Setup aware',
  'Bank power',
  'Bulk plan',
  'Manual singles',
  'Untrained',
] as const;
type Control = (typeof controls)[number];
type Priority = Control | 'Shortest' | 'Expand';
interface Policy {
  priority: Priority;
  threshold: number;
  savePower?: boolean;
}
export interface Move {
  powered: boolean;
  product: Product;
  batches: Run;
  seconds: number;
  robotic: boolean;
}
const keys = (s: Stock) => Object.keys(s) as CampResource[];
const product = (k: CampResource): k is Product =>
  products.some((p) => p === k);
const inputs = (p: Product) => recipes[p].inputs;
// Parents before ingredients, including shared branches.
const depth = (p: Product): number =>
  1 + Math.max(0, ...keys(inputs(p)).filter(product).map(depth));
const order = [...products].sort((a, b) => depth(b) - depth(a));
export function guildWorld(c: HumanCamp): World | undefined {
  const plan = objectivePlan(c);
  if (
    !plan ||
    plan.done ||
    activeOrders(c).length ||
    c.workshop?.queue.length ||
    c.workshop?.paused ||
    !c.discoveries['human.production_planning']
  )
    return;
  const goal: Stock = {};
  for (const row of plan.direct) goal[row.id] = row.required;
  const sample = economicSample(c);
  const supply = campSupply(c, true);
  const shops: Shop[] = [];
  const rules = c.workshop?.rules ?? [];
  const sequence = [...new Set([...rules.map((r) => r.product), ...products])];
  for (const p of sequence) {
    if (!productAvailable(c, p) || !c.buildings[recipes[p].facility]) continue;
    const rule = rules.find((r) => r.product === p);
    if (rule?.guard && !c.discoveries['human.relay_logic']) continue;
    const preview = manufacturingPreview(c, p, 1, false, rule?.robotic);
    if (
      !preview.crew ||
      !supply.fulfillment ||
      (preview.reason && !preview.missing && !preview.noRoom)
    )
      continue;
    const seconds = (b: Run) =>
      Math.ceil(
        (4 * orderTerms(p, b, false).work) /
          (preview.crew *
            workshopSpeed(c, b, supply.grid.sent.industry, p) *
            supply.fulfillment),
      ) / 4;
    shops.push({
      product: p,
      seconds: seconds(1),
      bulk: seconds(5),
      ...(rule ? { rule } : {}),
    });
  }
  const world = {
    stock: sample.stock,
    cap: sample.capacity,
    rates: sample.rates,
    goal,
    shops,
    cut: 0,
  };
  return demand(world).some((n) => n.count) ? world : undefined;
}
function demand(w: World) {
  const required = { ...w.goal };
  const needs = new Map<Product, number>();
  for (const p of order) {
    const n = Math.ceil(
      ((required[p] ?? 0) - (w.stock[p] ?? 0)) / recipes[p].yield,
    );
    if (n <= 0) continue;
    needs.set(p, n);
    for (const id of keys(inputs(p)))
      required[id] = (required[id] ?? 0) + n * inputs(p)[id]!;
  }
  return w.shops.map((shop) => ({
    ...shop,
    count: needs.get(shop.product) ?? 0,
  }));
}
const terms = new Map<string, ReturnType<typeof orderTerms>>();
function price(p: Product, b: Run, robot: boolean, powered = false) {
  const key = p + b + robot + powered;
  if (!terms.has(key)) terms.set(key, orderTerms(p, b, powered, robot));
  return terms.get(key)!;
}
export function legal(w: World, p: Product, b: Run, powered = false) {
  const shop = w.shops.find((s) => s.product === p);
  if (!shop) return false;
  const rule = shop.rule;
  if (powered && (rule?.robotic || !recipes[p].power)) return false;
  const bill = price(p, b, !!rule?.robotic, powered);
  if ((w.stock[p] ?? 0) + bill.output > (w.cap[p] ?? 0)) return false;
  const g = rule?.guard;
  if (
    g &&
    (w.stock[g.resource] ?? 0) -
      (bill.cost.find(([id]) => id === g.resource)?.[1] ?? 0) <
      g.minimum
  )
    return false;
  return bill.cost.every(
    ([id, n]) => (w.stock[id] ?? 0) >= n + (rule?.reserve ? n / b : 0),
  );
}
function actions(w: World) {
  const choices: (Move & { count: number; index: number; ratio: number })[] =
    [];
  const needs = demand(w);
  for (const [index, s] of needs.entries()) {
    const p = s.product;
    if (!s.count || !legal(w, p, 1)) continue;
    for (const b of [1, 5] as const) {
      if (b === 5 && (s.count < 2 || !legal(w, p, 5))) continue;
      for (const powered of [false, true]) {
        if (powered && !legal(w, p, b, true)) continue;
        choices.push({
          powered,
          product: p,
          batches: b,
          seconds: (b === 1 ? s.seconds : s.bulk) / (powered ? 3 : 1),
          robotic: !!s.rule?.robotic,
          count: s.count,
          index,
          ratio: s.bulk / s.seconds,
        });
      }
    }
  }
  return choices;
}
function pick(
  w: World,
  list: ReturnType<typeof actions>,
  policy: Policy,
  last: number,
  step: number,
) {
  const { priority, threshold } = policy;
  const score = (m: (typeof list)[number]) => {
    const p = m.product;
    switch (priority) {
      case 'Rotation':
        return (m.index - last - 1 + w.shops.length) % w.shops.length;
      case 'Lowest stock':
        return (
          (w.stock[p] ?? 0) /
          Math.max(1, w.shops[m.index]!.rule?.target ?? w.cap[p] ?? 1)
        );
      case 'Expand':
      case 'Bank power':
      case 'Setup aware':
      case 'Bulk plan':
      case 'Dependencies':
        return -order.indexOf(p);
      case 'Shortest':
        return m.seconds;
      case 'Untrained':
        return ((m.index + 13) * (step + 19) * 7919) % 101;
      default:
        return (w.goal[p] ? 0 : 100) + order.indexOf(p);
    }
  };
  let best;
  for (const a of list) {
    if (a.powered && policy.savePower && !w.goal[a.product]) continue;
    const bulk =
      a.count >=
      (priority === 'Setup aware' ||
      priority === 'Bank power' ||
      priority === 'Bulk plan'
        ? Math.min(5, Math.floor(a.ratio + 1e-8) + 1)
        : threshold);
    if (a.batches === 5 && !bulk) continue;
    if (
      !best ||
      score(a) < score(best) ||
      (a.product === best.product &&
        ((a.batches === 5 && bulk) ||
          (a.batches === best.batches && a.powered)))
    )
      best = a;
  }
  return best;
}
function fixed(priority: Control): Policy {
  return {
    priority,
    savePower: priority === 'Bank power',
    threshold: priority === 'Manual singles' ? Infinity : 5,
  };
}
const baseStrategies: Policy[] = [
  'Objective',
  'Dependencies',
  'Shortest',
  'Expand',
].flatMap((priority) =>
  [5, 4, 3, 2].map((threshold) => ({
    priority: priority as Priority,
    threshold,
  })),
);
const strategies = [
  ...baseStrategies,
  ...baseStrategies.map((p) => ({ ...p, savePower: true })),
];
interface Result {
  path: Move[];
  progress: number;
  time: number;
  idle: number;
  power: number;
  changes: number;
  done: boolean;
  shortages: number;
  waste: number;
  first?: Move;
}
function reward(r: Result) {
  return (
    (r.done ? 100 : r.progress * 20) -
    r.time -
    r.idle * 0.05 -
    r.waste * 0.25 -
    r.changes * 0.1 -
    r.shortages * 0.1
  );
}
function supplied(w: World) {
  return keys(w.goal).every((k) => (w.stock[k] ?? 0) >= w.goal[k]!);
}
function run(start: World, policy: Policy, opening?: Move) {
  const w = { ...start, stock: { ...start.stock } };
  // Planning the final bulk run can require extra upstream stock.
  if (policy.priority === 'Expand' || policy.priority === 'Bulk plan') {
    w.goal = { ...start.goal };
    for (const s of w.shops) {
      const p = s.product;
      if (!w.goal[p]) continue;
      const target = (w.stock[p] ?? 0) + 5 * recipes[p].yield;
      const n = Math.ceil((w.goal[p]! - (w.stock[p] ?? 0)) / recipes[p].yield);
      if (
        n < 5 &&
        n >=
          (policy.priority === 'Expand'
            ? policy.threshold
            : Math.floor(s.bulk / s.seconds + 1e-8) + 1) &&
        target <= (w.cap[p] ?? 0)
      )
        w.goal[p] = target;
    }
  }
  const r: Result = {
    path: [],
    progress: 0,
    time: 0,
    idle: 0,
    power: 0,
    changes: 0,
    shortages: 0,
    waste: 0,
    done: false,
  };
  let last = -1,
    cut = w.cut;
  function accrue(dt: number) {
    for (const id of keys(w.rates)) {
      const n = w.stock[id] ?? 0;
      w.stock[id] = Math.max(
        0,
        Math.min(Math.max(n, w.cap[id] ?? 0), n + w.rates[id]! * dt),
      );
    }
    r.time += dt;
  }
  function tick(dt: number) {
    if (cut && r.time + dt >= cut && cut < horizon) {
      const before = cut - r.time;
      accrue(before);
      dt -= before;
      const pause = Math.min(15, horizon - cut);
      accrue(pause);
      r.idle += pause;
      cut = 0;
      w.rates = Object.fromEntries(
        keys(w.rates).map((k) => [k, w.rates[k]! * 0.5]),
      );
    }
    accrue(dt);
  }
  for (
    let step = 0;
    step < 100 && !supplied({ ...w, goal: start.goal }) && r.time < horizon;
    step++
  ) {
    const list = actions(w);
    const m =
      step === 0 && opening
        ? list.find(
            (a) =>
              a.product === opening.product &&
              a.batches === opening.batches &&
              a.powered === opening.powered,
          )
        : pick(w, list, policy, last, step);
    if (!m) {
      r.shortages++;
      const wait = Math.min(5, horizon - r.time);
      r.idle += wait;
      tick(wait);
      continue;
    }
    if (step === 0) r.first = m;
    r.path.push(m);
    const p = m.product;
    if (last !== -1 && last !== m.index) r.changes++;
    last = m.index;
    const bill = price(p, m.batches, m.robotic, m.powered);
    for (const [id, n] of bill.cost) {
      w.stock[id] = (w.stock[id] ?? 0) - n;
      if (
        id === 'mechanicalPower' ||
        id === 'electricalPower' ||
        id === 'computingPower'
      )
        r.power += n;
    }
    tick(m.seconds);
    if (r.time > horizon) break;
    w.stock[p] = (w.stock[p] ?? 0) + bill.output;
    r.waste += Math.max(0, m.batches - m.count);
    if (start.goal[p] && start.goal[p] !== w.goal[p])
      r.waste += Math.floor(
        Math.max(0, w.stock[p]! - start.goal[p]!) / recipes[p].yield,
      );
  }
  r.done = supplied({ ...w, goal: start.goal });
  r.idle = Math.min(r.idle, horizon);
  if (!r.done) {
    r.time = horizon;
    const ids = keys(start.goal);
    r.progress =
      ids.reduce(
        (sum, k) => sum + Math.min(1, (w.stock[k] ?? 0) / start.goal[k]!),
        0,
      ) / ids.length;
  }
  return r;
}

// A two-decision episode. Commit one run, then choose a dispatch rule for
// the remaining chain. No reward is observed until the project ends.
type Estimate = { total: number; n: number };
export type Guild = Map<string, Map<string, Estimate>>;
const id = (m: Move) => m.product + '/' + m.batches + m.powered;
function context(w: World, list: ReturnType<typeof actions>) {
  return [
    Math.floor((w.stock.mechanicalPower ?? 0) / 8),
    keys(w.goal).join(','),
    demand(w)
      .filter((s) => s.count)
      .map(
        (s) =>
          s.product +
          Math.min(10, s.count) +
          '@' +
          Math.round((s.bulk / s.seconds) * 4),
      )
      .join(','),
    list.map(id).join(','),
  ].join('|');
}
function value(e: Estimate) {
  return e.total / e.n;
}
function update(q: Guild, k: string, a: string, target: number) {
  const row = q.get(k) ?? new Map<string, Estimate>();
  const old = row.get(a) ?? { total: 0, n: 0 };
  row.set(a, { total: old.total + target, n: old.n + 1 });
  q.set(k, row);
}
function best(row: Map<string, Estimate>) {
  return [...row.entries()].sort((a, b) => value(b[1]) - value(a[1]))[0]!;
}
export function train(q: Guild, w: World) {
  const list = actions(w);
  const k = context(w, list);
  for (const m of list) {
    const after = k + '|' + id(m);
    for (const [i, strategy] of (w.stock.mechanicalPower ||
    w.rates.mechanicalPower
      ? strategies
      : baseStrategies
    ).entries())
      update(q, after, String(i), reward(run(w, strategy, m)));
    // Undiscounted Bellman backup from the best continuation.
    q.get(k)?.delete(id(m));
    update(q, k, id(m), value(best(q.get(after)!)[1]));
  }
}
export function evaluate(w: World, choice: Guild | Control) {
  if (typeof choice === 'string') return run(w, fixed(choice));
  const list = actions(w);
  const k = context(w, list);
  const row = choice.get(k);
  if (!row) return { ...run(w, fixed('Setup aware')), fallback: true };
  const action = best(row)[0];
  const strategy = Number(best(choice.get(k + '|' + action)!)[0]);
  return {
    ...run(
      w,
      strategies[strategy]!,
      list.find((m) => id(m) === action),
    ),
    fallback: false,
  };
}
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}
export function variant(w: World, draw: () => number, interrupt: boolean) {
  const rates = { ...w.rates };
  for (const k of keys(rates)) rates[k] = rates[k]! * (0.8 + 0.4 * draw());
  return {
    ...w,
    rates,
    cut: (5 + draw() * 40) * Number(interrupt),
    shops: w.shops.map((s) => {
      const scale = 0.85 + draw() * 0.3;
      return { ...s, seconds: s.seconds * scale, bulk: s.bulk * scale };
    }),
  };
}
export function compare(worlds: World[], q: Guild) {
  return [...controls, 'Guild' as const].map((name) => {
    const runs = worlds.map((w) => evaluate(w, name === 'Guild' ? q : name));
    const mean = (f: (r: Result) => number) =>
      runs.reduce((n, r) => n + f(r), 0) / runs.length;
    return {
      name,
      time: mean((r) => r.time),
      done: runs.filter((r) => r.done).length,
      idle: mean((r) => r.idle),
      power: mean((r) => r.power),
      changes: mean((r) => r.changes),
      shortages: mean((r) => r.shortages),
      waste: mean((r) => r.waste),
    };
  });
}
export function experiment(c: HumanCamp) {
  const w = guildWorld(c);
  if (!w) return;
  const q: Guild = new Map();
  const draw = random(7381);
  const history = c.memory?.samples.slice(-12) ?? [];
  const training = [
    w,
    ...history
      .filter(
        (s) =>
          !s.queue.length &&
          !s.paused &&
          !Object.keys(s.running).length &&
          s.foodNet >= 0,
      )
      .map((s) => ({
        ...w,
        stock: s.stock,
        rates: s.rates,
        cap: s.capacity,
        shops: w.shops.map((shop) => {
          const last = c.memory?.deliveries.findLast(
            (d) =>
              d.product === shop.product &&
              !d.assisted &&
              d.at <= s.at &&
              d.batches === 1 &&
              d.seconds > 0 &&
              d.robotic === !!shop.rule?.robotic &&
              !d.mechanical,
          );
          return last
            ? {
                ...shop,
                seconds: last.seconds,
                bulk: (shop.bulk * last.seconds) / shop.seconds,
              }
            : shop;
        }),
      })),
  ];
  for (const sample of training) train(q, sample);
  for (let i = 0; i < 20; i++) train(q, variant(w, draw, i % 3 === 0));
  const validation = random(331247);
  const trials = Array.from({ length: 24 }, (_, i) =>
    variant(w, validation, !!(i % 2)),
  );
  const rows = compare(trials, q);
  const learned = rows.at(-1)!;
  const winner = rows
    .filter(
      (r): r is typeof r & { name: Control } =>
        r.name !== 'Guild' && r.name !== 'Untrained',
    )
    .sort((a, b) => a.time - b.time || b.done - a.done)[0]!;
  const projection = evaluate(w, q);
  const ahead =
    projection.done &&
    learned.done === trials.length &&
    learned.time < winner.time - 0.1 &&
    learned.idle <= winner.idle + 0.01 &&
    learned.shortages <= winner.shortages &&
    learned.power <= winner.power;
  const fixedPlan = evaluate(w, winner.name);
  const result = ahead ? projection : fixedPlan;
  return {
    rows,
    ahead,
    at: c.simulationSeconds,
    fixedPath: fixedPlan.path,
    fixedReady: fixedPlan.done && !!fixedPlan.first,
    objective: c.objective,
    learnedPath: projection.path,
    path: result.path,
    first: result.first,
    done: result.done,
    states: q.size,
    history: training.length - 1,
    winner: winner.name,
    goal: objectivePlan(c)!.name,
  };
}
export type Report = NonNullable<ReturnType<typeof experiment>>;
