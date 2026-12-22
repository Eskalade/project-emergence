import type { HumanCamp } from './campaign';
import { CAMP } from '../content/settlement';
export const services = {
  industry: {
    name: 'Industry',
    facility: 'human.assembly_line',
    effect: '+100% workshop speed per line',
  },
  cooling: {
    name: 'Refrigeration',
    facility: 'human.cold_store',
    effect: '20% less food for 10 people per store',
  },
  homes: {
    name: 'Homes',
    facility: 'human.tenement',
    effect: '+50% output for 2 Observers per block',
  },
  motors: {
    name: 'Motors',
    facility: 'human.motor_hall',
    effect: '+1 Mechanical/s per hall',
  },
  labs: {
    name: 'Laboratories',
    facility: 'human.laboratory',
    effect: '+0.5 Knowledge/s per staffed lab',
  },
} as const;
export type Service = keyof typeof services;
export const circuits = Object.keys(services) as Service[];
export interface Grid {
  version: 1;
  priority: Service[];
  auxiliary: boolean;
}
export function validGrid(value: unknown): value is Grid {
  const g = value as Grid;
  return (
    !!g &&
    g.version === 1 &&
    typeof g.auxiliary === 'boolean' &&
    Array.isArray(g.priority) &&
    g.priority.length <= circuits.length &&
    new Set(g.priority).size === g.priority.length &&
    g.priority.every((id) => circuits.includes(id))
  );
}
export function connected(c: HumanCamp, id: Service) {
  return (
    !!c.discoveries['human.electric_drives'] &&
    !!c.buildings[services[id].facility] &&
    (id !== 'labs' || !!c.discoveries['human.lab_power'])
  );
}
export function switchGrid(
  c: HumanCamp,
  id: Service | 'auxiliary',
  first = false,
): HumanCamp {
  const g = c.grid ?? { version: 1, priority: [], auxiliary: false };
  if (id === 'auxiliary')
    return c.buildings['human.aux_generator']
      ? { ...c, grid: { ...g, auxiliary: !g.auxiliary } }
      : c;
  if (!connected(c, id)) return c;
  const rest = g.priority.filter((k) => k !== id);
  const priority = first
    ? [id, ...rest]
    : rest.length === g.priority.length
      ? [...rest, id]
      : rest;
  return { ...c, grid: { ...g, priority } };
}
// Fabs retain first call on opening storage. A depleted battery reserves
// enough new power for their next step before serving optional circuits.
export function dispatch(
  c: HumanCamp,
  plant: number,
  fab: number,
  fabDemand: number,
  labs: number,
  observers: number,
  working: boolean,
  motorRoom: number,
  cap: number,
) {
  const dt = CAMP.stepMs / 1000;
  const stored = c.resources.electricalPower ?? 0;
  const priority = c.grid?.priority ?? [];
  const need: Record<Service, number> = {
    industry: working ? (c.buildings['human.assembly_line'] ?? 0) : 0,
    motors: 0.5 * Math.min(motorRoom, c.buildings['human.motor_hall'] ?? 0),
    cooling:
      0.5 *
      Math.min(
        c.buildings['human.cold_store'] ?? 0,
        Math.ceil(c.resources.population / 10),
      ),
    homes:
      0.25 *
      Math.min(c.buildings['human.tenement'] ?? 0, Math.ceil(observers / 2)),
    labs: 0.5 * labs,
  };
  const demand = priority.reduce(
    (n, id) => n + (connected(c, id) ? need[id] : 0),
    0,
  );
  // Throttle auxiliary generation rather than spending fuel on overflowing stock.
  const extra = c.grid?.auxiliary
    ? Math.max(
        0,
        Math.min(
          2 * (c.buildings['human.aux_generator'] ?? 0),
          ((c.resources.briquettes ?? 0) * 10) / dt,
          demand + fab + Math.max(0, cap - stored) / dt - plant,
        ),
      )
    : 0;
  const generation = plant + extra;
  let budget = Math.max(
    0,
    stored / dt + generation - fab - Math.min(generation, fabDemand),
  );
  const sent: Record<Service, number> = {
    industry: 0,
    cooling: 0,
    homes: 0,
    motors: 0,
    labs: 0,
  };
  let draw = 0;
  for (const id of priority) {
    if (!connected(c, id)) continue;
    sent[id] = Math.min(need[id], budget);
    budget -= sent[id];
    draw += sent[id];
  }
  return {
    generation,
    draw,
    fab,
    need,
    sent,
    burn: extra / 10,
    net: generation - fab - draw,
    short: Math.max(0, demand - draw + fabDemand - fab),
  };
}
