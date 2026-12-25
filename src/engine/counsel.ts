import type { HumanCamp } from './campaign';
import { paths, practices, type Practice } from './heritage';
import { activeOrders, setOrder } from './lines';
import { destination, routes } from '../content/trade';
import { orderTerms, recipes } from '../content/manufacturing';
import {
  campCapacity,
  campStock,
  manufacturingCrew,
  campSupply,
  preservingPreview,
  workshopSpeed,
} from './settlement';

export const interval = 90;
export function remaining(c: HumanCamp) {
  const d = c.heritage?.decision;
  return d ? Math.max(0, Math.ceil(d.at + interval - c.simulationSeconds)) : 0;
}
export function effect(p: Practice, n: number) {
  const amount = Number(n.toFixed(2));
  switch (p) {
    case 'power':
      return '1 Briquette → ' + amount + ' Electricity';
    case 'grove':
      return '−' + amount + 's regrowth';
    case 'pilots':
      return '−' + amount + 's travel';
    default:
      return '−' + amount + ' work';
  }
}
interface Option {
  key: string;
  practice: Practice;
  source: string;
  at: number;
  gain: number;
  estimate?: string;
  apply: () => HumanCamp;
}
function estimate(left: number, gain: number, speed: number) {
  const seconds = (n: number) => Math.ceil((n * 4) / speed) / 4;
  return seconds(left) + 's → ' + seconds(left - gain) + 's at current speed';
}
function choices(c: HumanCamp) {
  const options: Option[] = [];
  const h = c.heritage;
  if (!h || !c.settlementProgress?.villageEstablished) return options;
  const { deeds, notes } = h;
  const b = c.barge;
  if (b) {
    const port = destination(b),
      route = routes[port],
      past = deeds.maritime?.find((d) => d.id === port);
    if (
      past &&
      b.remainingMs >= 4000 &&
      campCapacity(c)[route.output] - campStock(c, route.output) >=
        route.yield * b.loads
    ) {
      const gain = Math.min(
        notes.landed ? 24 : 16,
        Math.floor(b.remainingMs / 2000),
      );
      options.push({
        practice: 'pilots',
        key: 'port-' + port,
        source:
          route.name +
          (notes.landed
            ? ' · Fleet recovered delayed cargo'
            : ' · Previous landing'),
        at: notes.landed?.at ?? past.at,
        gain,
        apply: () => ({
          ...c,
          barge: { ...b, remainingMs: b.remainingMs - gain * 1000 },
        }),
      });
    }
  }
  const stand = c.woodland,
    first = deeds.stewardship?.[0];
  if (first && stand?.stored && stand.regrowLeft >= 4) {
    const gain = Math.min(
      deeds.stewardship?.length === paths.stewardship[5] ? 24 : 12,
      Math.floor(stand.regrowLeft / 2),
    );
    options.push({
      practice: 'grove',
      key: 'grove',
      source: 'Woodland recovered with food',
      at: first.at,
      gain,
      apply: () => ({
        ...c,
        woodland: { ...stand, regrowLeft: stand.regrowLeft - gain },
      }),
    });
  }
  for (const j of activeOrders(c)) {
    const p = j.product;
    const past = deeds[j.robotic ? 'automated' : 'industrial']?.find(
      (d) => d.id === p,
    );
    const delivery = c.memory?.deliveries.findLast(
      (d) => d.product === p && d.robotic === !!j.robotic,
    );
    const at = past?.at ?? delivery?.at;
    if (at === undefined || j.workLeft < 4) continue;
    const supply = campSupply(c);
    const speed =
      manufacturingCrew(c, j) *
      supply.fulfillment *
      workshopSpeed(c, j.batches, supply.grid.sent.industry, p);
    if (speed <= 0) continue;
    if (
      campCapacity(c)[p] - campStock(c, p) <
      orderTerms(p, j.batches, j.powered).output
    )
      continue;
    const retry = [notes.blocked, notes.expired].find(
      (n) => n?.stock?.product === p,
    );
    const gain = Math.min(retry ? 18 : 12, Math.floor(j.workLeft / 2));
    options.push({
      practice: j.robotic ? 'robots' : 'crew',
      key: (j.robotic ? 'robot-' : 'crew-') + p,
      source:
        recipes[p].name +
        (retry ? ' · Failed mandate' : ' · Previous delivery'),
      at: retry?.at ?? at,
      estimate: estimate(j.workLeft, gain, speed),
      gain,
      apply: () =>
        setOrder(c, p, { ...j, assisted: true, workLeft: j.workLeft - gain }),
    });
  }
  const job = c.preserving;
  if (
    notes.miss &&
    job &&
    preservingPreview(c, job.batches).crew > 0 &&
    campSupply(c).fulfillment > 0 &&
    job.workLeft >= 4 &&
    campCapacity(c).preserved - campStock(c, 'preserved') >= job.output
  ) {
    const gain = Math.min(12, Math.floor(job.workLeft / 2));
    options.push({
      practice: 'pantry',
      estimate: estimate(
        job.workLeft,
        gain,
        preservingPreview(c, job.batches).crew * campSupply(c).fulfillment,
      ),
      key: 'pantry',
      source:
        'Food forecast missed by ' +
        Math.abs(notes.miss.food - notes.miss.value).toFixed(2),
      at: notes.miss.at,
      gain,
      apply: () => ({
        ...c,
        preserving: { ...job, workLeft: job.workLeft - gain },
      }),
    });
  }
  if (
    notes.shortage &&
    c.buildings['human.aux_generator'] &&
    campStock(c, 'briquettes') >= 1 &&
    campCapacity(c).electricalPower - campStock(c, 'electricalPower') >= 10
  ) {
    options.push({
      practice: 'power',
      key: 'power',
      source: 'Grid shortfall · ' + notes.shortage.value.toFixed(2),
      at: notes.shortage.at,
      gain: 10,
      apply: () => ({
        ...c,
        resources: {
          ...c.resources,
          briquettes: campStock(c, 'briquettes') - 1,
          electricalPower: campStock(c, 'electricalPower') + 10,
        },
      }),
    });
  }
  return options;
}
export function counsel(c: HumanCamp) {
  return choices(c).map(({ practice, key, gain, source, at, estimate }) => ({
    practice,
    key,
    gain,
    source,
    estimate,
    at,
  }));
}
export function convene(c: HumanCamp, key: string): HumanCamp {
  if (!c.heritage || remaining(c)) return c;
  const option = choices(c).find((o) => o.key === key);
  if (!option) return c;
  const { practice, gain, source } = option;
  const at = c.simulationSeconds;
  return {
    ...option.apply(),
    heritage: { ...c.heritage, decision: { at, practice, gain } },
    history: [
      ...(c.history ?? []),
      {
        kind: 'milestone' as const,
        time: at,
        message:
          practices[practice] + ' · ' + source + ' · ' + effect(practice, gain),
      },
    ].slice(-60),
  };
}
