import type { HumanCamp } from './campaign';
import type { CampResource, DiscoveryId } from '../content/settlement';
import type { Product } from '../content/manufacturing';

type Bill = readonly (readonly [CampResource, number])[];
type Stage = readonly [string, Bill];
interface Network {
  name: string;
  tech: DiscoveryId;
  benefit: string;
  stages: readonly Stage[];
  service: Stage;
}
export const networks = {
  freight: {
    name: 'Freight loop',
    tech: 'human.railways',
    benefit: '+1 shared machine slot',
    stages: [
      [
        'Lay track',
        [
          ['rails', 4],
          ['lumber', 4],
        ],
      ],
      [
        'Fit switches',
        [
          ['bearings', 3],
          ['steel', 2],
        ],
      ],
      [
        'Open depot',
        [
          ['motors', 1],
          ['parts', 3],
        ],
      ],
    ],
    service: [
      'Dispatch spares',
      [
        ['bearings', 2],
        ['parts', 2],
        ['briquettes', 2],
      ],
    ],
  },
  control: {
    name: 'Control network',
    tech: 'human.programmable_control',
    benefit: '+1 robot with a Control Room',
    stages: [
      [
        'Wire exchanges',
        [
          ['relays', 3],
          ['circuits', 2],
        ],
      ],
      [
        'Install servers',
        [
          ['processors', 2],
          ['instruments', 2],
        ],
      ],
      [
        'Link workshops',
        [
          ['designs', 2],
          ['motors', 1],
        ],
      ],
    ],
    service: [
      'Tune robots',
      [
        ['circuits', 2],
        ['designs', 1],
        ['relays', 1],
      ],
    ],
  },
} as const satisfies Record<string, Network>;
export type NetworkId = keyof typeof networks;
export const networkIds = Object.keys(networks) as NetworkId[];
export const surveys = {
  ice: {
    name: 'Ice radar',
    finding: 'Buried ice · water extraction site',
    goods: ['briquettes', 'steel', 'iron'],
    cost: [
      ['instruments', 2],
      ['computingPower', 4],
    ],
  },
  basalt: {
    name: 'Mineral scan',
    finding: 'Basalt plain · construction site',
    goods: ['rails', 'parts', 'bearings'],
    cost: [
      ['circuits', 2],
      ['computingPower', 4],
    ],
  },
  light: {
    name: 'Solar map',
    finding: 'Clear ridge · solar station',
    goods: ['designs', 'processors', 'circuits'],
    cost: [
      ['designs', 2],
      ['computingPower', 4],
    ],
  },
} as const satisfies Record<
  string,
  { name: string; finding: string; goods: readonly Product[]; cost: Bill }
>;
export type Survey = keyof typeof surveys;
export const surveyIds = Object.keys(surveys) as Survey[];
export type Works = {
  version: 1;
  freight?: number;
  control?: number;
  boost?: { id: NetworkId; ticks: number };
  scans?: Survey[];
  focus?: Survey;
};
const duration = 90 * 4;
export function complete(c: HumanCamp, id: NetworkId) {
  return c.works?.[id] === networks[id].stages.length;
}
export function validWorks(c: HumanCamp) {
  const w = c.works;
  const task = c.orbit?.flight?.task;
  if (task && task !== 'navigate' && !complete(c, task)) return false;
  if (w === undefined) return true;
  if (!w || w.version !== 1 || Array.isArray(w)) return false;
  for (const id of networkIds) {
    const n = w[id];
    if (
      n !== undefined &&
      (!Number.isInteger(n) ||
        n < 1 ||
        n > networks[id].stages.length ||
        !c.discoveries[networks[id].tech])
    )
      return false;
  }
  const b = w.boost;
  if (
    b !== undefined &&
    (!b ||
      !networkIds.includes(b.id) ||
      !complete(c, b.id) ||
      !Number.isInteger(b.ticks) ||
      b.ticks < 1 ||
      b.ticks > duration)
  )
    return false;
  const a = w.scans;
  if (a === undefined) return w.focus === undefined;
  return (
    !!(c.orbit?.mars || c.orbit?.flight?.id === 'mars') &&
    Array.isArray(a) &&
    a.length > 0 &&
    a.length <= surveyIds.length &&
    new Set(a).size === a.length &&
    a.every((id) => surveyIds.includes(id) && !scanDelay(c, id)) &&
    !!w.focus &&
    a.includes(w.focus)
  );
}
export function offer(c: HumanCamp, id: NetworkId) {
  const n = networks[id],
    step = c.works?.[id] ?? 0;
  const [label, cost] = n.stages[step] ?? n.service;
  return { step, label, cost, service: complete(c, id) };
}
export function affordable(c: HumanCamp, bill: Bill) {
  return bill.every(([k, n]) => (c.resources[k] ?? 0) >= n);
}
export const flightBill = [
  ['designs', 1],
  ['computingPower', 4],
] as const;
export const taskCost = (c: HumanCamp) =>
  c.tradition === 'tables' ? ([flightBill[1]] as const) : flightBill;
