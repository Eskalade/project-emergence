import type { HumanCamp } from './campaign';
import {
  products,
  queueLimit,
  type Product,
  type ManufacturingOrder,
  orderTerms,
} from '../content/manufacturing';
import {
  campJobs,
  type CampResource,
  type CampJob,
} from '../content/settlement';
import { validObjective, type Objective } from './objective';
export const sampleSeconds = 10;
export const maxSamples = 60;
const maxDeliveries = 48;
const resources: CampResource[] = [
  ...products,
  'food',
  'wood',
  'stone',
  'knowledge',
  'preserved',
  'fibre',
  'charcoal',
  'bricks',
  'lime',
  'concrete',
  'electricalPower',
  'mechanicalPower',
  'computingPower',
];
type Quantities = Partial<Record<CampResource, number>>;
export type Block =
  'hands' | 'robots' | 'storage' | 'reserve' | 'input' | 'goal';
export type Wait = { product: Product; block: Block; input?: CampResource };
export interface Sample {
  at: number;
  population: number;
  housing: number;
  free: number;
  workers: Record<CampJob, number>;
  foodNet: number;
  generation: number;
  draw: number;
  short: number;
  stock: Quantities;
  capacity: Quantities;
  rates: Quantities;
  targets: Partial<Record<Product, number>>;
  queue: Product[];
  paused: boolean;
  running: Partial<Record<Product, number>>;
  waits: Wait[];
  goal?: Objective;
  gaps: Quantities;
}
interface Delivery {
  assisted?: true;
  at: number;
  product: Product;
  batches: number;
  seconds: number;
  robotic: boolean;
  power: number;
  mechanical: number;
}
export interface Memory {
  version: 1;
  samples: Sample[];
  deliveries: Delivery[];
}
function recent<T extends { at: number }>(list: T[], now: number) {
  return list.filter((x) => x.at > now - maxSamples * sampleSeconds);
}
export function remember(c: HumanCamp, sample: Sample): HumanCamp {
  const m = c.memory;
  return {
    ...c,
    memory: {
      version: 1,
      samples: [...(m?.samples ?? []), sample].slice(-maxSamples),
      deliveries: recent(m?.deliveries ?? [], sample.at),
    },
  };
}
export function delivered(c: HumanCamp, j: ManufacturingOrder): HumanCamp {
  if (j.startedAt === undefined || !c.settlementProgress?.villageEstablished)
    return c;
  const { product, batches, robotic, powered } = j;
  const at = c.simulationSeconds;
  const terms = orderTerms(product, batches, powered, robotic);
  const power = terms.cost.find(([id]) => id === 'electricalPower')?.[1] ?? 0;
  const delivery = {
    ...(j.assisted ? { assisted: true as const } : {}),
    product,
    batches,
    at,
    seconds: at - j.startedAt,
    robotic: !!robotic,
    mechanical: terms.power,
    power,
  };
  return {
    ...c,
    memory: {
      version: 1,
      samples: c.memory?.samples ?? [],
      deliveries: [...recent(c.memory?.deliveries ?? [], at), delivery].slice(
        -maxDeliveries,
      ),
    },
  };
}
const record = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x);
const num = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n);
const positive = (n: unknown) => num(n) && n >= 0;
const count = (n: unknown) => positive(n) && Number.isSafeInteger(n);
function map(x: unknown, keys: readonly string[], ok: (n: unknown) => boolean) {
  return (
    record(x) && Object.entries(x).every(([k, v]) => keys.includes(k) && ok(v))
  );
}
export function validMemory(x: unknown, now: number) {
  if (
    !record(x) ||
    x.version !== 1 ||
    !Array.isArray(x.samples) ||
    x.samples.length > maxSamples ||
    !Array.isArray(x.deliveries) ||
    x.deliveries.length > maxDeliveries
  )
    return false;
  let previous = -1;
  for (const s of x.samples as Sample[]) {
    if (
      !s ||
      !positive(s.at) ||
      s.at > now ||
      s.at <= previous ||
      s.at % sampleSeconds !== 0 ||
      (previous >= 0 && s.at - previous !== sampleSeconds) ||
      ![s.population, s.housing, s.free].every(count) ||
      s.population > s.housing ||
      !map(
        s.workers,
        campJobs.map((j) => j.id),
        count,
      ) ||
      !(
        campJobs.reduce((n, j) => n + s.workers[j.id], s.free) <= s.population
      ) ||
      !num(s.foodNet) ||
      ![s.generation, s.draw, s.short].every(positive) ||
      !map(s.stock, resources, positive) ||
      !map(s.capacity, resources, positive) ||
      !map(s.rates, resources, num) ||
      !map(s.gaps, resources, positive) ||
      !map(s.targets, products, count) ||
      !map(s.running, products, count) ||
      typeof s.paused !== 'boolean' ||
      !Array.isArray(s.queue) ||
      s.queue.length > queueLimit ||
      !s.queue.every((p) => products.includes(p)) ||
      !Array.isArray(s.waits) ||
      s.waits.length > products.length ||
      !s.waits.every(
        (w) =>
          w &&
          products.includes(w.product) &&
          ['hands', 'robots', 'storage', 'input', 'reserve'].includes(
            w.block,
          ) &&
          (w.block === 'input'
            ? !!w.input && resources.includes(w.input)
            : w.input === undefined),
      ) ||
      (s.goal !== undefined && !validObjective(s.goal))
    )
      return false;
    previous = s.at;
  }
  previous = -1;
  for (const d of x.deliveries as Delivery[]) {
    if (
      !d ||
      !positive(d.at) ||
      d.at > now ||
      d.at < previous ||
      !products.includes(d.product) ||
      ![1, 5, 25].includes(d.batches) ||
      !positive(d.seconds) ||
      d.seconds > d.at ||
      (d.assisted !== undefined && d.assisted !== true) ||
      typeof d.robotic !== 'boolean' ||
      !count(d.power) ||
      !count(d.mechanical)
    )
      return false;
    previous = d.at;
  }
  return true;
}

