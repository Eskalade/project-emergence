import { advanceCampEvents } from './campEvents';
import {
  CAMP,
  campBuildings,
  discoveries,
  type CampBuildingId,
  type CampJob,
  type DiscoveryId,
  type CampResource,
} from '../content/settlement';
import type { HumanCamp, TextileKind } from './campaign';
const safe = Number.MAX_SAFE_INTEGER;
const has = (camp: HumanCamp, id: DiscoveryId) => camp.discoveries[id] === true;
const shelterPlaces = (camp: HumanCamp) =>
  has(camp, 'human.timber_joinery') ? 4 : CAMP.shelterHousing;
const brickHousePlaces = (camp: HumanCamp) =>
  has(camp, 'human.bonded_brickwork') ? 8 : 6;
const buildingHousing = (camp: HumanCamp, id: CampBuildingId) =>
  id === 'human.shelter'
    ? shelterPlaces(camp)
    : id === 'human.brick_house'
      ? brickHousePlaces(camp)
      : id === 'human.field_shelter'
        ? 4
        : 0;
export const campStock = (camp: HumanCamp, id: CampResource) =>
  camp.resources[id] ?? 0;
export function campHousing(camp: HumanCamp) {
  return Math.max(
    camp.housing,
    Math.min(
      safe,
      CAMP.baseHousing +
        shelterPlaces(camp) * (camp.buildings['human.shelter'] ?? 0) +
        brickHousePlaces(camp) * (camp.buildings['human.brick_house'] ?? 0) +
        4 * (camp.buildings['human.field_shelter'] ?? 0),
    ),
  );
}
export const assignedWorkers = (camp: HumanCamp, job: CampJob) =>
  camp.workers[job] ?? 0;
export function freeWorkers(camp: HumanCamp) {
  return (
    camp.resources.population -
    Object.values(camp.workers).reduce<number>((a, b) => a + (b ?? 0), 0)
  );
}
export function workerSlots(camp: HumanCamp, job: string): number {
  switch (job) {
    case 'foraging':
    case 'woodcutting':
      return safe;
    case 'observing':
      return camp.buildings['human.hearth'] ?? 0;
    case 'studying':
      return Math.min(
        safe,
        (camp.buildings['human.workshop'] ?? 0) +
          2 * (camp.buildings['human.library'] ?? 0),
      );
    case 'spinning':
      return camp.buildings['human.spinning_hut'] ?? 0;
    case 'weaving':
      return camp.buildings['human.loom'] ?? 0;
    case 'stoneworking':
      return Math.min(safe, 2 * (camp.buildings['human.stone_camp'] ?? 0));
    case 'farming':
      return Math.min(safe, 2 * (camp.buildings['human.farm'] ?? 0));
    default:
      return 0;
  }
}
const staffed = (camp: HumanCamp, job: CampJob) =>
  Math.min(assignedWorkers(camp, job), workerSlots(camp, job));
