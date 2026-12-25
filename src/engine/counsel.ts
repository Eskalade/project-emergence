import { councilFocus, type HumanCamp } from './campaign';
import { paths, practices, type Practice } from './heritage';
import { activeOrders, setOrder, laneJob } from './lines';
import { destination, routes } from '../content/trade';
import { orderTerms, recipes } from '../content/manufacturing';
import {
  campCapacity,
  campStock,
  manufacturingCrew,
  campSupply,
  preservingPreview,
  workshopSpeed,
  stockPlan,
  manufacturingPreview,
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
  subject?: string;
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
        subject: route.name,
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
      subject: recipes[p].name,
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
  return choices(c).map(
    ({ practice, key, gain, source, at, estimate, subject }) => ({
      label: subject ?? practices[practice],
      practice,
      key,
      gain,
      source,
      estimate,
      at,
    }),
  );
}
export interface Focus {
  key: string;
  name: string;
  label: string;
  minimum: number;
  batches: number;
  count: number;
  gaps: number[];
}
export function stopFocus(c: HumanCamp) {
  if (!c[councilFocus]) return c;
  const next = { ...c };
  delete next[councilFocus];
  return next;
}
function size(c: HumanCamp, key: string) {
  if (key.startsWith('port-'))
    return c.barge && key === 'port-' + destination(c.barge)
      ? c.barge.loads
      : 0;
  if (key === 'grove') return c.woodland?.harvest ?? 0;
  if (key === 'pantry') return c.preserving?.batches ?? 0;
  return (
    activeOrders(c).find(
      (j) => key === (j.robotic ? 'robot-' : 'crew-') + j.product,
    )?.batches ?? 0
  );
}
export function applyFocus(c: HumanCamp) {
  const f = c[councilFocus];
  if (!f || remaining(c) || size(c, f.key) < f.batches) return c;
  const option = choices(c).find((o) => o.key === f.key);
  if (!option || option.practice === 'power' || option.gain < f.minimum)
    return c;
  // A redirect is permission only. Count intervals between actual uses of this focus.
  const last = c.heritage?.decision;
  const gaps =
    f.count && last ? [...f.gaps, c.simulationSeconds - last.at].slice(-3) : [];
  return decide(c, option, { ...f, count: f.count + 1, gaps });
}
export function convene(c: HumanCamp, key: string, repeat = false): HumanCamp {
  if (!c.heritage || remaining(c)) return c;
  const option = choices(c).find((o) => o.key === key);
  if (!option || (repeat && option.practice === 'power')) return c;
  return decide(c, option, repeat ? makeFocus(c, option, 1) : undefined);
}
function makeFocus(c: HumanCamp, o: Option, count: number): Focus {
  return {
    key: o.key,
    name: practices[o.practice] + (o.subject ? ' · ' + o.subject : ''),
    label: o.subject ?? practices[o.practice],
    minimum: o.gain,
    batches: size(c, o.key),
    gaps: [],
    count,
  };
}
// Redirect consent only. Never execute a decision from a stale recovery control.
export function redirect(c: HumanCamp, key: string): HumanCamp {
  const f = c[councilFocus];
  if (!f || !remaining(c) || f.key === key) return c;
  const option = choices(c).find((o) => o.key === key);
  if (!option || option.practice === 'power') return c;
  return { ...c, [councilFocus]: makeFocus(c, option, 0) };
}
const grace = 45;
const maxGap = 240;
// Keep routine pauses quiet. An abandoned line cannot teach an unlimited delay.
function productionWait(c: HumanCamp, f: Focus, elapsed: number) {
  const robotic = f.key.startsWith('robot-');
  const queue = c.workshop?.queue.find(
    (j) => !robotic && 'crew-' + j.product === f.key && j.batches >= f.batches,
  );
  const rule = c.workshop?.rules.find(
    (r) =>
      !!r.robotic === robotic &&
      (robotic ? 'robot-' : 'crew-') + r.product === f.key,
  );
  if (!queue && rule && campStock(c, rule.product) >= rule.target) return;
  if ((queue || rule) && c.workshop?.paused) return 'Workshop paused';
  if (queue) {
    if (!laneJob(c, queue.product)) {
      const reason = manufacturingPreview(
        c,
        queue.product,
        queue.batches,
        queue.powered,
      ).reason;
      if (reason) return 'Queue · ' + reason;
    }
    return elapsed >= maxGap ? 'Check the production queue' : undefined;
  }
  if (rule) {
    if (!laneJob(c, rule.product)) {
      const plan = stockPlan(c, rule);
      if (plan.reason) return 'Target · ' + plan.reason;
      if (plan.batches < f.batches) return 'Target needs a smaller batch';
    }
    return elapsed >= maxGap ? 'Check the stock target' : undefined;
  }
  const recent = f.gaps.filter((n) => n <= maxGap);
  if (recent.length && elapsed < Math.min(maxGap, Math.max(...recent) + 20))
    return;
  return robotic ? 'No matching robot order' : 'No matching crew order';
}
export function idleReason(c: HumanCamp, options = counsel(c)) {
  const f = c[councilFocus],
    last = c.heritage?.decision;
  if (!f || !last || c.simulationSeconds - last.at < interval + grace) return;
  const n = size(c, f.key);
  if (!n) {
    if (f.key.startsWith('port-'))
      return c.barge ? 'Barge on another route' : 'No voyage underway';
    if (f.key === 'grove') return 'No woodland recovering';
    if (f.key === 'pantry') return 'No food being preserved';
    return productionWait(c, f, c.simulationSeconds - last.at);
  }
  if (n < f.batches) return 'Size ' + n + ' below ' + f.batches;
  const o = options.find((o) => o.key === f.key);
  const job = activeOrders(c).find(
    (j) => f.key === (j.robotic ? 'robot-' : 'crew-') + j.product,
  );
  if (!o) {
    if (
      job &&
      campCapacity(c)[job.product] - campStock(c, job.product) <
        orderTerms(job.product, job.batches, job.powered).output
    )
      return 'Output storage full';
    if (job && (!manufacturingCrew(c, job) || !campSupply(c).fulfillment))
      return 'Production stalled';
    if (job?.assisted && job.workLeft > 0) return;
    if (f.key.startsWith('port-') && c.barge) {
      const route = routes[destination(c.barge)];
      if (
        campCapacity(c)[route.output] - campStock(c, route.output) <
        route.yield * c.barge.loads
      )
        return 'Cargo needs storage';
    }
    return 'Waiting for eligible work';
  }
  if (job?.assisted) return;
  if (o.gain < f.minimum) return 'Saving ' + o.gain + ' below ' + f.minimum;
}
function decide(c: HumanCamp, option: Option, focus?: Focus): HumanCamp {
  if (!c.heritage) return c;
  const { practice, gain, source } = option;
  const at = c.simulationSeconds;
  return {
    ...stopFocus(option.apply()),
    ...(focus ? { [councilFocus]: focus } : {}),
    heritage: { ...c.heritage, decision: { at, practice, gain } },
    ...(focus && focus.count > 1
      ? {}
      : {
          history: [
            ...(c.history ?? []),
            {
              kind: 'milestone' as const,
              time: at,
              message:
                practices[practice] +
                ' · ' +
                source +
                ' · ' +
                effect(practice, gain),
            },
          ].slice(-60),
        }),
  };
}
