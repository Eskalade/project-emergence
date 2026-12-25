import { it, expect } from 'vitest';
import { createHumanCamp } from './campaign';
import { market, merchant, outcome, partners, type Quote } from './merchant';
import { routes } from '../content/trade';
import { advanceCamp, economicSample, sendCaravan } from './settlement';
import { random } from './guild';
function village() {
  const c = createHumanCamp();
  c.buildings = {
    'human.trading_post': 1,
    'human.freight_cart': 1,
    'human.market': 1,
    'human.river_dock': 1,
  };
  for (const id of ['steelmaking', 'pack_trains', 'river_navigation'])
    c.discoveries['human.' + id] = true;
  Object.assign(c.resources, { food: 110, lumber: 35, stone: 72 });
  c.objective = { kind: 'stock', id: 'steel', target: 6 };
  return c;
}
it('protects exports, quotes live terms and leaves shipment to the player', () => {
  const c = village(),
    copy = structuredClone(c);
  expect(merchant(c, false, false).choice?.partner).toBe('forge');
  expect(merchant(c, true, false).choice?.cargo).toBe(12);
  expect(c).toEqual(copy);
  const sent = sendCaravan(c, 1, 'forge');
  expect(sent.resources.lumber).toBe(23);
  expect(merchant(sent, true, false).choice).toBeUndefined();
  expect(advanceCamp(sent, 48000).resources.steel).toBe(6);
  c.resources.food = 41;
  expect(
    merchant(c, false, false).ranked.some((r) => r.partner === 'ridge'),
  ).toBe(false);
  c.resources.steel = 39;
  expect(merchant(c, false, false).choice).toBeUndefined();
});
const quotes: Quote[] = partners.map((partner) => {
  const r = routes[partner];
  return {
    partner,
    cargo: r.yield,
    cost: r.price,
    seconds: r.seconds,
    reserve: partner === 'ridge' ? 18 : 0,
  };
});
const sample = economicSample(village());
function history(seed: number, stress: boolean) {
  const draw = random(seed * 7919);
  let p = Math.floor(draw() * 3);
  const repeat = routes[partners[Math.floor(draw() * 3)]!];
  return Array.from({ length: 66 }, (_, i) => {
    const change = draw(),
      index = draw(),
      block = draw(),
      ongoing = draw();
    if (change < (stress ? 0.45 : 0.12)) p = Math.floor(index * 3);
    const route = routes[partners[p]!];
    return {
      ...sample,
      goal: { kind: 'stock' as const, id: 'parts' as const, target: 10 },
      at: i * 10,
      stock: {
        ...sample.stock,
        ...(block < (stress ? 0.18 : 0.04) ? { [route.output]: 40 } : {}),
      },
      gaps: {
        ...(ongoing < (stress ? 0.55 : 0.9)
          ? { [repeat.output]: repeat.yield }
          : {}),
        [route.output]: route.yield,
      },
    };
  });
}
it('measures delayed reward on unseen changing demand without reading future observations', () => {
  for (const stress of [false, true]) {
    const rows = Array.from({ length: 4 }, () => ({
      reward: 0,
      waste: 0,
      miss: 0,
      changes: 0,
    }));
    let changed = 0,
      worst = 0;
    for (let i = 0; i < 96; i++) {
      const samples = history(941200 + i, stress);
      const past = samples.slice(0, 60);
      const now = samples[60]!;
      const r = market(past, now, quotes);
      const payoff = (q?: Quote) =>
        outcome(now, samples[60 + Math.ceil((q?.seconds ?? 0) / 10)]!, q)
          .reward;
      worst = Math.max(
        worst,
        payoff(r.fixed) - payoff(r.choice),
        payoff() - payoff(r.choice),
      );
      const prior = market(past.slice(0, -1), past.at(-1)!, quotes);
      if (r.choice?.partner !== r.fixed?.partner) changed++;
      const fast = (v: typeof r) =>
        [...v.ranked].sort((a, b) => a.seconds - b.seconds)[0];
      worst = Math.max(worst, payoff(fast(r)) - payoff(r.choice));
      const picks = (v: typeof r) => [v.choice, v.fixed, fast(v), undefined];
      picks(r).forEach((q, j) => {
        const row = rows[j]!;
        const next = samples[60 + Math.ceil((q?.seconds ?? 0) / 10)]!;
        const result = outcome(now, next, q);
        row.reward += result.reward;
        row.waste += result.waste;
        row.miss += Number(result.reward <= 0);
        row.changes += Number(q?.partner !== picks(prior)[j]?.partner);
      });
    }
    const learned = rows[0]!;
    const passes =
      worst === 0 &&
      rows
        .slice(1)
        .every(
          (b) =>
            learned.reward > Math.max(0, b.reward) * 1.05 &&
            learned.miss <= b.miss &&
            learned.waste <= b.waste &&
            learned.changes <= b.changes,
        );
    console.log('Routes', stress, changed, rows, { worst, passes });
    expect(changed).toBeGreaterThan(0);
    expect(passes).toBe(false);
    expect(worst).toBeGreaterThan(0);
    if (!stress) expect(learned.reward).toBeGreaterThan(rows[1]!.reward * 1.05);
  }
});

it('waits for observed arrivals and excludes unseen samples from advice', () => {
  const q = quotes.find((r) => r.partner === 'forge')!;
  const from = { ...sample, at: 10 };
  const before = { ...sample, at: 57 };
  const after = { ...sample, at: 58 };
  const future = { ...sample, at: 100, gaps: {} };
  expect(market([from], before, [q]).choice?.n).toBe(0);
  expect(market([from], after, [q]).choice?.n).toBe(1);
  expect(market([from, future], after, [q])).toEqual(
    market([from], after, [q]),
  );
  const c = village();
  c.resources.lumber = 11;
  expect(
    merchant(c, false, false).ranked.some((r) => r.partner === 'forge'),
  ).toBe(false);
});