export function assignWorker(
  camp: HumanCamp,
  job: string,
  delta: number,
): HumanCamp {
  if (
    (!Object.hasOwn(camp.workers, job) &&
      !['spinning', 'weaving'].includes(job)) ||
    !Number.isSafeInteger(delta) ||
    delta === 0
  )
    return camp;
  const current = assignedWorkers(camp, job as CampJob);
  if (
    delta > 0 &&
    (delta > freeWorkers(camp) || current + delta > workerSlots(camp, job))
  )
    return camp;
  if (!Number.isSafeInteger(current + delta) || current + delta < 0)
    return camp;
  return refreshCampProgress({
    ...camp,
    workers: { ...camp.workers, [job]: current + delta },
  });
}
export function campBuildingCost(camp: HumanCamp, id: CampBuildingId) {
  const definition = campBuildings.find((b) => b.id === id)!;
  const scale =
    (definition.costGrowth ?? CAMP.costGrowth) ** (camp.buildings[id] ?? 0);
  const efficiency = has(camp, 'human.shared_measures') ? 0.8 : 1;
  const price = (base: number) =>
    base === 0 ? 0 : Math.ceil(base * scale * efficiency);
  return {
    wood: price(definition.wood),
    stone: price(definition.stone ?? 0),
    bricks: price(definition.bricks ?? 0),
    cloth: price(definition.cloth ?? 0),
  };
}
export function campBuildingAvailable(camp: HumanCamp, id: CampBuildingId) {
  const definition = campBuildings.find((b) => b.id === id);
  if (!definition) return false;
  if (definition.discovery)
    return camp.discoveries[definition.discovery] === true;
  return id === 'human.shelter' || (camp.buildings['human.shelter'] ?? 0) > 0;
}
export function canBuildCamp(camp: HumanCamp, id: CampBuildingId) {
  const definition = campBuildings.find((b) => b.id === id);
  if (!definition || !campBuildingAvailable(camp, id)) return false;
  const count = camp.buildings[id] ?? 0,
    cost = campBuildingCost(camp, id);
  return (
    (definition.maxCount === undefined || count < definition.maxCount) &&
    Number.isSafeInteger(count + 1) &&
    Object.entries(cost).every(
      ([resource, amount]) =>
        Number.isSafeInteger(amount) &&
        campStock(camp, resource as CampResource) >= amount,
    ) &&
    Number.isSafeInteger(campHousing(camp) + buildingHousing(camp, id))
  );
}
function activity(
  camp: HumanCamp,
  message: string,
  kind: 'construction' | 'milestone' | 'upgrade',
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
  if (!canBuildCamp(camp, id)) return { success: false, camp };
  const definition = campBuildings.find((b) => b.id === id)!,
    cost = campBuildingCost(camp, id);
  const resources = { ...camp.resources };
  for (const [resource, amount] of Object.entries(cost))
    if (amount > 0)
      resources[resource as CampResource] =
        campStock(camp, resource as CampResource) - amount;
  const next = activity(
    {
      ...camp,
      housing: campHousing(camp) + buildingHousing(camp, id),
      resources,
      buildings: { ...camp.buildings, [id]: (camp.buildings[id] ?? 0) + 1 },
    },
    `Built ${definition.name}.`,
    'construction',
  );
  return { success: true, camp: refreshCampProgress(next) };
}
// Potential per staffed worker; food fulfillment is applied once in campSupply.
export function campProductivity(camp: HumanCamp): Record<CampJob, number> {
  return {
    spinning: 0,
    weaving: 0, // Discrete paid jobs, rather than continuous yields.
    foraging:
      CAMP.foragingPerWorker * (has(camp, 'human.flint_flaking') ? 2 : 1),
    farming:
      CAMP.farmingPerWorker *
      (has(camp, 'human.seed_selection') ? 2 : 1) *
      (has(camp, 'human.irrigation') && staffed(camp, 'stoneworking') > 0
        ? 1.5
        : 1),
    woodcutting:
      ((camp.buildings['human.wood_camp'] ?? 0) > 0
        ? CAMP.improvedWoodPerWorker
        : CAMP.woodPerWorker) *
      (1 + Math.max(0, (camp.buildings['human.wood_camp'] ?? 0) - 1) * 0.1) *
      (has(camp, 'human.cordage') ? 1.25 : 1) *
      (1 + 0.05 * (camp.buildings['human.pack_workshop'] ?? 0)),
    stoneworking:
      CAMP.stonePerWorker *
      (has(camp, 'human.hafted_tools') ? 2 : 1) *
      (1 + 0.05 * (camp.buildings['human.pack_workshop'] ?? 0)),
    observing:
      CAMP.observingPerWorker *
      (has(camp, 'human.oral_tradition') ? 1.5 : 1) *
      (has(camp, 'human.apprenticeship') && studyWorkers(camp) > 0 ? 2 : 1),
    studying:
      CAMP.studyingPerWorker *
      (has(camp, 'human.controlled_firing') ? 1.25 : 1) *
      (has(camp, 'human.written_records') ? 1.5 : 1),
  };
}
export function campSupply(camp: HumanCamp) {
  const yieldPerWorker = campProductivity(camp);
  const food =
    staffed(camp, 'foraging') * yieldPerWorker.foraging +
    staffed(camp, 'farming') * yieldPerWorker.farming;
  const demand = camp.resources.population * CAMP.foodPerPerson;
  const fulfillment =
    demand === 0
      ? 1
      : Math.min(
          1,
          (camp.resources.food + (food * CAMP.stepMs) / 1000) /
            ((demand * CAMP.stepMs) / 1000),
        );
  return {
    food,
    demand,
    fulfillment,
    wood:
      staffed(camp, 'woodcutting') * yieldPerWorker.woodcutting * fulfillment,
    stone:
      staffed(camp, 'stoneworking') * yieldPerWorker.stoneworking * fulfillment,
    knowledge:
      (staffed(camp, 'observing') * yieldPerWorker.observing +
        studyWorkers(camp) * yieldPerWorker.studying) *
      fulfillment,
    fibre: has(camp, 'human.fibre_processing')
      ? staffed(camp, 'foraging') * 0.1 * fulfillment
      : 0,
    foodNet: food - demand,
  };
}
export function campCapacity(camp: HumanCamp): Record<CampResource, number> {
  const containers =
    1.6 ** (camp.buildings['human.storeyard'] ?? 0) *
    1.4 ** (camp.buildings['human.storehouse'] ?? 0) *
    (has(camp, 'human.baskets') ? 2 : 1) *
    (has(camp, 'human.clay_preparation') ? 1.25 : 1) *
    (has(camp, 'human.pottery') ? 2 : 1);
  return {
    food: Math.min(
      safe,
      CAMP.foodCap +
        (CAMP.granaryFoodCap - CAMP.foodCap) *
          (camp.buildings['human.granary'] ?? 0) *
          (has(camp, 'human.pottery') ? 2 : 1),
    ),
    bricks: Math.min(safe, 40 * containers),
    fibre: Math.min(safe, 40 * containers),
    yarn: Math.min(safe, 40 * containers),
    cloth: Math.min(safe, 40 * containers),
    wood: Math.min(safe, CAMP.woodCap * containers),
    stone: Math.min(safe, CAMP.stoneCap * containers),
    knowledge: Math.min(
      safe,
      CAMP.knowledgeCap +
        Math.max(0, (camp.buildings['human.hearth'] ?? 0) - 1) * 25 +
        (camp.buildings['human.archive'] ?? 0) *
          50 *
          (has(camp, 'human.written_records') ? 2 : 1) +
        (camp.buildings['human.library'] ?? 0) * 75,
    ),
  };
}
function eligibleDiscovery(camp: HumanCamp, id: DiscoveryId) {
  const definition = discoveries.find((d) => d.id === id);
  if (definition?.requires)
    return (
      (id !== 'human.masonry' || (camp.produced.bricks ?? 0) >= 4) &&
      (!['human.loom_weaving', 'human.spindle_whorls'].includes(id) ||
        (camp.produced.yarn ?? 0) >= 4) &&
      (!['human.loom_weights', 'human.tailoring', 'human.pack_making'].includes(
        id,
      ) ||
        (camp.produced.cloth ?? 0) >= 4) &&
      (!definition.village ||
        camp.settlementProgress?.villageEstablished === true) &&
      definition.requires.every((req) => has(camp, req))
    );
  switch (id) {
    case 'human.stoneworking':
      return workerSlots(camp, 'observing') > 0;
    case 'human.cultivation':
      return (
        camp.discoveries['human.stoneworking'] === true &&
        camp.produced.food + 1e-9 >= 30
      );
    case 'human.toolmaking':
      return (
        camp.discoveries['human.stoneworking'] === true &&
        camp.produced.stone + 1e-9 >= 8
      );
    case 'human.food_storage':
      return camp.discoveries['human.cultivation'] === true;
    case 'human.cooperation':
      return (
        camp.discoveries['human.cultivation'] === true &&
        Math.max(
          camp.resources.population,
          camp.settlementProgress?.populationPeak ?? 0,
        ) >= 8
      );
  }
  return false;
}
export function discoveryAvailable(camp: HumanCamp, id: DiscoveryId) {
  return (
    camp.settlementProgress?.revealedDiscoveries[id] === true ||
    eligibleDiscovery(camp, id)
  );
}
export function canDiscover(camp: HumanCamp, id: DiscoveryId) {
  const definition = discoveries.find((d) => d.id === id);
  return (
    !!definition &&
    camp.discoveries[id] !== true &&
    discoveryAvailable(camp, id) &&
    (!definition.requires || eligibleDiscovery(camp, id)) &&
    camp.resources.knowledge >= definition.knowledge
  );
}
export function discoverCamp(
  camp: HumanCamp,
  id: DiscoveryId,
): { success: boolean; camp: HumanCamp } {
  if (!canDiscover(camp, id)) return { success: false, camp };
  const definition = discoveries.find((d) => d.id === id)!;
  return {
    success: true,
    camp: refreshCampProgress(
      activity(
        {
          ...camp,
          resources: {
            ...camp.resources,
            knowledge: camp.resources.knowledge - definition.knowledge,
          },
          discoveries: { ...camp.discoveries, [id]: true },
          housing: Math.min(
            safe,
            campHousing(camp) +
              (id === 'human.timber_joinery'
                ? 2 * (camp.buildings['human.shelter'] ?? 0)
                : id === 'human.bonded_brickwork'
                  ? 2 * (camp.buildings['human.brick_house'] ?? 0)
                  : 0),
          ),
          discoveryRecord: {
            ...camp.discoveryRecord,
            [id]: {
              time: camp.simulationSeconds,
              population: camp.resources.population,
              jobs: Object.fromEntries(
                [...Object.keys(camp.workers), 'kiln_tending'].flatMap(
                  (job) => {
                    const count =
                      job === 'kiln_tending'
                        ? kilnCrew(camp)
                        : job === 'spinning' || job === 'weaving'
                          ? camp.textileWork?.kind === job
                            ? textileCrew(camp)
                            : 0
                          : job === 'studying'
                            ? studyWorkers(camp)
                            : staffed(camp, job as CampJob);
                    return count > 0 &&
                      (['foraging', 'farming'].includes(job) ||
                        campSupply(camp).fulfillment > 0)
                      ? [[job, count]]
                      : [];
                  },
                ),
              ),
            },
          },
        },
        `Discovered ${definition.name}.`,
        'upgrade',
      ),
    ),
  };
}
export function refreshCampProgress(camp: HumanCamp): HumanCamp {
  const old = camp.settlementProgress;
  const revealed = { ...(old?.revealedDiscoveries ?? {}) };
  let changed = false;
  for (const d of discoveries)
    if (
      (camp.discoveries[d.id] === true || eligibleDiscovery(camp, d.id)) &&
      revealed[d.id] !== true
    ) {
      revealed[d.id] = true;
      changed = true;
    }
  const populationPeak = Math.max(
    camp.resources.population,
    old?.populationPeak ?? 0,
  );
  const villageEstablished =
    old?.villageEstablished === true ||
    ((camp.buildings['human.meeting_hall'] ?? 0) > 0 &&
      camp.resources.population >= 8 &&
      staffed(camp, 'foraging') + staffed(camp, 'farming') > 0 &&
      campSupply(camp).foodNet >= -1e-10);
  if (
    old &&
    old.populationPeak === populationPeak &&
    old.villageEstablished === villageEstablished &&
    !changed
  )
    return camp;
  const next = {
    ...camp,
    settlementProgress: {
      ...old,
      revealedDiscoveries: revealed,
      populationPeak,
      villageEstablished,
    },
  };
  return villageEstablished && !old?.villageEstablished
    ? activity(next, 'Village established.', 'milestone')
    : next;
}
function stock(current: number, delta: number, cap: number) {
  // Cap new gains, never delete an older over-cap holding.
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
    supply = campSupply(camp),
    caps = campCapacity(camp);
  const fibre = stock(campStock(camp, 'fibre'), supply.fibre * dt, caps.fibre);
  const gatheredFibre = Math.max(0, fibre - campStock(camp, 'fibre'));
  const next: HumanCamp = {
    ...camp,
    resources: {
      ...camp.resources,
      ...(camp.resources.fibre !== undefined || gatheredFibre > 0
        ? { fibre }
        : {}),
      food: stock(camp.resources.food, supply.foodNet * dt, caps.food),
      wood: stock(camp.resources.wood, supply.wood * dt, caps.wood),
      stone: stock(camp.resources.stone, supply.stone * dt, caps.stone),
      knowledge: stock(
        camp.resources.knowledge,
        supply.knowledge * dt,
        caps.knowledge,
      ),
    },
    housing: campHousing(camp),
    simulationSeconds: Math.min(safe, camp.simulationSeconds + dt),
    produced: {
      ...camp.produced,
      ...(gatheredFibre > 0
        ? { fibre: Math.min(safe, (camp.produced.fibre ?? 0) + gatheredFibre) }
        : {}),
      food: Math.min(safe, camp.produced.food + supply.food * dt),
      stone: Math.min(safe, camp.produced.stone + supply.stone * dt),
    },
    arrivalProgressMs:
      arrivalStatus(camp) === 'ready'
        ? camp.arrivalProgressMs + CAMP.stepMs
        : 0,
  };
  if (next.arrivalProgressMs >= CAMP.arrivalMs) {
    next.arrivalProgressMs = 0;
    next.resources.population++;
    return refreshCampProgress(
      activity(next, 'A new worker joined the camp.', 'milestone'),
    );
  }
  return refreshCampProgress(next);
}
export function advanceCamp(camp: HumanCamp, elapsedMs: number): HumanCamp {
  if (!Number.isSafeInteger(elapsedMs) || elapsedMs < 0)
    throw new RangeError('Invalid settlement duration');
  const total = elapsedMs + camp.remainderMs;
  if (!Number.isSafeInteger(total))
    throw new RangeError('Settlement duration overflow');
  let next = camp;
  for (let i = 0; i < Math.floor(total / CAMP.stepMs); i++) {
    const previous = next;
    next = stepCamp(next);
    next = advanceFiring(previous, next);
    next = advanceTextiles(previous, next);
    next = advanceCampEvents(next, campCapacity(next));
  }
  return { ...next, remainderMs: total % CAMP.stepMs };
}
// Continuous production/upkeep; event windfalls and choice payments are logged separately.
export function campRates(camp: HumanCamp): Record<CampResource, number> {
  const next = stepCamp(camp),
    dt = CAMP.stepMs / 1000;
  return {
    fibre: (campStock(next, 'fibre') - campStock(camp, 'fibre')) / dt,
    yarn: 0,
    cloth: 0, // Paid batch completions are not continuous rates.
    bricks: 0, // Fired batches are discrete payouts, never a continuous rate.
    food: (next.resources.food - camp.resources.food) / dt,
    wood: (next.resources.wood - camp.resources.wood) / dt,
    stone: (next.resources.stone - camp.resources.stone) / dt,
    knowledge: (next.resources.knowledge - camp.resources.knowledge) / dt,
  };
}

