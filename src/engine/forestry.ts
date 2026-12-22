// Shared decisions for live coppicing and the isolated forestry rehearsal.
export const goals = ['Yield', 'Reserve', 'Fuel'] as const;
export type Goal = (typeof goals)[number];
export type Cut = 0 | 0.5 | 1;
export interface Stand {
  wood: number;
  cap: number;
  crew: number;
  growth: number;
  fuel: number;
  last: Cut;
  recent: boolean;
  penalty: number;
}
export type Targets = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
export const neutral: Targets = [40, 40, 40, 40, 40, 40, 25];
export function forecast(s: Stand) {
  const drift = s.growth - s.fuel;
  return {
    drift,
    atCut: s.wood + (drift * 12) / Math.max(1, s.crew),
    band: s.recent || drift < -0.15 ? 2 : drift > 0.15 ? 0 : 1,
  } as const;
}
export function decide(s: Stand, goal: Goal, targets?: Targets): Cut {
  if (s.crew < 1 || s.cap - s.wood < 10 || s.growth * s.penalty * 24 >= 20)
    return 0;
  const { atCut, drift, band } = forecast(s);
  const fixed =
    { Yield: 70, Reserve: 60, Fuel: 35 }[goal] +
    Math.max(0, -drift) * 24 +
    (s.recent ? 15 : 0);
  const target = Math.min(
    s.cap - 10,
    targets
      ? targets[band + (s.growth * s.penalty >= 0.3 ? 3 : 0)]! +
          (s.last ? targets[6] : 0)
      : fixed,
  );
  if (targets && Math.max(atCut, s.wood) + 20 > s.cap) return 0;
  if (atCut >= target) return 0;
  if (s.wood + (Math.max(0, drift) * 6) / s.crew + 10 > s.cap) return 0;
  return (targets ? s.wood > 6 : atCut < target - 10) &&
    Math.max(atCut, s.wood) + 20 <= s.cap
    ? 1
    : 0.5;
}

