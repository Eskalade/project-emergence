import { objectivePlan } from './objectivePlan';
import { destination, routes, type Partner } from '../content/trade';
import type { HumanCamp } from './campaign';
import { economicSample, tradePreview } from './settlement';
import { sampleSeconds, type Sample } from './memory';

export type Quote = {
  partner: Partner;
  seconds: number;
  cargo: number;
  cost: number;
  reserve: number;
  fuel?: number;
};
export const partners = Object.keys(routes) as Partner[];
function need(s: Sample, q: Quote) {
  const id = routes[q.partner].output;
  const gap = Math.max(
    s.gaps[id] ?? 0,
    ((id !== 'charcoal' && s.targets[id]) || 0) - (s.stock[id] ?? 0),
    s.waits.some((w) => w.input === id) ? q.cargo : 0,
  );
  return Math.min(1, gap / q.cargo);
}
function eligible(s: Sample, q: Quote) {
  const { input, output } = routes[q.partner];
  if ((q.fuel ?? 0) > (s.stock.briquettes ?? 0)) return false;
  const left = (s.stock[input] ?? 0) - q.cost;
  return (
    left >= q.reserve &&
    (input !== 'food' ||
      left + Math.min(0, s.foodNet) * q.seconds >= q.reserve) &&
    (s.capacity[output] ?? 0) - (s.stock[output] ?? 0) >= q.cargo &&
    left >= (s.gaps[input] ?? 0)
  );
}
export function outcome(s: Sample, next: Sample, q?: Quote) {
  if (!q) return { reward: 0, waste: 0 };
  const { input, output } = routes[q.partner];
  const space = (next.capacity[output] ?? 0) - (next.stock[output] ?? 0);
  const waste = space < q.cargo ? 1 : 0;
  const direct = next.goal?.kind === 'stock' && next.goal.id === output;
  const useful = waste ? 0 : need(next, q) * (direct ? 2 : 1);
  const reward =
    useful -
    (q.fuel ?? 0) * 0.05 -
    (0.25 * q.cost) / Math.max(1, s.stock[input] ?? 0) -
    q.seconds / 240 -
    waste;
  return { reward, waste };
}
// Replay a single arm at each historical decision. Only reveal its payoff
// once the quoted transit time has elapsed in the observed history.
export function market(history: Sample[], now: Sample, quotes: Quote[]) {
  const table = new Map<string, { n: number; sum: number }>();
  const pending: { at: number; from: Sample; quote: Quote; key: string }[] = [];
  const key = (s: Sample, q: Quote) =>
    q.partner +
    '/' +
    (need(s, q) > 0 ? 'short' : 'clear') +
    '/' +
    (s.foodNet < 0 ? 'drain' : 'stable');
  function settle(s: Sample) {
    for (let i = pending.length - 1; i >= 0; i--) {
      const p = pending[i]!;
      if (p.at > s.at) continue;
      pending.splice(i, 1);
      if (s.at - p.at >= sampleSeconds) continue;
      const row = table.get(p.key) ?? { sum: 0, n: 0 };
      row.n++;
      row.sum += outcome(p.from, s, p.quote).reward;
      table.set(p.key, row);
    }
  }
  for (const s of history) {
    if (s.at >= now.at) continue;
    settle(s);
    let top = -Infinity,
      pick: Quote | undefined;
    for (const q of quotes) {
      if (!eligible(s, q)) continue;
      const k = key(s, q),
        r = table.get(k);
      const n = (r?.n ?? 0) + pending.filter((p) => p.key === k).length;
      const u =
        (r ? r.sum / r.n : 0) +
        Math.sqrt((2 * Math.log(history.length + 1)) / (n + 1));
      if (u > top) {
        top = u;
        pick = q;
      }
    }
    if (pick)
      pending.push({
        at: s.at + pick.seconds,
        from: s,
        quote: pick,
        key: key(s, pick),
      });
  }
  settle(now);
  const ranked = quotes
    .filter((q) => eligible(now, q))
    .map((q) => {
      const row = table.get(key(now, q));
      const n = row?.n ?? 0;
      const immediate = outcome(now, now, q).reward;
      return {
        ...q,
        n,
        immediate,
        needed: need(now, q) > 0,
        score: ((row?.sum ?? 0) + 2 * immediate) / (n + 2),
      };
    });
  const fixed = [...ranked].sort((a, b) => b.immediate - a.immediate)[0];
  ranked.sort((a, b) => b.score - a.score);
  const best = ranked.find((r) => need(now, r) > 0);
  return {
    ranked,
    choice: best && best.score > 0 ? best : undefined,
    fixed: fixed && fixed.immediate > 0 ? fixed : undefined,
  };
}
export function merchant(c: HumanCamp, river: boolean, express: boolean) {
  const plan = objectivePlan(c);
  const pending = [c.caravan, c.barge].reduce((sum, job) => {
    if (!job || c.objective?.kind !== 'stock') return sum;
    const route = routes[destination(job)];
    return (
      sum +
      (route.output === c.objective.id
        ? route.yield * job.loads * (job.version === 3 ? job.tripsLeft : 1)
        : 0)
    );
  }, 0);
  if (
    c.objective?.kind === 'stock' &&
    pending + (c.resources[c.objective.id] ?? 0) >= c.objective.target
  )
    return market([], economicSample(c), []);
  const quotes = partners.flatMap((partner) => {
    const p = tradePreview(
      c,
      river ? 2 : 1,
      partner,
      river ? 'barge' : 'caravan',
      1,
      express,
    );
    const { seconds, cargo, cost, reserve, fuel } = p;
    const row = plan?.rows.find((r) => r.id === p.route.input);
    if (row && p.after < row.required - row.paid) return [];
    if (
      fuel &&
      (c.resources.briquettes ?? 0) - fuel <
        (plan?.rows.find((r) => r.id === 'briquettes')?.required ?? 0)
    )
      return [];
    return p.reason ? [] : [{ partner, seconds, cargo, cost, reserve, fuel }];
  });
  return market(c.memory?.samples ?? [], economicSample(c), quotes);
}
