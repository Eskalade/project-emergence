import type { HumanCamp } from './campaign';
import {
  activeOrders,
  laneJob,
  sectorFor,
  sectorIds,
  type Sector,
} from './lines';
import { products, recipes, type Product } from '../content/manufacturing';
import { routes, destination, type Partner } from '../content/trade';
import { missions, missionIds, type Mission } from './orbit';
import { discoveries } from '../content/settlement';

export const paths = {
  maritime: [
    'River League',
    'First landing',
    'Three ports',
    'Unload barges at different destinations',
    1,
    3,
  ],
  industrial: [
    'Foundry Cities',
    'Workshop district',
    'City of trades',
    'Deliver distinct products with human crews',
    2,
    6,
  ],
  scholarly: [
    'Republic of Letters',
    'School of thought',
    'Living library',
    'Research discoveries with Study staffed',
    3,
    10,
  ],
  stewardship: [
    'Forest Keepers',
    'Second spring',
    'Managed woods',
    'Finish regrowth after a harvest with food in store',
    1,
    3,
  ],
  automated: [
    'Clockwork Commonwealth',
    'Night shift',
    'Machine network',
    'Deliver distinct products with robots',
    1,
    3,
  ],
  orbital: [
    'Orbital Union',
    'First signal',
    'Beyond the sky',
    'Complete space missions',
    1,
    4,
  ],
} as const;
export type Path = keyof typeof paths;
export const pathsList = Object.keys(paths) as Path[];
export const incidents = {
  shortage: 'Grid demand exceeded supply',
  restored: 'Grid shortfall cleared',
  blocked: 'Artisan delegation stopped before dispatch',
  expired: 'Artisan mandate expired',
  reached: 'Artisan stock goal reached',
  waiting: 'Barge waiting for storage',
  landed: 'Delayed cargo unloaded',
  miss: 'Largest Council food forecast error',
};
type Incident = keyof typeof incidents;
interface Moment {
  at: number;
  population: number;
}
interface Deed extends Moment {
  id: string;
}
interface Note extends Moment {
  stock?: { product: Product; target: number };
  food: number;
  value: number;
}
export const practices = {
  pilots: 'River pilots',
  grove: 'Seed bank',
  crew: 'Master templates',
  robots: 'Saved tooling',
  power: 'Black start',
  pantry: 'Preserving rota',
};
export type Practice = keyof typeof practices;
export interface Heritage {
  decision?: { at: number; practice: Practice; gain: number };
  version: 1;
  deeds: Partial<Record<Path, Deed[]>>;
  notes: Partial<Record<Incident, Note>>;
  crafts?: Product[];
  reviewed?: true;
  spent: number;
  pinned?: Path;
}
function memory(c: HumanCamp): Heritage {
  return c.heritage ?? { version: 1, deeds: {}, notes: {}, spent: 0 };
}
function moment(c: HumanCamp) {
  return { at: c.simulationSeconds, population: c.resources.population };
}
export function progress(h: Heritage | undefined, p: Path) {
  return h?.deeds[p]?.length ?? 0;
}
export function credits(h?: Heritage) {
  return (
    pathsList.filter((p) => progress(h, p) === paths[p][5]).length -
    (h?.spent ?? 0)
  );
}
export function honours(h?: Heritage) {
  return pathsList
    .flatMap((p) =>
      [1, 2].flatMap((level) => {
        const spec = paths[p],
          deed = h?.deeds[p]?.[level === 1 ? spec[4] - 1 : spec[5] - 1];
        return deed
          ? [{ ...deed, p, name: level === 1 ? spec[1] : spec[2] }]
          : [];
      }),
    )
    .sort((a, b) => a.at - b.at);
}
export function evidence(p: Path, id: string) {
  switch (p) {
    case 'industrial':
    case 'automated':
      return products.includes(id as Product)
        ? recipes[id as Product].name
        : undefined;
    case 'maritime':
      return Object.hasOwn(routes, id) ? routes[id as Partner].name : undefined;
    case 'scholarly':
      return discoveries.find((d) => d.id === id)?.name;
    case 'orbital':
      return missionIds.includes(id as Mission)
        ? missions[id as Mission].name
        : undefined;
    case 'stewardship':
      return id === 'regrowth' ? 'Woodland recovered' : undefined;
  }
}
export function follow(c: HumanCamp, p: Path) {
  const h = memory(c);
  if (!pathsList.includes(p) || progress(h, p) >= paths[p][5]) return c;
  const heritage: Heritage = { ...h, pinned: p };
  if (h.pinned === p) delete heritage.pinned;
  return { ...c, heritage };
}
const distinct = (p: Path) => p !== 'orbital' && p !== 'stewardship';
export function mark(
  c: HumanCamp,
  p: Path,
  id: string,
  when = moment(c),
): HumanCamp {
  const h = memory(c),
    old = h.deeds[p] ?? [],
    spec = paths[p];
  if (
    old.length >= spec[5] ||
    !evidence(p, id) ||
    (distinct(p) && old.some((d) => d.id === id))
  )
    return c;
  const list = [...old, { ...when, id }];
  const heritage = { ...h, deeds: { ...h.deeds, [p]: list } };
  const mastered = list.length === spec[5];
  if (mastered && h.pinned === p) delete heritage.pinned;
  if (!mastered && list.length !== spec[4]) return { ...c, heritage };
  if (when.at < c.simulationSeconds) return { ...c, heritage };
  const message =
    spec[0] +
    ' · ' +
    (mastered ? spec[2] + ' · Tradition switch earned' : spec[1]);
  return {
    ...c,
    heritage,
    history: [
      ...(c.history ?? []),
      { message, time: c.simulationSeconds, kind: 'milestone' as const },
    ].slice(-60),
  };
}
export function archive(
  c: HumanCamp,
  key: Incident,
  value = 0,
  stock?: Note['stock'],
): HumanCamp {
  const h = memory(c),
    prev = h.notes[key],
    food = c.resources.food;
  if (
    prev &&
    (key !== 'miss' ||
      Math.abs(prev.food - prev.value) >= Math.abs(food - value))
  )
    return c;
  return {
    ...c,
    heritage: {
      ...h,
      notes: {
        ...h.notes,
        [key]: { ...moment(c), food, value, ...(stock ? { stock } : {}) },
      },
    },
  };
}
export function observeHeritage(
  before: HumanCamp,
  c: HumanCamp,
  short: number,
) {
  if (!before.settlementProgress?.villageEstablished) return c;
  c = reviewStudies(c);
  if (before.barge) {
    if (
      !c.barge ||
      (before.barge.version === 3 &&
        c.barge.version === 3 &&
        before.barge.tripsLeft > c.barge.tripsLeft)
    ) {
      c = mark(c, 'maritime', destination(before.barge));
      if (c.heritage?.notes.waiting)
        c = archive(c, 'landed', before.barge.loads);
    } else if (c.barge.remainingMs === 0)
      c = archive(c, 'waiting', c.barge.loads);
  }
  if (before.woodland?.stored && !c.woodland && c.resources.food > 0)
    c = mark(c, 'stewardship', 'regrowth');
  if (before.orbit?.flight && !c.orbit?.flight)
    c = mark(c, 'orbital', before.orbit.flight.id);
  for (const j of activeOrders(before)) {
    if (laneJob(c, j.product)) continue;
    c = mark(c, j.robotic ? 'automated' : 'industrial', j.product);
    const sector = sectorFor(j.product),
      h = memory(c),
      crafts = h.crafts ?? [];
    if (
      before.parallel?.[sector] === j &&
      !crafts.some((id) => sectorFor(id) === sector)
    )
      c = { ...c, heritage: { ...h, crafts: [...crafts, j.product] } };
  }
  if (short > 1e-8 && !c.heritage?.notes.shortage)
    c = archive(c, 'shortage', short);
  if (short <= 1e-8 && c.heritage?.notes.shortage && !c.heritage.notes.restored)
    c = archive(c, 'restored');
  return c;
}
export function validHeritage(value: unknown, now: number) {
  const h = value as Heritage;
  const map = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
  const valid = (m: Moment) =>
    map(m) &&
    Number.isFinite(m.at) &&
    m.at >= 0 &&
    m.at <= now &&
    Number.isSafeInteger(m.population) &&
    m.population >= 1;
  const amount = (x: number) => Number.isFinite(x) && x >= 0;
  if (
    !map(h) ||
    h.version !== 1 ||
    (h.decision !== undefined &&
      (!map(h.decision) ||
        !amount(h.decision.at) ||
        h.decision.at > now ||
        typeof h.decision.practice !== 'string' ||
        !Object.hasOwn(practices, h.decision.practice) ||
        !amount(h.decision.gain) ||
        h.decision.gain <= 0 ||
        h.decision.gain > 24)) ||
    (h.reviewed !== undefined && h.reviewed !== true) ||
    (h.crafts !== undefined &&
      (!Array.isArray(h.crafts) ||
        h.crafts.length > sectorIds.length ||
        !h.crafts.every((id) => products.includes(id)) ||
        new Set(h.crafts.map(sectorFor)).size !== h.crafts.length)) ||
    !map(h.deeds) ||
    !map(h.notes)
  )
    return false;
  for (const [key, list] of Object.entries(h.deeds)) {
    const p = key as Path;
    if (
      !pathsList.includes(p) ||
      !Array.isArray(list) ||
      !list.length ||
      list.length > paths[p][5] ||
      !list.every(
        (d, i) =>
          valid(d) &&
          typeof d.id === 'string' &&
          !!evidence(p, d.id) &&
          (!i || list[i - 1]!.at <= d.at),
      ) ||
      (distinct(p) && new Set(list.map((d) => d.id)).size !== list.length)
    )
      return false;
  }
  return (
    Object.entries(h.notes).every(
      ([k, n]) =>
        Object.hasOwn(incidents, k) &&
        valid(n) &&
        amount(n.food) &&
        amount(n.value) &&
        (n.stock === undefined ||
          (map(n.stock) &&
            products.includes(n.stock.product) &&
            Number.isSafeInteger(n.stock.target) &&
            n.stock.target > 0)),
    ) &&
    Number.isSafeInteger(h.spent) &&
    h.spent >= 0 &&
    credits(h) >= 0 &&
    (h.pinned === undefined ||
      (pathsList.includes(h.pinned) &&
        progress(h, h.pinned) < paths[h.pinned][5]))
  );
}

export function reviewStudies(c: HumanCamp) {
  if (!c.heritage?.reviewed) {
    for (const [id, r] of Object.entries(
      c.heritage?.deeds.scholarly ? {} : (c.discoveryRecord ?? {}),
    ).sort((a, b) => a[1].time - b[1].time)) {
      if (r.jobs.studying && r.time <= c.simulationSeconds && r.population >= 1)
        c = mark(c, 'scholarly', id, { at: r.time, population: r.population });
    }
    c = { ...c, heritage: { ...memory(c), reviewed: true } };
  }
  return c;
}

const guilds: Record<Sector, string> = {
  timber: 'Millers',
  precision: 'Machinists',
  metallurgy: 'Smiths',
  education: 'Printers',
  electronics: 'Chipmakers',
  aerospace: 'Rocket builders',
};
export function signature(h?: Heritage) {
  const crafts = h?.crafts;
  if (!crafts?.length) return '';
  if (crafts.length === sectorIds.length) return 'Six Guilds';
  return crafts
    .slice(0, 2)
    .map((id) => guilds[sectorFor(id)])
    .join(' & ');
}