function random(seed: number) {
  let x = seed;
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}
function season(seed: number) {
  const rand = random(seed * 7919);
  const start = 18 + rand() * 55,
    cap = 120;
  const penalty = rand() < 0.5 ? 0.25 : 0.5;
  const shifts = Array.from({ length: 10 }, () => ({
    growth: [0.4, 0.8, 1.2][Math.floor(rand() * 3)]!,
    fuel: Math.floor(rand() * 11) / 10,
    crew: rand() < 0.15 ? 0 : rand() < 0.5 ? 1 : 2,
    order: Math.floor(rand() * 29),
  }));
  return { start, cap, penalty, shifts };
}
type World = ReturnType<typeof season>;
type Player = 'manual' | 'fixed' | Targets;
function play(w: World, goal: Goal, player: Player) {
  let wood = w.start,
    work = 0,
    recovery = 0,
    cut: Cut = 0,
    last: Cut = 0,
    short = 0,
    ready = 0,
    switches = 0,
    served = 0,
    reserve = 0,
    recent = 0;
  for (let t = 0; t < 300; t++) {
    const shift = w.shifts[Math.floor(t / 30)]!;
    if (t % 6 === 0 && !work && !recovery) {
      const state: Stand = {
        ...shift,
        last,
        wood,
        cap: w.cap,
        penalty: w.penalty,
        recent: recent > 0,
      };
      if (player !== 'manual' || t % 30 === 0) {
        cut =
          player === 'manual'
            ? wood < 55 && shift.crew
              ? 1
              : 0
            : decide(state, goal, player === 'fixed' ? undefined : player);
        if (cut !== last) switches++;
        last = cut;
        work = cut * 12;
      }
    }
    const demand = shift.fuel + (t % 30 === 29 ? shift.order : 0);
    const available = wood + shift.growth * (recovery ? 1 - w.penalty : 1);
    const used = Math.min(available, demand);
    served += used;
    if (used < demand) {
      short++;
      recent = 30;
    } else recent = Math.max(0, recent - 1);
    wood = Math.min(w.cap, available - used);
    if (recovery) recovery--;
    else if (work) {
      work = Math.max(0, work - shift.crew);
      if (!work) {
        if (wood + cut * 20 <= w.cap) {
          wood += cut * 20;
          recovery = cut * 24;
        } else work = Number.EPSILON;
      }
    } else ready++;
    if (wood >= 50) reserve++;
  }
  const output = served + wood - w.start;
  const score =
    output +
    ready * { Yield: 0.22, Reserve: 0.08, Fuel: 0.32 }[goal] +
    reserve * { Yield: 0, Reserve: 0.45, Fuel: 0 }[goal] -
    short * (goal === 'Fuel' ? 6 : 2) -
    switches;
  return { score, output, short, ready, switches, end: wood };
}
type Result = ReturnType<typeof play>;
function worlds(first: number, n = 12) {
  return Array.from({ length: n }, (_, i) => season(first + i));
}
function mean(rows: Result[]) {
  const avg = (k: keyof Result) =>
    rows.reduce((s, r) => s + r[k], 0) / rows.length;
  return {
    score: avg('score'),
    output: avg('output'),
    short: avg('short'),
    ready: avg('ready'),
    switches: avg('switches'),
    end: avg('end'),
  };
}
// Coordinate policy search. Each update maximises observed full-season return.
export function fit(goal: Goal, first = 71000) {
  const training = worlds(first, 48);
  let best = neutral;
  const returns: number[] = [];
  for (let pass = 0; pass < 2; pass++)
    for (const band of [0, 1, 2, 3, 4, 5, 6]) {
      let top = -Infinity;
      const previous = best;
      for (let value = 0; value <= (band === 6 ? 60 : 110); value += 10) {
        const candidate: [
          number,
          number,
          number,
          number,
          number,
          number,
          number,
        ] = [...previous];
        candidate[band] = value;
        const score = mean(training.map((w) => play(w, goal, candidate))).score;
        if (score > top) {
          top = score;
          best = candidate;
        }
      }
      returns.push(top);
    }
  return { targets: best, returns };
}
export function compare(goal: Goal, targets: Targets, first: number) {
  const tests = worlds(first);
  const run = (player: Player) => tests.map((w) => play(w, goal, player));
  const manual = run('manual'),
    fixed = run('fixed'),
    learned = run(targets),
    base = mean(run(neutral)),
    result = mean(learned);
  const reasons: string[] = [];
  for (const [name, rows] of [
    ['Fixed', fixed],
    ['Manual', manual],
  ] as const) {
    const ref = mean(rows);
    if (result.score < ref.score * 1.05)
      reasons.push(name + ' · gain below 5%');
    if (result.output < ref.output * 0.95) reasons.push(name + ' · Wood loss');
    if (result.short > ref.short + 2) reasons.push(name + ' · shortages');
    if (result.switches > ref.switches + 1) reasons.push(name + ' · switching');
    if (rows.some((r, i) => learned[i]!.score < r.score * 0.8))
      reasons.push(name + ' · large paired loss');
  }
  if (result.score <= base.score) reasons.push('No training gain');
  if (learned.some((r) => r.end <= 0)) reasons.push('Empty ending stock');
  return {
    manual: mean(manual),
    fixed: mean(fixed),
    base,
    learned: result,
    reasons,
  };
}

export const finalWorld = 84300;
export interface Office {
  version: 1;
  goal: Goal;
  fixed: boolean;
  last: Cut;
  recent: number;
  models: Partial<Record<Goal, Targets>>;
}
export function validOffice(value: unknown): value is Office {
  if (!value || typeof value !== 'object') return false;
  const o = value as Office;
  return (
    o.version === 1 &&
    goals.includes(o.goal) &&
    typeof o.fixed === 'boolean' &&
    [0, 0.5, 1].includes(o.last) &&
    Number.isInteger(o.recent * 4) &&
    o.recent >= 0 &&
    o.recent <= 30 &&
    !!o.models &&
    typeof o.models === 'object' &&
    !Array.isArray(o.models) &&
    Object.entries(o.models).every(
      ([goal, v]) =>
        goals.includes(goal as Goal) &&
        Array.isArray(v) &&
        v.length === 7 &&
        v.every(
          (n, i) =>
            Number.isInteger(n) &&
            n >= 0 &&
            n % 10 === 0 &&
            n <= (i === 6 ? 60 : 110),
        ),
    )
  );
}
