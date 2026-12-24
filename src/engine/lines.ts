import type { HumanCamp } from './campaign';
import type { Product, ManufacturingOrder } from '../content/manufacturing';

export const sectors = {
  metallurgy: ['iron', 'steel', 'rails'],
  timber: ['lumber', 'paper', 'briquettes'],
  precision: ['parts', 'bearings', 'motors', 'instruments', 'relays'],
  education: ['books', 'designs'],
  electronics: ['circuits', 'processors'],
  aerospace: ['boosters', 'payloads'],
} as const satisfies Record<string, readonly Product[]>;
export type Sector = keyof typeof sectors;
export const sectorIds = Object.keys(sectors) as Sector[];
export function sectorFor(p: Product) {
  return sectorIds.find((s) => (sectors[s] as readonly Product[]).includes(p))!;
}
export const site = (s: Sector) => `human.${s}_line` as const;
export function lane(c: HumanCamp, p: Product) {
  const s = sectorFor(p);
  return c.buildings[site(s)] ? s : 'shared';
}
export function activeOrders(c: HumanCamp) {
  const list = c.manufacturing ? [c.manufacturing] : [];
  if (c.parallel)
    for (const s of sectorIds) {
      const j = c.parallel[s];
      if (j) list.push(j);
    }
  return list;
}
export function laneJob(c: HumanCamp, p: Product) {
  const s = lane(c, p);
  if (
    s === 'shared' ||
    (c.manufacturing && sectorFor(c.manufacturing.product) === s)
  )
    return c.manufacturing;
  return c.parallel?.[s];
}
export function setOrder(c: HumanCamp, p: Product, j?: ManufacturingOrder) {
  const next = { ...c };
  const s = lane(c, p);
  if (s === 'shared' || c.manufacturing?.product === p) {
    if (j) next.manufacturing = j;
    else delete next.manufacturing;
  } else {
    next.parallel = { ...c.parallel };
    if (j) next.parallel[s] = j;
    else delete next.parallel[s];
    if (!Object.keys(next.parallel).length) delete next.parallel;
  }
  return next;
}