export function kilnCrew(camp: HumanCamp) {
  return camp.firing && camp.firing.workLeft > 0
    ? Math.min(camp.buildings['human.kiln'] ?? 0, staffed(camp, 'studying'))
    : 0;
}
export const studyWorkers = (camp: HumanCamp) =>
  Math.max(0, staffed(camp, 'studying') - kilnCrew(camp));
export function firingPreview(camp: HumanCamp, batches: number) {
  const insulated = has(camp, 'human.insulated_kilns');
  const wood = batches * (insulated ? 4 : 6),
    output = batches * 4,
    work = batches * (insulated ? 24 : 30);
  const crew = Math.min(
    camp.buildings['human.kiln'] ?? 0,
    staffed(camp, 'studying'),
  );
  return {
    wood,
    output,
    work,
    crew,
    canStart:
      [1, 5, 25].includes(batches) &&
      !camp.firing &&
      has(camp, 'human.brick_firing') &&
      crew > 0 &&
      campSupply(camp).fulfillment > 0 &&
      camp.resources.wood >= wood &&
      campCapacity(camp).bricks - campStock(camp, 'bricks') >= output,
  };
}
export function startFiring(camp: HumanCamp, batches: number): HumanCamp {
  const preview = firingPreview(camp, batches);
  if (!preview.canStart) return camp;
  return activity(
    {
      ...camp,
      resources: {
        ...camp.resources,
        wood: camp.resources.wood - preview.wood,
      },
      firing: {
        version: 1,
        batches: batches as 1 | 5 | 25,
        output: preview.output,
        workLeft: preview.work,
        woodPaid: preview.wood,
      },
    },
    `Started firing ${preview.output} Bricks; paid ${preview.wood} Wood.`,
    'construction',
  );
}
function advanceFiring(previous: HumanCamp, next: HumanCamp): HumanCamp {
  if (!previous.firing) return next;
  const job = previous.firing;
  const workLeft = Math.max(
    0,
    job.workLeft -
      (kilnCrew(previous) * campSupply(previous).fulfillment * CAMP.stepMs) /
        1000,
  );
  if (workLeft > 1e-9) return { ...next, firing: { ...job, workLeft } };
  if (campCapacity(next).bricks - campStock(next, 'bricks') + 1e-9 < job.output)
    return { ...next, firing: { ...job, workLeft: 0 } };
  const completed = {
    ...next,
    produced: {
      ...next.produced,
      bricks: Math.min(safe, (next.produced.bricks ?? 0) + job.output),
    },
    resources: {
      ...next.resources,
      bricks: campStock(next, 'bricks') + job.output,
    },
  };
  delete completed.firing;
  return refreshCampProgress(
    activity(completed, `Fired ${job.output} Bricks.`, 'construction'),
  );
}