export type Signal =
  'food' | 'power' | 'wood' | 'housing' | 'knowledge' | 'queue' | Wait;
export function signals(s: Sample): Signal[] {
  const found: Signal[] = [];
  if (s.foodNet < -1e-9) found.push('food');
  if (s.short > 1e-9) found.push('power');
  if ((s.rates.wood ?? 0) < -1e-9) found.push('wood');
  found.push(...s.waits);
  // Follow the outstanding chain upstream. A delivered or paid batch was
  // already credited by the objective planner.
  const unplanned = Object.keys(s.gaps)
    .reverse()
    .find((k) => {
      const p = k as Product;
      return (
        products.includes(p) &&
        (s.targets[p] ?? 0) <= (s.stock[p] ?? 0) &&
        s.running[p] === undefined &&
        !s.queue.includes(p)
      );
    });
  if (unplanned) found.push({ product: unplanned as Product, block: 'goal' });

  if (s.paused && s.queue.length) found.push('queue');
  if (s.gaps.knowledge && (s.rates.knowledge ?? 0) <= 0)
    found.push('knowledge');
  if (s.housing === s.population && s.foodNet >= 0) found.push('housing');
  return found;
}
export function observations(samples: Sample[], live: Sample) {
  const results = new Map<
    string,
    {
      signal: Signal;
      hits: number;
      runs: number;
      last: number;
      current: boolean;
    }
  >();
  const key = (a: Signal) =>
    typeof a === 'string' ? a : [a.product, a.block, a.input].join('/');
  for (const [index, s] of [...samples, live].entries()) {
    for (const signal of signals(s)) {
      const id = key(signal);
      const row = results.get(id) ?? {
        signal,
        hits: 0,
        runs: 0,
        last: -2,
        current: false,
      };
      if (index === samples.length) row.current = true;
      else {
        if (index > row.last + 1) row.runs++;
        row.last = index;
        row.hits++;
      }
      results.set(id, row);
    }
  }
  return [...results.values()]
    .filter((r) => r.current || r.hits >= 2)
    .sort(
      (a, b) =>
        Number(b.current) - Number(a.current) ||
        b.runs - a.runs ||
        b.hits - a.hits,
    );
}
