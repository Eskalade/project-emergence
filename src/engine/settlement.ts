import {
  CAMP,
  campBuildings,
  type CampBuildingId,
} from '../content/settlement';
import type { HumanCamp } from './campaign';
const safe = Number.MAX_SAFE_INTEGER;
export function campHousing(camp: HumanCamp) {
  // Retain any larger housing capacity already recorded in an older save.
  return Math.max(
    camp.housing,
    Math.min(
      safe,
      CAMP.baseHousing +
        CAMP.shelterHousing * (camp.buildings['human.shelter'] ?? 0),
    ),
  );
}
export function freeWorkers(camp: HumanCamp) {
  return (
    camp.resources.population -
    Object.values(camp.workers).reduce((a, b) => a + b, 0)
  );
}
export function assignWorker(
  camp: HumanCamp,
  job: string,
  delta: number,
): HumanCamp {
  if (
    !Object.hasOwn(camp.workers, job) ||
    !Number.isSafeInteger(delta) ||
    delta === 0
  )
    return camp;
  if (
    delta > 0 &&
    (!['foraging', 'woodcutting'].includes(job) || delta > freeWorkers(camp))
  )
    return camp;
  const current = camp.workers[job as keyof HumanCamp['workers']];
  if (!Number.isSafeInteger(current + delta) || current + delta < 0)
    return camp;
  return { ...camp, workers: { ...camp.workers, [job]: current + delta } };
}
export function campBuildingCost(camp: HumanCamp, id: CampBuildingId) {
  const definition = campBuildings.find((b) => b.id === id)!;
  return Math.ceil(
    definition.wood * CAMP.costGrowth ** (camp.buildings[id] ?? 0),
  );
}
export function campBuildingAvailable(camp: HumanCamp, id: CampBuildingId) {
  return id === 'human.shelter' || (camp.buildings['human.shelter'] ?? 0) > 0;
}
function activity(
  camp: HumanCamp,
  message: string,
  kind: 'construction' | 'milestone',
): HumanCamp {
  return {
    ...camp,
    history: [
      ...(camp.history ?? []),
      { message, kind, time: camp.simulationSeconds },
    ].slice(-60),
  };
}
export function buildCamp(
  camp: HumanCamp,
  id: CampBuildingId,
): { success: boolean; camp: HumanCamp } {
  const definition = campBuildings.find((b) => b.id === id);
  if (!definition || !campBuildingAvailable(camp, id))
    return { success: false, camp };
  const count = camp.buildings[id] ?? 0,
    cost = campBuildingCost(camp, id);
  if (
    (definition.maxCount !== undefined && count >= definition.maxCount) ||
    !Number.isSafeInteger(count + 1) ||
    !Number.isSafeInteger(cost) ||
    camp.resources.wood < cost
  )
    return { success: false, camp };
  const housing =
    campHousing(camp) + (id === 'human.shelter' ? CAMP.shelterHousing : 0);
  if (!Number.isSafeInteger(housing)) return { success: false, camp };
  const next = activity(
    {
      ...camp,
      housing,
      resources: { ...camp.resources, wood: camp.resources.wood - cost },
      buildings: { ...camp.buildings, [id]: count + 1 },
    },
    `Built ${definition.name}.`,
    'construction',
  );
  return { success: true, camp: next };
}
export function campSupply(camp: HumanCamp) {
  const food = camp.workers.foraging * CAMP.foragingPerWorker;
  const demand = camp.resources.population * CAMP.foodPerPerson;
  const fulfillment =
    demand === 0
      ? 1
      : Math.min(
          1,
          (camp.resources.food + (food * CAMP.stepMs) / 1000) /
            ((demand * CAMP.stepMs) / 1000),
        );
  const wood =
    camp.workers.woodcutting *
    ((camp.buildings['human.wood_camp'] ?? 0) > 0
      ? CAMP.improvedWoodPerWorker
      : CAMP.woodPerWorker) *
    fulfillment;
  return { food, demand, fulfillment, wood, foodNet: food - demand };
}
function stock(current: number, delta: number, cap: number) {
  // Never erase an old over-cap stock. Spend it normally, but add nothing
  // further until it falls below the cap. This preserves S1/S2 camp saves.
  return delta >= 0
    ? current + Math.min(delta, Math.max(0, cap - current))
    : Math.max(0, current + delta);
}
export function arrivalStatus(camp: HumanCamp): 'housing' | 'food' | 'ready' {
  if (camp.resources.population >= campHousing(camp)) return 'housing';
  if (
    camp.resources.food < CAMP.arrivalFood ||
    campSupply(camp).foodNet < -1e-10
  )
    return 'food';
  return 'ready';
}
function stepCamp(camp: HumanCamp): HumanCamp {
  const dt = CAMP.stepMs / 1000,
    supply = campSupply(camp);
  const qualifies = arrivalStatus(camp) === 'ready';
  const next: HumanCamp = {
    ...camp,
    resources: {
      ...camp.resources,
      food: stock(camp.resources.food, supply.foodNet * dt, CAMP.foodCap),
      wood: stock(camp.resources.wood, supply.wood * dt, CAMP.woodCap),
    },
    housing: campHousing(camp),
    simulationSeconds: Math.min(safe, camp.simulationSeconds + dt),
    produced: {
      ...camp.produced,
      food: Math.min(safe, camp.produced.food + supply.food * dt),
    },
    arrivalProgressMs: qualifies ? camp.arrivalProgressMs + CAMP.stepMs : 0,
  };
  if (next.arrivalProgressMs >= CAMP.arrivalMs) {
    next.arrivalProgressMs = 0;
    next.resources.population++;
    return activity(next, 'A new worker joined the camp.', 'milestone');
  }
  return next;
}
export function advanceCamp(camp: HumanCamp, elapsedMs: number): HumanCamp {
  if (!Number.isSafeInteger(elapsedMs) || elapsedMs < 0)
    throw new RangeError('Invalid settlement duration');
  const total = elapsedMs + camp.remainderMs;
  if (!Number.isSafeInteger(total))
    throw new RangeError('Settlement duration overflow');
  let next = camp;
  for (let i = 0; i < Math.floor(total / CAMP.stepMs); i++)
    next = stepCamp(next);
  return { ...next, remainderMs: total % CAMP.stepMs };
}
export function campRates(camp: HumanCamp) {
  const next = stepCamp(camp),
    dt = CAMP.stepMs / 1000;
  return {
    food: (next.resources.food - camp.resources.food) / dt,
    wood: (next.resources.wood - camp.resources.wood) / dt,
  };
}
