import type { HumanCamp } from './campaign';
export const services = {
  crops: 'Farming',
  freight: 'Dispatch speed',
  science: 'Knowledge',
};
export type Service = keyof typeof services;
export const missions = {
  satellite: {
    name: 'Satellite',
    tech: 'human.orbital_flight',
    seconds: 30,
    boosters: 1,
    payloads: 1,
    electricalPower: 12,
    effect: 'Switch coverage between farms, freight and science',
  },
  labs: {
    name: 'Orbital Lab',
    tech: 'human.docking',
    seconds: 45,
    boosters: 2,
    payloads: 1,
    electricalPower: 20,
    effect: '+50% Design production speed per module',
  },
  moon: {
    name: 'Lunar survey',
    tech: 'human.deep_space',
    seconds: 60,
    boosters: 2,
    payloads: 2,
    electricalPower: 25,
    effect: 'Survey data · +0.5 Computing Power/s per running Fab',
  },
  mars: {
    name: 'Mars orbiter',
    tech: 'human.deep_space',
    seconds: 90,
    boosters: 2,
    payloads: 2,
    electricalPower: 30,
    effect: 'Remote operations · +25% robotic workshop speed',
  },
} as const;
export type Mission = keyof typeof missions;
export const missionIds = Object.keys(missions) as Mission[];
export type Orbit = {
  version: 1;
  satellite: number;
  labs: number;
  moon: number;
  mars: number;
  service: Service;
  flight?: {
    id: Mission;
    remaining: number;
    task?: 'navigate' | 'control' | 'freight';
  };
};
export const emptyOrbit: Orbit = {
  version: 1,
  satellite: 0,
  labs: 0,
  moon: 0,
  mars: 0,
  service: 'science',
};
export function validOrbit(
  value: unknown,
  buildings: Record<string, number>,
  discoveries: Record<string, unknown>,
) {
  const o = value as Orbit;
  if (
    !o ||
    o.version !== 1 ||
    typeof o.service !== 'string' ||
    !Object.hasOwn(services, o.service) ||
    !buildings['human.launch_pad'] ||
    o.satellite + Number(o.flight?.id === 'satellite') >
      1 + (buildings['human.tracking_array'] ?? 0) ||
    missionIds.some(
      (k) => (o[k] || o.flight?.id === k) && !discoveries[missions[k].tech],
    ) ||
    missionIds.some((k) => !Number.isSafeInteger(o[k]) || o[k] < 0) ||
    o.moon > 1 ||
    o.mars > 1 ||
    o.mars > o.moon ||
    (o.moon && !o.labs) ||
    (o.labs && !o.satellite)
  )
    return false;
  const f = o.flight;
  return (
    f === undefined ||
    !!(
      f &&
      (f.task === undefined ||
        ['navigate', 'control', 'freight'].includes(f.task)) &&
      missionIds.includes(f.id) &&
      Number.isInteger(f.remaining) &&
      f.remaining > 0 &&
      f.remaining <= missions[f.id].seconds * 4 &&
      !prerequisite(o, f.id)
    )
  );
}
function prerequisite(o: Orbit, id: Mission) {
  if (id !== 'satellite' && !o.satellite) return 'Launch a satellite';
  if ((id === 'moon' || id === 'mars') && !o.labs)
    return 'Deploy an Orbital Lab';
  if (id === 'mars' && !o.moon) return 'Survey the Moon';
  if ((id === 'moon' || id === 'mars') && o[id]) return 'Complete';
  return '';
}
export function launchTerms(c: HumanCamp, id: Mission) {
  const o = c.orbit ?? emptyOrbit,
    m = missions[id],
    pads = c.buildings['human.launch_pad'] ?? 0;
  const cost = (['boosters', 'payloads', 'electricalPower'] as const).map(
    (k) => [k, m[k]] as const,
  );
  const missing = cost.some(([k, n]) => (c.resources[k] ?? 0) < n);
  const reason = !c.discoveries[m.tech]
    ? 'Research required'
    : !pads
      ? 'Build a Launch Pad'
      : prerequisite(o, id) ||
        (id === 'satellite' &&
        o.satellite >= 1 + (c.buildings['human.tracking_array'] ?? 0)
          ? 'Add a Tracking Array'
          : o.flight
            ? 'Flight underway'
            : missing
              ? 'Gather supplies'
              : '');
  return {
    cost,
    reason,
    seconds: Math.ceil(m.seconds / (1 + 0.25 * Math.max(0, pads - 1))),
  };
}
export function redirect(c: HumanCamp, service: Service): HumanCamp {
  return c.orbit?.satellite && Object.hasOwn(services, service)
    ? { ...c, orbit: { ...c.orbit, service } }
    : c;
}
export function coverage(c: HumanCamp, service: Service) {
  return c.orbit?.service === service ? 1 + 0.25 * c.orbit.satellite : 1;
}
