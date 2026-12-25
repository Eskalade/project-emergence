import { archive } from './heritage';
import { mandate, type HumanCamp } from './campaign';
import { activeOrders } from './lines';
import {
  controls,
  evaluate,
  guildWorld,
  horizon,
  legal,
  type Move,
  type Report,
} from './guild';
import { campStock, startManufacturing } from './settlement';
import { orderTerms, recipes } from '../content/manufacturing';

export interface Mandate {
  name: string;
  goal: Extract<NonNullable<HumanCamp['objective']>, { kind: 'stock' }>;
  remaining: Move[];
  until: number;
}
export function budget(path: Move[]) {
  const totals = new Map<string, number>();
  for (const m of path) {
    for (const [key, n] of orderTerms(
      m.product,
      m.batches,
      m.powered,
      m.robotic,
    ).cost)
      totals.set(key, (totals.get(key) ?? 0) + n);
  }
  return [...totals.entries()];
}
function without(c: HumanCamp) {
  const next = { ...c };
  delete next[mandate];
  return next;
}
function stop(
  c: HumanCamp,
  message: string,
  outcome?: 'expired' | 'blocked' | 'reached',
): HumanCamp {
  const goal = c[mandate]?.goal;
  if (outcome && goal)
    c = archive(c, outcome, campStock(c, goal.id), {
      product: goal.id,
      target: goal.target,
    });
  const entry = {
    time: c.simulationSeconds,
    kind: 'construction' as const,
    message,
  };
  return { ...without(c), history: [...(c.history ?? []), entry].slice(-60) };
}
export function takeOver(c: HumanCamp) {
  return c[mandate]
    ? stop(c, 'Manual control restored. Paid work continues.')
    : c;
}
function sameMove(a: Move, b: Move) {
  return (
    a.product === b.product &&
    a.powered === b.powered &&
    a.robotic === b.robotic &&
    a.batches === b.batches
  );
}
// Only a fixed controller can supply a live order. Rebuild it from today's
// economy and reject any drift from the exact reviewed quantities and modes.
export function delegate(c: HumanCamp, report: Report): HumanCamp {
  const goal = c.objective;
  if (
    c[mandate] ||
    goal?.kind !== 'stock' ||
    report.objective?.kind !== 'stock' ||
    goal.id !== report.objective.id ||
    goal.target !== report.objective.target ||
    !report.fixedReady ||
    c.simulationSeconds - report.at >= horizon ||
    report.at > c.simulationSeconds
  )
    return c;
  const world = guildWorld(c);
  const policy = report.winner;
  if (!world || !controls.includes(policy) || policy === 'Untrained') return c;
  const fixed = evaluate(world, policy);
  if (
    !fixed.done ||
    !fixed.first ||
    fixed.path.length !== report.fixedPath.length ||
    !fixed.path.every((m, i) => sameMove(m, report.fixedPath[i]!))
  )
    return c;
  return {
    ...c,
    [mandate]: {
      goal,
      name: policy + ' · ' + recipes[goal.id].name,
      remaining: fixed.path,
      until: c.simulationSeconds + horizon,
    },
  };
}
export function dispatchMandate(c: HumanCamp): HumanCamp {
  const grant = c[mandate];
  if (!grant) return c;
  const { goal, remaining, until } = grant;
  if (
    c.workshop?.paused ||
    c.workshop?.queue.length ||
    c.objective?.kind !== 'stock' ||
    goal.id !== c.objective.id ||
    goal.target !== c.objective.target
  )
    return takeOver(c);
  if (c.simulationSeconds >= until)
    return stop(c, 'Delegation expired. Paid work continues.', 'expired');
  if (campStock(c, goal.id) >= goal.target)
    return stop(c, 'Stock goal reached. Delegation ended.', 'reached');
  if (activeOrders(c).length) return c;
  const m = remaining[0];
  if (!m) return stop(c, 'Reviewed orders finished. Delegation ended.');
  const world = guildWorld(c);
  const rule = c.workshop?.rules.find((r) => r.product === m.product);
  if (
    !world ||
    !!rule?.robotic !== m.robotic ||
    !legal(world, m.product, m.batches, m.powered)
  )
    return stop(
      c,
      'Delegation stopped. Check inputs, staff, storage and reserves.',
      'blocked',
    );
  const base = without(c);
  const next = startManufacturing(
    base,
    m.product,
    m.batches,
    m.powered,
    m.robotic,
  );
  if (next === base)
    return stop(c, 'Delegation stopped. Order unavailable.', 'blocked');
  return { ...next, [mandate]: { ...grant, remaining: remaining.slice(1) } };
}