export function textileCrew(camp: HumanCamp) {
  const job = camp.textileWork;
  return job && job.workLeft > 0 ? staffed(camp, job.kind) : 0;
}
export function textilePreview(
  camp: HumanCamp,
  kind: TextileKind,
  batches: number,
) {
  const spinning = kind === 'spinning';
  const input = spinning ? ('fibre' as const) : ('yarn' as const);
  const output = spinning ? ('yarn' as const) : ('cloth' as const);
  const inputAmount = (spinning ? 8 : 4) * batches,
    outputAmount = 4 * batches;
  const work =
    batches *
    (spinning
      ? has(camp, 'human.spindle_whorls')
        ? 20
        : 30
      : has(camp, 'human.loom_weights')
        ? 30
        : 40);
  const crew = staffed(camp, kind);
  return {
    input,
    output,
    inputAmount,
    outputAmount,
    work,
    crew,
    canStart:
      ['spinning', 'weaving'].includes(kind) &&
      [1, 5, 25].includes(batches) &&
      !camp.textileWork &&
      has(camp, spinning ? 'human.hand_spinning' : 'human.loom_weaving') &&
      crew > 0 &&
      campSupply(camp).fulfillment > 0 &&
      campStock(camp, input) >= inputAmount &&
      campCapacity(camp)[output] - campStock(camp, output) >= outputAmount,
  };
}
export function startTextileWork(
  camp: HumanCamp,
  kind: TextileKind,
  batches: number,
): HumanCamp {
  const preview = textilePreview(camp, kind, batches);
  if (!preview.canStart) return camp;
  return activity(
    {
      ...camp,
      resources: {
        ...camp.resources,
        [preview.input]: campStock(camp, preview.input) - preview.inputAmount,
      },
      textileWork: {
        version: 1,
        kind,
        batches: batches as 1 | 5 | 25,
        inputPaid: preview.inputAmount,
        output: preview.outputAmount,
        workLeft: preview.work,
      },
    },
    `Started ${kind}: paid ${preview.inputAmount} ${preview.input} for ${preview.outputAmount} ${preview.output}.`,
    'construction',
  );
}
function advanceTextiles(previous: HumanCamp, next: HumanCamp): HumanCamp {
  const job = previous.textileWork;
  if (!job) return next;
  const output = job.kind === 'spinning' ? 'yarn' : 'cloth';
  const workLeft = Math.max(
    0,
    job.workLeft -
      (textileCrew(previous) * campSupply(previous).fulfillment * CAMP.stepMs) /
        1000,
  );
  if (workLeft > 1e-9) return { ...next, textileWork: { ...job, workLeft } };
  if (campCapacity(next)[output] - campStock(next, output) + 1e-9 < job.output)
    return { ...next, textileWork: { ...job, workLeft: 0 } };
  const complete = {
    ...next,
    resources: {
      ...next.resources,
      [output]: campStock(next, output) + job.output,
    },
    produced: {
      ...next.produced,
      [output]: Math.min(safe, (next.produced[output] ?? 0) + job.output),
    },
  };
  delete complete.textileWork;
  return refreshCampProgress(
    activity(complete, `Made ${job.output} ${output}.`, 'construction'),
  );
}