export type Action =
  | { kind: 'end'; id: NetworkId }
  | { kind: 'works'; id: NetworkId; step: number }
  | { kind: 'flight'; id: 'navigate' | NetworkId }
  | { kind: 'survey'; id: Survey };
export function commission(c: HumanCamp, a: Action): HumanCamp {
  const works: Works = { version: 1, ...c.works };
  let orbit = c.orbit,
    cost: Bill = [],
    message: string;
  if (a.kind === 'end') {
    if (works.boost?.id !== a.id) return c;
    delete works.boost;
    message = networks[a.id].name + ' service ended';
  } else if (a.kind === 'works') {
    const { step, label, cost: bill, service } = offer(c, a.id);
    if (!c.discoveries[networks[a.id].tech] || step !== a.step) return c;
    if (service) {
      if (works.boost) return c;
      works.boost = { id: a.id, ticks: duration };
    } else works[a.id] = step + 1;
    cost = bill;
    message = networks[a.id].name + ' · ' + label;
  } else if (a.kind === 'flight') {
    const f = orbit?.flight;
    if (!orbit || !f || f.task) return c;
    if (a.id !== 'navigate') {
      if (works.boost || !complete(c, a.id)) return c;
      works.boost = { id: a.id, ticks: duration };
      message = 'Flight data · ' + networks[a.id].name + ' service';
    } else {
      if (f.remaining < 4) return c;
      message = 'Course refined · 25% less remaining flight time';
    }
    cost = taskCost(c);
    orbit = {
      ...orbit,
      flight: {
        ...f,
        task: a.id,
        remaining:
          a.id === 'navigate' ? Math.ceil(f.remaining * 0.75) : f.remaining,
      },
    };
  } else {
    if (!orbit?.mars && orbit?.flight?.id !== 'mars') return c;
    if (works.focus === a.id || scanDelay(c, a.id)) return c;
    if (!works.scans?.includes(a.id)) {
      cost = surveys[a.id].cost;
      works.scans = [...(works.scans ?? []), a.id];
    }
    works.focus = a.id;
    message = 'Mars · ' + surveys[a.id].finding;
  }
  if (!affordable(c, cost)) return c;
  const resources = { ...c.resources };
  for (const [k, n] of cost) resources[k] = (resources[k] ?? 0) - n;
  return {
    ...c,
    resources,
    works,
    ...(orbit ? { orbit } : {}),
    history: [
      ...(c.history ?? []),
      { message, time: c.simulationSeconds, kind: 'milestone' as const },
    ].slice(-60),
  };
}
export function projectSpeed(
  c: HumanCamp,
  p: Product | undefined,
  robotic: boolean,
) {
  const focus = c.works?.focus;
  return (
    (c.works?.boost?.id === (robotic ? 'control' : 'freight') ? 1.5 : 1) *
    (focus &&
    p &&
    (c.tradition === 'survey' ? surveyIds : [focus]).some((id) =>
      (surveys[id].goods as readonly Product[]).includes(p),
    )
      ? 1.25
      : 1)
  );
}

export function scanDelay(c: HumanCamp, id: Survey) {
  const f = c.orbit?.flight;
  return f?.id === 'mars'
    ? Math.max(
        0,
        Math.ceil(f.remaining / 4) - [90, 60, 30][surveyIds.indexOf(id)]!,
      )
    : 0;
}
