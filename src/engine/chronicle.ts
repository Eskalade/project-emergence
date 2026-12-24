import { laneJob } from './lines';
import type { HumanCamp } from './campaign';
import { CAMP } from '../content/settlement';
import {
  causes,
  lessons,
  rivers,
  replanCost,
  type Cause,
  type River,
} from '../content/chronicle';

const limits = {
  lean: 10,
  recovery: 10,
  surplus: 60,
  stewardship: 60,
  generation: 60,
  outage: 10,
  river: 180,
  smoke: 120,
  grid: 120,
};
type Clock = keyof typeof limits;
export interface Chronicle {
  version: 1;
  clocks: Partial<Record<Clock, number>>;
  records: Partial<Record<Cause, number>>;
  river?: { use: River; time: number };
}
const record = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x);
export function validChronicle(x: unknown, now: number) {
  const time = (n: unknown) => typeof n === 'number' && n >= 0 && n <= now;
  if (!record(x) || x.version !== 1 || !record(x.clocks) || !record(x.records))
    return false;
  for (const [key, n] of Object.entries(x.clocks)) {
    if (
      !Object.hasOwn(limits, key) ||
      typeof n !== 'number' ||
      !Number.isInteger((n * 1000) / CAMP.stepMs) ||
      n < 0 ||
      n > limits[key as Clock]
    )
      return false;
  }
  for (const [key, n] of Object.entries(x.records))
    if (!Object.hasOwn(causes, key) || !time(n)) return false;
  const r = x.river;
  return (
    r === undefined ||
    (record(r) &&
      typeof r.use === 'string' &&
      Object.hasOwn(rivers, r.use) &&
      time(r.time) &&
      typeof x.records.river === 'number' &&
      (r.time as number) >= x.records.river)
  );
}

export function chooseRiver(c: HumanCamp, use: River): HumanCamp {
  const m = c.chronicle;
  if (
    !m ||
    m.records.river === undefined ||
    !Object.hasOwn(rivers, use) ||
    m.river?.use === use
  )
    return c;
  const cost = m.river ? replanCost : 0;
  if (c.resources.knowledge < cost) return c;
  return {
    ...c,
    resources: { ...c.resources, knowledge: c.resources.knowledge - cost },
    chronicle: { ...m, river: { use, time: c.simulationSeconds } },
    history: [
      ...(c.history ?? []),
      {
        kind: 'milestone' as const,
        time: c.simulationSeconds,
        message:
          'Riverbank · ' +
          rivers[use].name +
          ' · ' +
          rivers[use].effect +
          (cost ? ' · −' + cost + ' Knowledge' : ''),
      },
    ].slice(-60),
  };
}

export function observeVillage(
  before: HumanCamp,
  c: HumanCamp,
  net: number,
): HumanCamp {
  if (!before.settlementProgress?.villageEstablished) return c;
  const m: Chronicle = {
    version: 1,
    ...before.chronicle,
    records: { ...before.chronicle?.records },
    clocks: { ...before.chronicle?.clocks },
  };
  const { records, clocks } = m;
  const entries: NonNullable<HumanCamp['history']> = [];
  function note(key: Cause) {
    if (records[key] !== undefined) return;
    const lesson = lessons.find((l) => l.paths.some((p) => p === key));
    if (lesson?.paths.some((p) => records[p] !== undefined)) return;
    records[key] = c.simulationSeconds;
    entries.push({
      kind: 'milestone',
      time: c.simulationSeconds,
      message: causes[key],
    });
  }
  function track(key: Clock, active: boolean, cumulative = false) {
    const seconds = active
      ? Math.min(limits[key], (clocks[key] ?? 0) + CAMP.stepMs / 1000)
      : cumulative
        ? (clocks[key] ?? 0)
        : 0;
    clocks[key] = seconds;
    return seconds >= limits[key];
  }
  const b = before.buildings;
  if (track('river', true)) note('river');
  if (before.preserving && !c.preserving) note('prepared');
  const deficit = net < -1e-9;
  if (records.firstLean === undefined) {
    if (track('lean', deficit)) {
      note('firstLean');
      clocks.lean = 0;
    }
  } else if ((clocks.recovery ?? 0) < 10) track('recovery', !deficit);
  else if (track('lean', deficit)) note('lean');
  if (
    track(
      'surplus',
      net > 1e-9 && !!b['human.farm'] && before.workers.farming > 0,
    )
  )
    note('surplus');
  const served = Object.values(c.deliveries ?? {}).filter((n) => n > 0).length;
  if (served >= 2) note('partners');
  if (served >= 3) note('trade');
  if (before.woodland?.stored && !c.woodland) note('regrowth');
  if (
    track(
      'stewardship',
      (b['human.wood_camp'] ?? 0) >= 2 &&
        before.workers.woodcutting >= 2 &&
        !before.woodland &&
        before.resources.food > 0,
    )
  )
    note('stewardship');
  const powered = (before.resources.electricalPower ?? 0) > 0,
    plant = !!b['human.power_plant'],
    fab = !!b['human.semiconductor_fab'];
  if (track('generation', plant && before.resources.wood > 0))
    note('generation');
  if (track('outage', fab && !powered)) note('outage');
  if (track('grid', fab && powered)) note('grid');
  if (
    track(
      'smoke',
      !!(plant || b['human.steam_engine']) && before.resources.wood > 0,
      true,
    )
  )
    note('smoke');
  if (
    b['human.library'] &&
    laneJob(before, 'books')?.product === 'books' &&
    !laneJob(c, 'books')
  )
    note('library');
  return {
    ...c,
    chronicle: m,
    ...(entries.length
      ? { history: [...(c.history ?? []), ...entries].slice(-60) }
      : {}),
  };
}
