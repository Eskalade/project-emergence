import { mark, reviewStudies, archive, observeHeritage } from './heritage';
import { mandate, councilFocus } from './campaign';
import { applyFocus } from './counsel';
import { dispatchMandate, takeOver } from './delegation';
import { horizon, recordCall } from './council';
import {
  remember,
  delivered,
  sampleSeconds,
  type Sample,
  type Wait,
} from './memory';
import { objectivePlan } from './objectivePlan';
import { complete, projectSpeed } from './projects';
import {
  activeOrders,
  lane,
  laneJob,
  sectorFor,
  site,
  setOrder,
  sectorIds,
} from './lines';
import {
  coverage,
  emptyOrbit,
  launchTerms,
  missions,
  type Mission,
} from './orbit';
import { dispatch } from './grid';
import {
  decide,
  goals,
  frameTicks,
  minimumFrames,
  maxFrames,
  type Frame,
  type Ledger,
  type Goal,
  type Targets,
  type Stand,
} from './forestry';
import { lessons } from '../content/chronicle';
import { observeVillage } from './chronicle';
import {
  routes,
  destination,
  type Partner,
  type Caravan,
} from '../content/trade';
import {
  recipes,
  queueLimit,
  type Workshop,
  type PlannedOrder,
  type StockRule,
  orderTerms,
  validGuard,
  reserves,
  products,
  type Product,
  type ManufacturingOrder,
} from '../content/manufacturing';
import { advanceCampEvents } from './campEvents';
import {
  CAMP,
  campBuildings,
  campJobs,
  discoveries,
  type CampBuildingId,
  type CampJob,
  type DiscoveryId,
  type CampResource,
  FOOD_UPKEEP_EXEMPT,
  foodBuildingUpkeep,
} from '../content/settlement';
import type { HumanCamp } from './campaign';
const safe = Number.MAX_SAFE_INTEGER;
// Track B: sustained starvation costs a villager every STARVATION_THRESHOLD_S.
// A starving camp has foodNet < 0, so it cannot reach the arrival timer in the
// same step — decline and growth never both fire.
const STARVATION_THRESHOLD_S = 30;
const has = (camp: HumanCamp, id: DiscoveryId) => camp.discoveries[id] === true;
// Provisional plaster coverage: a lime-washed wall seals moisture and pest
// ingress, so the per-building storage bonus is a tunable model of that benefit.
const PLASTER_FOOD_PER_GRANARY = 180;
const PLASTER_KNOWN_PER_ARCHIVE = 100;
// Power (industrial+ era): a generic, reusable model of a fueled power source.
// A source is a set of identical buildings that, while fed by their input,
// generate a *rate* of a Power resource (running units x powerPerUnit) and, up
// to a rate cap, apply a multiplicative bonus to one productivity line. Run the
// input out and the running units drop to zero, the multiplier collapses, and
// the line reverts to manual — so the skill lives in fuel/input logistics,
// never removed. Power here is the generation *rate* (running units), which
// drives the multiplier; the Power resource is the cumulative stock shown in the
// HUD, capped in campCapacity. The core is era-agnostic; each era binds its own
// PowerConfig (see STEAM_POWER_CONFIG). Coefficients are provisional, pinned by
// tests. This is the single surface reused by Steam (Mechanical Power),
// Electricity (Electrical Power) and Computing (Computing Power).
interface PowerConfig {
  /** Stable id, e.g. 'steam' | 'electricity' | 'computing'. */
  readonly id: string;
  /** Buildings that generate this power; their camp counts are summed. */
  readonly buildings: readonly CampBuildingId[];
  /** Input resource drained by running units; absent => infinite input (hydro/wind). */
  readonly input?: keyof HumanCamp['resources'];
  /** Power rate generated per running unit per second. */
  readonly powerPerUnit: number;
  /** Cap on the power rate that drives the multiplier (the multiplier saturates here). */
  readonly rateCap: number;
  /** Multiplier per unit of available power: 1 + min(power, rateCap) x multiplier. */
  readonly multiplier: number;
  /** Input drained per running unit per second. */
  readonly inputPerUnit: number;
  /** Cap on the banked Power resource stock. */
  readonly stockCap: number;
  /** Productivity line the multiplier (and automated output) applies to. */
  readonly line: CampJob;
  /** Extra output folded into the line per running unit (0 => multiplier-only). */
  readonly automated: (running: number) => number;
  /** True when the input is the line's own resource, so its drain nets the line rate. */
  readonly drainLine: boolean;
}

/** Generation/stall/multiplier state for one powered source, this step. */
function machineCount(camp: HumanCamp, cfg: PowerConfig) {
  return cfg.buildings.reduce(
    (total, id) => total + (camp.buildings[id] ?? 0),
    0,
  );
}
function powerState(camp: HumanCamp, cfg: PowerConfig) {
  const buildings = machineCount(camp, cfg);
  // No source built, or its input is exhausted: idle. Power 0, multiplier 1,
  // nothing automated, no input drain — the line reverts to manual.
  if (buildings === 0 || (cfg.input && (camp.resources[cfg.input] ?? 0) <= 0))
    return {
      running: 0,
      power: 0,
      multiplier: 1,
      automated: 0,
      drain: 0,
    };
  // Share opening stock proportionally. Fuel generated this step is available next step.
  const demand = cfg.input
    ? [
        STEAM_POWER_CONFIG,
        ELECTRICITY_POWER_CONFIG,
        COMPUTING_POWER_CONFIG,
      ].reduce(
        (sum, source) =>
          source.input === cfg.input
            ? sum + machineCount(camp, source) * source.inputPerUnit
            : sum,
        0,
      )
    : 0;
  const fraction =
    cfg.input && demand > 0
      ? Math.min(
          1,
          (camp.resources[cfg.input] ?? 0) / ((demand * CAMP.stepMs) / 1000),
        )
      : 1;
  const running = buildings * fraction;
  const power = running * cfg.powerPerUnit;
  const multiplier = 1 + Math.min(power, cfg.rateCap) * cfg.multiplier;
  const out = {
    running,
    power,
    multiplier,
    automated: cfg.automated(running),
    // Line drain resolved here: a fuel-fed source burns its input into the
    // multiplied line (drainLine) and campSupply subtracts it; an infinite-input
    // source (hydro/wind, drainLine false) drains nothing.
    drain: cfg.drainLine ? running * cfg.inputPerUnit : 0,
  };
  return out;
}

// Steam Power (the era's first power): a fueled steam engine automates Woodcutting
// and generates Mechanical Power. Engines burn Wood (the fuel == the multiplied
// line, so its drain nets the wood rate); run the Wood out and the engine stalls.
// Coefficients provisional, pinned by tests.
const STEAM_POWER_CONFIG: PowerConfig = {
  id: 'steam',
  buildings: ['human.steam_engine'],
  input: 'wood',
  powerPerUnit: 1,
  rateCap: 10,
  multiplier: 0.1,
  inputPerUnit: 0.1,
  stockCap: 100,
  line: 'woodcutting',
  automated: (running) => running * CAMP.improvedWoodPerWorker,
  drainLine: true,
};
// Electricity (the era's second power): a fuel-fired Power Plant burns Wood to
// generate Electrical Power and multiplies Quarrying (stoneworking). Factories
// that would automate a line directly are deferred, so automated output is 0 —
// the multiplier alone carries the era's exponential gain. Wood is the fuel for
// this slice (coal is later), and its burn nets against the wood stock just like
// the steam engine, so the decision is fuel logistics, never removed. Same
// coefficients as steam — the ×2 cap and fuel drain are the arc's shared curve.
const ELECTRICITY_POWER_CONFIG: PowerConfig = {
  id: 'electricity',
  buildings: ['human.power_plant'],
  input: 'wood',
  powerPerUnit: 1,
  rateCap: 10,
  multiplier: 0.1,
  inputPerUnit: 0.1,
  stockCap: 100,
  line: 'stoneworking',
  automated: () => 0,
  drainLine: true,
};
// Computing (the post-electricity era): a Semiconductor Fab on Electrical Power
// and purified silicon generates Computing Power, multiplies the knowledge
// (research) line, and automates the observing job — additive knowledge output,
// the analog of the Steam engine automating Woodcutting. Power is the generation
// rate driving the multiplier and the automation; the power stock is banked in
// campCapacity. Running the Electrical grid out stalls the fab — the multiplier
// collapses and automation stops — so skill lives in grid logistics, never
// removed. The input (electrical) is not a multiplied line, so the fab's
// electrical draw is netted against the grid rate in campSupply rather than
// through drainLine (which burns the wood fuel line). Coefficients provisional,
// pinned by tests — the shared ×2 cap curve matches Steam/Electricity.
const COMPUTING_POWER_CONFIG: PowerConfig = {
  id: 'computing',
  buildings: ['human.semiconductor_fab'],
  input: 'electricalPower',
  powerPerUnit: 1,
  rateCap: 10,
  multiplier: 0.1,
  inputPerUnit: 0.1,
  stockCap: 100,
  line: 'observing',
  automated: (running) => running * CAMP.observingPerWorker,
  drainLine: false,
};
const shelterPlaces = (camp: HumanCamp) =>
  has(camp, 'human.timber_joinery') ? 4 : CAMP.shelterHousing;
const brickHousePlaces = (camp: HumanCamp) =>
  (has(camp, 'human.bonded_brickwork') ? 8 : 6) +
  (has(camp, 'human.limecrete') ? 2 : 0) +
  (has(camp, 'human.timber_trusses') ? 1 : 0) +
  (has(camp, 'human.vault') ? 1 : 0) +
  (has(camp, 'human.dome') ? 1 : 0) +
  (has(camp, 'human.flying_buttress') ? 1 : 0) +
  (has(camp, 'human.ribbed_vault') ? 2 : 0);
const STONE_STORE_CAPACITY = 100;
const rubbleHousePlaces = (camp: HumanCamp) =>
  has(camp, 'human.arches') ? 6 : 4;
const buildingHousing = (camp: HumanCamp, id: CampBuildingId) =>
  id === 'human.shelter'
    ? shelterPlaces(camp)
    : id === 'human.brick_house'
      ? brickHousePlaces(camp)
      : id === 'human.rubble_house'
        ? rubbleHousePlaces(camp)
        : id === 'human.row_houses'
          ? 8
          : id === 'human.woven_cabin'
            ? 6
            : 0;
export const campStock = (camp: HumanCamp, id: CampResource) =>
  camp.resources[id] ?? 0;
export function campHousing(camp: HumanCamp) {
  return Math.max(
    camp.housing,
    Math.min(
      safe,
      CAMP.baseHousing +
        8 * (camp.buildings['human.row_houses'] ?? 0) +
        shelterPlaces(camp) * (camp.buildings['human.shelter'] ?? 0) +
        brickHousePlaces(camp) * (camp.buildings['human.brick_house'] ?? 0) +
        rubbleHousePlaces(camp) * (camp.buildings['human.rubble_house'] ?? 0) +
        // Cement branch: iron rebar reinforces the village; each structure yard
        // houses more, but only once reinforced concrete is researched.
        (camp.buildings['human.rebar_yard'] ?? 0) *
          (has(camp, 'human.reinforced_concrete') ? 2 : 0) +
        // Choose-your-tradition: bracket carpentry and pillared halls enclose
        // more people without heavier walls.
        (has(camp, 'human.dougong_bracketing') ? 4 : 0) +
        (has(camp, 'human.pillared_halls') ? 6 : 0),
    ),
  );
}
export function freeWorkers(camp: HumanCamp) {
  return (
    camp.resources.population -
    Object.values(camp.workers).reduce((a, b) => a + b, 0)
  );
}
export function workerSlots(camp: HumanCamp, job: string): number {
  switch (job) {
    case 'foraging':
    case 'woodcutting':
      return safe;
    case 'observing':
      return (
        (camp.buildings['human.hearth'] ?? 0) +
        (camp.buildings['human.society'] ?? 0)
      );
    case 'studying':
      return Math.min(
        safe,
        (camp.buildings['human.workshop'] ?? 0) +
          (camp.buildings['human.computer_centre'] ?? 0) +
          2 * (camp.buildings['human.library'] ?? 0) +
          (camp.buildings['human.school'] ?? 0) +
          2 * (camp.buildings['human.university'] ?? 0) +
          (camp.buildings['human.laboratory'] ?? 0) +
          (camp.buildings['human.instrument_works'] ?? 0),
      );
    case 'stoneworking':
      return Math.min(
        safe,
        2 * (camp.buildings['human.stone_camp'] ?? 0) +
          (camp.buildings['human.metal_works'] ?? 0),
      );
    case 'farming':
      return Math.min(safe, 2 * (camp.buildings['human.farm'] ?? 0));
    default:
      return 0;
  }
}
export const staffed = (camp: HumanCamp, job: CampJob) =>
  Math.min(camp.workers[job], workerSlots(camp, job));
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
  const current = camp.workers[job as CampJob];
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
    fibre: price(definition.fibre ?? 0),
    concrete: price(definition.concrete ?? 0),
    ...(Object.fromEntries(
      products
        .filter((id) => definition[id])
        .map((id) => [id, price(definition[id]!)]),
    ) as Partial<Record<Product, number>>),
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
      ([key, n]) =>
        Number.isSafeInteger(n) && campStock(camp, key as CampResource) >= n,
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
function payMaterials(
  camp: HumanCamp,
  cost: ReadonlyArray<readonly [CampResource, number]>,
) {
  const resources = { ...camp.resources };
  for (const [key, n] of cost)
    if (n > 0) resources[key] = campStock(camp, key) - n;
  return resources;
}
export function buildCamp(
  camp: HumanCamp,
  id: CampBuildingId,
): { success: boolean; camp: HumanCamp } {
  if (!canBuildCamp(camp, id)) return { success: false, camp };
  const definition = campBuildings.find((b) => b.id === id)!,
    cost = campBuildingCost(camp, id);
  const withBuilding: HumanCamp = {
    ...camp,
    buildings: { ...camp.buildings, [id]: (camp.buildings[id] ?? 0) + 1 },
  };
  // Transfer the already paid batch on commissioning, including a blocked delivery.
  const job = camp.manufacturing;
  if (job && site(sectorFor(job.product)) === id) {
    delete withBuilding.manufacturing;
    withBuilding.parallel = { ...camp.parallel, [sectorFor(job.product)]: job };
  }
  const next = activity(
    {
      ...withBuilding,
      // Keep housing at the camp's full current capacity: a new building's
      // capacity is already folded into campHousing, so store that rather than
      // adding the marginal on top of the existing floor.
      housing: Math.min(safe, campHousing(withBuilding)),
      resources: payMaterials(
        camp,
        Object.entries(cost) as [CampResource, number][],
      ),
    },
    `Built ${definition.name}.`,
    'construction',
  );
  return { success: true, camp: refreshCampProgress(next) };
}
export function education(camp: HumanCamp) {
  const count = (id: CampBuildingId) => camp.buildings[id] ?? 0;
  const pairs = has(camp, 'human.printing')
    ? Math.min(count('human.library'), count('human.school'))
    : 0;
  const societies = Math.min(count('human.society'), count('human.university'));
  const labs = Math.min(studyWorkers(camp), count('human.laboratory'));
  const studyBonus =
    pairs * (has(camp, 'human.mathematics') ? 20 : 10) + societies * 15;
  return { pairs, societies, labs, studyBonus };
}
// Potential per staffed worker; food fulfillment is applied once in campSupply.
export function campProductivity(camp: HumanCamp): Record<CampJob, number> {
  const river = camp.chronicle?.river?.use;
  const specialists = (job: CampJob) =>
    has(camp, 'human.specialisation') && staffed(camp, job) >= 3 ? 1.15 : 1;
  const tools = 1 + 0.15 * (camp.buildings['human.tool_factory'] ?? 0);
  return {
    foraging:
      CAMP.foragingPerWorker * (has(camp, 'human.flint_flaking') ? 2 : 1) +
      (river === 'marsh' ? 0.2 : 0),
    farming:
      CAMP.farmingPerWorker *
      coverage(camp, 'crops') *
      (river === 'farms' ? 1.15 : 1) *
      (has(camp, 'human.natural_science') &&
      camp.buildings['human.university'] &&
      studyWorkers(camp) > 0
        ? 1.15
        : 1) *
      tools *
      (has(camp, 'human.seed_selection') ? 2 : 1) *
      (has(camp, 'human.irrigation') && staffed(camp, 'stoneworking') > 0
        ? 1.5
        : 1) *
      (has(camp, 'human.iron_tools') ? 1.1 : 1) *
      (has(camp, 'human.light_plough') ? 1.2 : 1) *
      (has(camp, 'human.draft_animals') ? 1.2 : 1) *
      (has(camp, 'human.heavy_plough') ? 1.5 : 1) *
      (has(camp, 'human.two_field_rotation') ? 1.2 : 1) *
      (has(camp, 'human.three_field_rotation') ? 1.25 : 1) *
      (has(camp, 'human.selective_breeding') ? 1.2 : 1) *
      // Choose-your-tradition: Mesoamerican terracing and floating gardens
      // push the same farms past the plough-and-rotation ceiling.
      (has(camp, 'human.terracing') ? 1.2 : 1) *
      (has(camp, 'human.chinampas') ? 1.25 : 1),
    woodcutting:
      specialists('woodcutting') *
      ((camp.buildings['human.wood_camp'] ?? 0) > 0
        ? CAMP.improvedWoodPerWorker
        : CAMP.woodPerWorker) *
      tools *
      (1 + Math.max(0, (camp.buildings['human.wood_camp'] ?? 0) - 1) * 0.1) *
      (has(camp, 'human.cordage') ? 1.25 : 1) *
      // A recently coppiced stand regrows; its cut shoots yield less wood until
      // the regrowth pause ends, the delayed cost of the present windfall.
      (regrowing(camp)
        ? has(camp, 'human.rotational_forestry')
          ? 0.75
          : 0.5
        : 1) *
      (has(camp, 'human.iron_tools') ? 1.2 : 1) *
      (has(camp, 'human.crucible_steel') ? 1.25 : 1),
    stoneworking:
      CAMP.stonePerWorker *
      specialists('stoneworking') *
      (has(camp, 'human.engineering') && camp.buildings['human.university']
        ? 1.15
        : 1) *
      tools *
      (has(camp, 'human.hafted_tools') ? 2 : 1) *
      (has(camp, 'human.copper_smelting') ? 1.1 : 1) *
      (has(camp, 'human.bronze_working') ? 1.5 : 1) *
      (has(camp, 'human.lead_bronze') ? 1.25 : 1) *
      (has(camp, 'human.iron_smelting') ? 1.5 : 1) *
      (has(camp, 'human.carbon_control') ? 1.2 : 1),
    observing:
      CAMP.observingPerWorker *
      (has(camp, 'human.oral_tradition') ? 1.5 : 1) *
      (has(camp, 'human.apprenticeship') && studyWorkers(camp) > 0 ? 2 : 1) *
      (has(camp, 'human.proto_writing') ? 1.25 : 1),
    studying:
      CAMP.studyingPerWorker *
      (1 + education(camp).studyBonus / 100) *
      (1 + 0.25 * (camp.buildings['human.instrument_works'] ?? 0)) *
      (has(camp, 'human.controlled_firing') ? 1.25 : 1) *
      (has(camp, 'human.written_records') ? 1.5 : 1) *
      (has(camp, 'human.alphabet') ? 1.25 : 1) *
      (has(camp, 'human.writing_materials') ? 1.15 : 1),
  };
}
function foodReserveCover(camp: HumanCamp, netDelta: number) {
  // During a fresh-food shortfall, the reserve covers the deficit so current
  // stock is not drained; it is depleted instead and never below zero.
  const reserved = campStock(camp, 'preserved');
  if (netDelta >= 0 || reserved <= 0) return 0;
  return Math.min(reserved, -netDelta);
}
export function campSupply(
  camp: HumanCamp,
  working = activeOrders(camp).some((j) => manufacturingCrew(camp, j) > 0),
) {
  const yieldPerWorker = campProductivity(camp);
  const ps = powerState(camp, STEAM_POWER_CONFIG);
  const ep = powerState(camp, ELECTRICITY_POWER_CONFIG);
  const cs = powerState(camp, COMPUTING_POWER_CONFIG);
  const { labs } = education(camp);
  const observers = staffed(camp, 'observing');
  const mechanical =
    ps.power + (camp.chronicle?.river?.use === 'mill' ? 0.25 : 0);
  const motorRoom = Math.max(
    0,
    ((STEAM_POWER_CONFIG.stockCap - campStock(camp, 'mechanicalPower')) *
      1000) /
      CAMP.stepMs -
      mechanical,
  );
  const grid = dispatch(
    camp,
    ep.power,
    cs.running * COMPUTING_POWER_CONFIG.inputPerUnit,
    machineCount(camp, COMPUTING_POWER_CONFIG) *
      COMPUTING_POWER_CONFIG.inputPerUnit,
    labs,
    observers,
    working,
    motorRoom,
    electricCapacity(camp),
  );
  const labKnowledge =
    grid.sent.labs +
    0.2 * labs +
    (has(camp, 'human.modelling') ? 0.4 * Math.min(labs, cs.running) : 0);
  const food =
    staffed(camp, 'foraging') * yieldPerWorker.foraging +
    staffed(camp, 'farming') * yieldPerWorker.farming;
  // Track B: village upkeep — every structure beyond shelter and the food
  // backbone costs a little Food each second, so expansion raises the food
  // floor even when the player is not watching. Only real buildings count, so
  // unrelated chapter fields stored in `buildings` (e.g. a past outpost) do not.
  let buildingUpkeep = 0;
  for (const building of campBuildings)
    if (!FOOD_UPKEEP_EXEMPT.has(building.id))
      buildingUpkeep += foodBuildingUpkeep * (camp.buildings[building.id] ?? 0);
  const demand =
    (camp.resources.population -
      0.2 * Math.min(camp.resources.population, grid.sent.cooling * 20)) *
      CAMP.foodPerPerson +
    buildingUpkeep;
  const foodNet = food - demand;
  // Track B: runway is a live countdown — while total food assets (fresh food
  // plus reserves) drain at −foodNet under a shortfall, buffer/−foodNet is the
  // exact seconds until starvation begins. Starvation itself only starts once
  // both food and reserves are gone.
  const buffer = camp.resources.food + (camp.resources.preserved ?? 0);
  const starving =
    camp.resources.food <= 1e-9 &&
    (camp.resources.preserved ?? 0) <= 0 &&
    foodNet < -1e-10;
  const runway =
    foodNet < -1e-10 ? buffer / -foodNet : Number.POSITIVE_INFINITY;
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
    buildingUpkeep,
    labKnowledge,
    grid,
    foodNet,
    starving,
    runway,
    fulfillment,
    wood:
      (staffed(camp, 'woodcutting') * yieldPerWorker.woodcutting +
        ps.automated) *
        ps.multiplier *
        fulfillment -
      ps.drain -
      ep.drain,
    stone:
      staffed(camp, 'stoneworking') *
      yieldPerWorker.stoneworking *
      fulfillment *
      ep.multiplier,
    knowledge:
      ((observers + 0.5 * Math.min(observers, grid.sent.homes * 8)) *
        yieldPerWorker.observing +
        (camp.tradition === 'teaching'
          ? 0.06 * Math.min(observers, studyWorkers(camp))
          : 0) +
        studyWorkers(camp) * yieldPerWorker.studying +
        cs.automated +
        labKnowledge) *
      fulfillment *
      cs.multiplier *
      coverage(camp, 'science'),
    mechanicalPower: mechanical + grid.sent.motors * 2,
    electricalPower: grid.net,
    computingPower:
      cs.power +
      0.5 * (camp.orbit?.moon ?? 0) * cs.running +
      0.5 * Math.min(cs.running, camp.buildings['human.server_rack'] ?? 0),
  };
}
function electricCapacity(c: HumanCamp) {
  return (
    ELECTRICITY_POWER_CONFIG.stockCap * (has(c, 'human.grid_storage') ? 2 : 1)
  );
}
export function campCapacity(camp: HumanCamp): Record<CampResource, number> {
  const containers =
    1.6 ** (camp.buildings['human.storeyard'] ?? 0) *
    1.4 ** (camp.buildings['human.storehouse'] ?? 0) *
    (has(camp, 'human.baskets') ? 2 : 1) *
    (has(camp, 'human.clay_preparation') ? 1.25 : 1) *
    (has(camp, 'human.pottery') ? 2 : 1) *
    (has(camp, 'human.glazed_ware') ? 1.25 : 1) *
    (has(camp, 'human.faience') ? 1.25 : 1) *
    (has(camp, 'human.glassmaking') ? 1.35 : 1);
  return {
    food: Math.min(
      safe,
      CAMP.foodCap +
        60 * (camp.buildings['human.cold_store'] ?? 0) +
        (has(camp, 'human.reserve_planning') ? 30 : 0) +
        25 * (camp.buildings['human.clinic'] ?? 0) +
        (CAMP.granaryFoodCap - CAMP.foodCap) *
          (camp.buildings['human.granary'] ?? 0) *
          (has(camp, 'human.pottery') ? 2 : 1) +
        (has(camp, 'human.plasterwork') ? PLASTER_FOOD_PER_GRANARY : 0) *
          (camp.buildings['human.granary'] ?? 0),
    ),
    mechanicalPower: Math.min(safe, STEAM_POWER_CONFIG.stockCap),
    electricalPower: electricCapacity(camp),
    computingPower: Math.min(
      safe,
      COMPUTING_POWER_CONFIG.stockCap +
        50 * (camp.buildings['human.computer_centre'] ?? 0),
    ),
    iron: Math.min(safe, 40 * containers),
    steel: Math.min(safe, 40 * containers),
    lumber: Math.min(safe, 40 * containers),
    parts: Math.min(safe, 40 * containers),
    paper: Math.min(safe, 60 * containers),
    books: Math.min(safe, 40 * containers),
    instruments: Math.min(safe, 40 * containers),
    relays: Math.min(safe, 40 * containers),
    circuits: Math.min(safe, 40 * containers),
    processors: Math.min(safe, 40 * containers),
    boosters: Math.min(safe, 40 * containers),
    payloads: Math.min(safe, 40 * containers),
    designs: Math.min(
      safe,
      40 * containers + 20 * (camp.buildings['human.data_archive'] ?? 0),
    ),
    motors: Math.min(safe, 40 * containers),
    bearings: Math.min(safe, 40 * containers),
    rails: Math.min(safe, 40 * containers),
    briquettes: Math.min(safe, 80 * containers),
    bricks: Math.min(safe, 40 * containers),
    charcoal: Math.min(safe, 40 * containers),
    lime: Math.min(safe, 40 * containers),
    concrete: Math.min(
      safe,
      (40 * containers +
        // Portland cement is the first true concrete binder; the Cement Kiln
        // and Concrete Mixer each enlarge concrete stores, and pre-stressing
        // lets a village bank far more.
        (has(camp, 'human.portland_cement') ? 40 : 0) +
        (camp.buildings['human.cement_kiln'] ?? 0) * 30 +
        (camp.buildings['human.concrete_mixer'] ?? 0) * 30) *
        (has(camp, 'human.prestress_concrete') ? 1.5 : 1),
    ),
    wood: Math.min(
      safe,
      CAMP.woodCap * containers +
        (has(camp, 'human.rotational_forestry')
          ? 20 * (camp.buildings['human.wood_camp'] ?? 0)
          : 0),
    ),
    stone: Math.min(
      safe,
      CAMP.stoneCap * containers +
        (camp.buildings['human.stone_store'] ?? 0) *
          STONE_STORE_CAPACITY *
          (has(camp, 'human.arches') ? 1.5 : 1),
    ),
    knowledge: Math.min(
      safe,
      CAMP.knowledgeCap +
        200 * (camp.buildings['human.data_archive'] ?? 0) +
        100 * (camp.buildings['human.university'] ?? 0) +
        Math.max(0, (camp.buildings['human.hearth'] ?? 0) - 1) * 25 +
        (camp.buildings['human.archive'] ?? 0) *
          50 *
          (has(camp, 'human.written_records') ? 2 : 1) +
        (camp.buildings['human.library'] ?? 0) * 75 +
        (has(camp, 'human.plasterwork') ? PLASTER_KNOWN_PER_ARCHIVE : 0) *
          (camp.buildings['human.archive'] ?? 0) +
        (has(camp, 'human.writing_materials') ? 150 : 0) +
        (has(camp, 'human.flying_buttress') ? 100 : 0) +
        (has(camp, 'human.ribbed_vault') ? 150 : 0) +
        // Choose-your-tradition: carved stelae and folded codices extend the
        // volume a village can record, on top of libraries and archives.
        (has(camp, 'human.stone_stelae') ? 100 : 0) +
        (has(camp, 'human.codex') ? 150 : 0),
    ),
    preserved: Math.min(
      safe,
      ((camp.buildings['human.drying_rack'] ?? 0) *
        (has(camp, 'human.reserve_planning') ? 30 : 20) +
        (camp.buildings['human.smokehouse'] ?? 0) * 40 +
        (camp.buildings['human.cellar'] ?? 0) * 90 +
        // Density headroom: salt-curing stocks lean-season food on top of
        // drying, smoking and sealed stores.
        (has(camp, 'human.curing') ? 60 : 0)) *
        (has(camp, 'human.fermentation') ? 1.5 : 1),
    ),
    fibre: Math.min(
      safe,
      ((camp.buildings['human.fibre_shed'] ?? 0) * FIBRE_CAPACITY_PER_SHED +
        // Cement branch: predictable hydraulic binder lifts a low-tier fibre
        // reserve before the village reaches high-temperature firing.
        (has(camp, 'human.hydraulic_lime') ? 30 : 0) +
        // Density headroom: tailoring fits more garment from less woven cloth.
        (has(camp, 'human.tailoring') ? 40 : 0)) *
        (has(camp, 'human.treating') ? 1.5 : 1),
    ),
  };
}
function eligibleDiscovery(camp: HumanCamp, id: DiscoveryId) {
  const definition = discoveries.find((d) => d.id === id);
  if (definition?.branch === 'Experience')
    return (
      !!camp.settlementProgress?.villageEstablished &&
      !!lessons
        .find((l) => l.id === id)
        ?.paths.some((p) => camp.chronicle?.records[p] !== undefined)
    );
  if (definition?.requires)
    return (
      (id !== 'human.market_days' || partnersServed(camp) >= 1) &&
      (id !== 'human.river_navigation' || partnersServed(camp) >= 2) &&
      (!definition.institution || !!camp.buildings[definition.institution]) &&
      (id !== 'human.precision_gauges' || (camp.produced.parts ?? 0) >= 4) &&
      (id !== 'human.masonry' || (camp.produced.bricks ?? 0) >= 4) &&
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
    case 'human.drying':
      return camp.settlementProgress?.villageEstablished === true;
    case 'human.fibre':
      return camp.settlementProgress?.villageEstablished === true;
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
  const withDiscovery: HumanCamp = {
    ...(camp.settlementProgress?.villageEstablished &&
    studyWorkers(camp) > 0 &&
    campSupply(camp).fulfillment > 0
      ? mark(reviewStudies(camp), 'scholarly', id)
      : camp),
    resources: {
      ...camp.resources,
      knowledge: camp.resources.knowledge - definition.knowledge,
    },
    discoveries: { ...camp.discoveries, [id]: true },
  };
  return {
    success: true,
    camp: refreshCampProgress(
      activity(
        {
          ...withDiscovery,
          // Housing reflects the camp's full current capacity, so a discovery
          // that widens the span of houses already standing is applied at once
          // rather than deferred to the next building.
          housing: Math.min(safe, campHousing(withDiscovery)),
          discoveryRecord: {
            ...camp.discoveryRecord,
            [id]: {
              time: camp.simulationSeconds,
              population: camp.resources.population,
              jobs: Object.fromEntries(
                [
                  ...Object.keys(camp.workers),
                  'kiln_tending',
                  'charcoal_tending',
                ].flatMap((job) => {
                  const count =
                    job === 'kiln_tending'
                      ? kilnCrew(camp)
                      : job === 'charcoal_tending'
                        ? charKilnCrew(camp)
                        : job === 'studying'
                          ? studyWorkers(camp)
                          : staffed(camp, job as CampJob);
                  return count > 0 &&
                    (['foraging', 'farming'].includes(job) ||
                      campSupply(camp).fulfillment > 0)
                    ? [[job, count]]
                    : [];
                }),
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
function stepCamp(camp: HumanCamp, supply = campSupply(camp)): HumanCamp {
  const dt = CAMP.stepMs / 1000,
    caps = campCapacity(camp),
    cover = foodReserveCover(camp, supply.foodNet * dt);
  // Track B: starvation pressure accumulates while fresh food and reserves are
  // both gone and demand still outruns production. It is weighted by how severe
  // the shortage is, so a total collapse bleeds people faster than a mild dip.
  const shortfallRatio =
    supply.demand <= 0
      ? 0
      : Math.max(0, Math.min(1, -supply.foodNet / supply.demand));
  const starvationProgress = supply.starving
    ? (camp.starvationProgress ?? 0) +
      (shortfallRatio * dt) /
        (1 + Math.min(1, 0.25 * (camp.buildings['human.clinic'] ?? 0)))
    : 0;
  const next: HumanCamp = {
    ...camp,
    starvationProgress,
    resources: {
      ...camp.resources,
      ...(supply.grid.burn > 0
        ? {
            briquettes: Math.max(
              0,
              campStock(camp, 'briquettes') - supply.grid.burn * dt,
            ),
          }
        : {}),
      food: stock(camp.resources.food, supply.foodNet * dt + cover, caps.food),
      wood: stock(camp.resources.wood, supply.wood * dt, caps.wood),
      stone: stock(camp.resources.stone, supply.stone * dt, caps.stone),
      knowledge: stock(
        camp.resources.knowledge,
        supply.knowledge * dt,
        caps.knowledge,
      ),
      mechanicalPower: stock(
        campStock(camp, 'mechanicalPower'),
        supply.mechanicalPower * dt,
        caps.mechanicalPower,
      ),
      electricalPower: stock(
        campStock(camp, 'electricalPower'),
        supply.electricalPower * dt,
        caps.electricalPower,
      ),
      computingPower: stock(
        campStock(camp, 'computingPower'),
        supply.computingPower * dt,
        caps.computingPower,
      ),
      ...(cover > 0
        ? { preserved: Math.max(0, campStock(camp, 'preserved') - cover) }
        : {}),
    },
    housing: campHousing(camp),
    simulationSeconds: Math.min(safe, camp.simulationSeconds + dt),
    produced: {
      ...camp.produced,
      food: Math.min(safe, camp.produced.food + supply.food * dt),
      stone: Math.min(safe, camp.produced.stone + supply.stone * dt),
    },
    arrivalProgressMs:
      arrivalStatus(camp) === 'ready'
        ? camp.arrivalProgressMs + CAMP.stepMs
        : 0,
  };
  // Track B: sustained starvation costs a villager once the pressure threshold
  // is reached; a starving camp cannot reach the arrival timer in the same step,
  // so decline and growth never both fire.
  if (
    supply.starving &&
    starvationProgress >= STARVATION_THRESHOLD_S &&
    camp.resources.population > 1
  ) {
    next.resources.population = camp.resources.population - 1;
    next.starvationProgress = 0;
  }
  if (next.arrivalProgressMs >= CAMP.arrivalMs) {
    next.arrivalProgressMs = 0;
    next.resources.population++;
    return refreshCampProgress(
      activity(next, 'A new worker joined the camp.', 'milestone'),
    );
  }
  return refreshCampProgress(next);
}
function stepProduction(
  previous: HumanCamp,
  supply: ReturnType<typeof campSupply>,
) {
  let next = stepCamp(previous, supply);
  next = advanceFiring(previous, next);
  next = advancePreserve(previous, next);
  next = advanceFibre(previous, next);
  next = advanceWoodland(previous, next);
  next = advanceCharcoal(previous, next);
  next = advanceLime(previous, next);
  for (const j of activeOrders(previous))
    next = advanceManufacturing(previous, next, j, supply);
  const boost = previous.works?.boost;
  if (
    boost &&
    supply.fulfillment &&
    activeOrders(previous).some(
      (j) =>
        !!j.robotic === (boost.id === 'control') &&
        manufacturingCrew(previous, j) > 0,
    )
  ) {
    const works = { version: 1 as const, ...next.works };
    if (boost.ticks === 1) delete works.boost;
    else works.boost = { ...boost, ticks: boost.ticks - 1 };
    next = { ...next, works };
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
  for (let i = 0; i < Math.floor(total / CAMP.stepMs); i++) {
    const previous = next[councilFocus] ? applyFocus(next) : next;
    const supply = campSupply(previous);
    next = stepProduction(previous, supply);
    if (previous.caravan)
      next = advanceTrade(next, previous.caravan, 'caravan');
    if (previous.orbit?.flight) next = advanceOrbit(next);
    if (previous.barge) next = advanceTrade(next, previous.barge, 'barge');
    const observed = observeVillage(previous, next, supply.foodNet);
    next =
      observed.history !== next.history
        ? refreshCampProgress(observed)
        : observed;
    next = observeHeritage(previous, next, supply.grid.short);
    next = advanceCampEvents(next, campCapacity(next));
    const beforeWorkshop = next.resources.wood;
    if (next[mandate]) next = dispatchMandate(next);
    else if (
      next.workshop &&
      (!next.manufacturing || sectorIds.some((s) => next.buildings[site(s)]))
    )
      next = runWorkshop(next);
    if (next.forestry)
      next = runForestry(
        recordForestry(previous, next, supply, beforeWorkshop),
      );
    if (
      next.settlementProgress?.villageEstablished &&
      Math.floor(next.simulationSeconds / sampleSeconds) >
        Math.floor(previous.simulationSeconds / sampleSeconds)
    ) {
      const sample = economicSample(next);
      sample.at =
        Math.floor(next.simulationSeconds / sampleSeconds) * sampleSeconds;
      next = remember(next, sample);
      if (sample.at % horizon === 0) {
        const { food, people } = forecastCamp(next);
        next = recordCall(next, { at: sample.at, food, people });
        const result = next.council?.history.at(-1);
        if (result && Math.abs(result.food - result.actualFood) > 0.01)
          next = archive(next, 'miss', result.food);
      }
    }
  }
  return { ...next, remainderMs: total % CAMP.stepMs };
}
// Continuous production/upkeep; event windfalls and choice payments are logged separately.
export function campRates(camp: HumanCamp): Record<CampResource, number> {
  const next = stepCamp(camp),
    dt = CAMP.stepMs / 1000;
  return {
    iron: 0,
    steel: 0,
    lumber: 0,
    parts: 0,
    paper: 0,
    books: 0,
    instruments: 0,
    motors: 0,
    relays: 0,
    circuits: 0,
    processors: 0,
    boosters: 0,
    payloads: 0,
    designs: 0,
    rails: 0,
    bearings: 0,
    briquettes:
      ((next.resources.briquettes ?? 0) - (camp.resources.briquettes ?? 0)) /
      dt,
    bricks: 0, // Fired batches are discrete payouts, never a continuous rate.
    charcoal: 0, // Burned batches are discrete payouts, never a continuous rate.
    lime: 0, // Burned batches are discrete payouts, never a continuous rate.
    concrete: 0, // Stored material, never a continuous rate.
    preserved: 0, // Preserved batches are discrete payouts, never a continuous rate.
    fibre: 0, // Prepared batches are discrete payouts, never a continuous rate.
    food: (next.resources.food - camp.resources.food) / dt,
    wood: (next.resources.wood - camp.resources.wood) / dt,
    stone: (next.resources.stone - camp.resources.stone) / dt,
    knowledge: (next.resources.knowledge - camp.resources.knowledge) / dt,
    mechanicalPower:
      ((next.resources.mechanicalPower ?? 0) -
        campStock(camp, 'mechanicalPower')) /
      dt,
    electricalPower:
      ((next.resources.electricalPower ?? 0) -
        campStock(camp, 'electricalPower')) /
      dt,
    computingPower:
      ((next.resources.computingPower ?? 0) -
        campStock(camp, 'computingPower')) /
      dt,
  };
}

export function kilnCrew(camp: HumanCamp) {
  return camp.firing && camp.firing.workLeft > 0
    ? Math.min(camp.buildings['human.kiln'] ?? 0, staffed(camp, 'studying'))
    : 0;
}
export function charKilnCrew(camp: HumanCamp) {
  return camp.charcoal && camp.charcoal.workLeft > 0
    ? Math.min(
        camp.buildings['human.char_kiln'] ?? 0,
        staffed(camp, 'studying') - kilnCrew(camp),
      )
    : 0;
}
export function limeCrew(camp: HumanCamp) {
  return camp.lime && camp.lime.workLeft > 0
    ? Math.min(
        camp.buildings['human.lime_kiln'] ?? 0,
        staffed(camp, 'studying') - kilnCrew(camp) - charKilnCrew(camp),
      )
    : 0;
}
export const studyWorkers = (camp: HumanCamp) =>
  Math.max(
    0,
    staffed(camp, 'studying') -
      kilnCrew(camp) -
      charKilnCrew(camp) -
      limeCrew(camp),
  );
export function firingPreview(
  camp: HumanCamp,
  batches: number,
  fuel: 'wood' | 'charcoal' = 'wood',
) {
  const insulated = has(camp, 'human.insulated_kilns');
  const wood = fuel === 'charcoal' ? 0 : batches * (insulated ? 4 : 6),
    charcoal = fuel === 'charcoal' ? batches * (insulated ? 4 : 6) : 0,
    output = batches * 4,
    work = batches * (insulated ? 24 : 30);
  const crew = Math.min(camp.buildings['human.kiln'] ?? 0, studyWorkers(camp));
  return {
    wood,
    charcoal,
    output,
    work,
    crew,
    canStart:
      [1, 5, 25].includes(batches) &&
      !camp.firing &&
      has(camp, 'human.brick_firing') &&
      crew > 0 &&
      campSupply(camp).fulfillment > 0 &&
      (fuel === 'charcoal'
        ? campStock(camp, 'charcoal') >= charcoal
        : camp.resources.wood >= wood) &&
      campCapacity(camp).bricks - campStock(camp, 'bricks') >= output,
  };
}
export function startFiring(
  camp: HumanCamp,
  batches: number,
  fuel: 'wood' | 'charcoal' = 'wood',
): HumanCamp {
  const preview = firingPreview(camp, batches, fuel);
  if (!preview.canStart) return camp;
  const paid =
    fuel === 'charcoal'
      ? { charcoal: camp.resources.charcoal! - preview.charcoal }
      : { wood: camp.resources.wood - preview.wood };
  return activity(
    {
      ...camp,
      resources: { ...camp.resources, ...paid },
      firing: {
        version: 1,
        batches: batches as 1 | 5 | 25,
        output: preview.output,
        workLeft: preview.work,
        woodPaid: fuel === 'charcoal' ? 0 : preview.wood,
        ...(fuel === 'charcoal' ? { charcoal: preview.charcoal } : {}),
      },
    },
    `Started firing ${preview.output} Bricks; paid ${
      fuel === 'charcoal' ? preview.charcoal : preview.wood
    } ${fuel === 'charcoal' ? 'Charcoal' : 'Wood'}.`,
    'construction',
  );
}

// Char Burning: a single Char Kiln tier, Study-tended like a firing kiln. Wood
// is paid up front as the kiln charge; the batch converts it into Charcoal, a
// denser ingredient used when firing bricks. One batch at a time; the output is
// credited only once there is room to hold it — present wood banked as a future
// firing ingredient.
const CHARCOAL_OUTPUT = 4;
const CHARCOAL_FUEL = 6;
const CHARCOAL_WORK = 30;
const CHARCOAL_BATCHES = [1, 5, 25];
const charKilnCount = (camp: HumanCamp) =>
  camp.buildings['human.char_kiln'] ?? 0;
export function charcoalPreview(camp: HumanCamp, batches: number) {
  if (charKilnCount(camp) === 0)
    return {
      wood: 0,
      charcoal: 0,
      output: 0,
      work: 0,
      crew: 0,
      canStart: false,
    };
  const output = batches * CHARCOAL_OUTPUT,
    wood = batches * CHARCOAL_FUEL,
    work = batches * CHARCOAL_WORK,
    crew = Math.min(charKilnCount(camp), studyWorkers(camp)),
    headroom = campCapacity(camp).charcoal - campStock(camp, 'charcoal');
  return {
    wood,
    charcoal: 0,
    output,
    work,
    crew,
    canStart:
      CHARCOAL_BATCHES.includes(batches) &&
      !camp.charcoal &&
      has(camp, 'human.charcoal') &&
      crew > 0 &&
      campSupply(camp).fulfillment > 0 &&
      camp.resources.wood >= wood &&
      headroom >= output,
  };
}
export function startCharcoal(camp: HumanCamp, batches: number): HumanCamp {
  const preview = charcoalPreview(camp, batches);
  if (!preview.canStart) return camp;
  return activity(
    {
      ...camp,
      resources: {
        ...camp.resources,
        wood: camp.resources.wood - preview.wood,
      },
      charcoal: {
        version: 1,
        batches: batches as 1 | 5 | 25,
        output: preview.output,
        workLeft: preview.work,
        woodPaid: preview.wood,
      },
    },
    `Prepared ${preview.output} Charcoal from Wood; paid ${preview.wood} Wood.`,
    'construction',
  );
}
function advanceCharcoal(previous: HumanCamp, next: HumanCamp): HumanCamp {
  if (!previous.charcoal) return next;
  const job = previous.charcoal,
    workLeft = Math.max(
      0,
      job.workLeft -
        (charKilnCrew(previous) *
          campSupply(previous).fulfillment *
          CAMP.stepMs) /
          1000,
    );
  if (workLeft > 1e-9) return { ...next, charcoal: { ...job, workLeft } };
  if (
    campCapacity(next).charcoal - campStock(next, 'charcoal') + 1e-9 <
    job.output
  )
    return { ...next, charcoal: { ...job, workLeft: 0 } };
  const completed = {
    ...next,
    resources: {
      ...next.resources,
      charcoal: campStock(next, 'charcoal') + job.output,
    },
  };
  delete completed.charcoal;
  return refreshCampProgress(
    activity(completed, `Prepared ${job.output} Charcoal.`, 'construction'),
  );
}

// Lime Burning: a single Lime Kiln tier, Study-tended like a firing kiln. Stone
// is paid up front as the kiln charge; the batch converts it into Lime, a
// binder for plaster and lime-concrete. One batch at a time; the output is
// credited only once there is room to hold it — present stone banked as a future
// lime, exactly as the char kiln banks wood as a future firing ingredient.
const LIME_OUTPUT = 4;
const LIME_STONE = 6;
const LIME_WORK = 30;
const LIME_BATCHES = [1, 5, 25];
const limeKilnCount = (camp: HumanCamp) =>
  camp.buildings['human.lime_kiln'] ?? 0;
export function limePreview(camp: HumanCamp, batches: number) {
  if (limeKilnCount(camp) === 0)
    return {
      stone: 0,
      lime: 0,
      output: 0,
      work: 0,
      crew: 0,
      canStart: false,
    };
  const output = batches * LIME_OUTPUT,
    stone = batches * LIME_STONE,
    work = batches * LIME_WORK,
    crew = camp.lime
      ? limeCrew(camp)
      : Math.min(limeKilnCount(camp), studyWorkers(camp)),
    headroom = campCapacity(camp).lime - campStock(camp, 'lime');
  return {
    stone,
    lime: 0,
    output,
    work,
    crew,
    canStart:
      LIME_BATCHES.includes(batches) &&
      !camp.lime &&
      has(camp, 'human.lime_burning') &&
      crew > 0 &&
      campSupply(camp).fulfillment > 0 &&
      camp.resources.stone >= stone &&
      headroom >= output,
  };
}
export function startLime(camp: HumanCamp, batches: number): HumanCamp {
  const preview = limePreview(camp, batches);
  if (!preview.canStart) return camp;
  return activity(
    {
      ...camp,
      resources: {
        ...camp.resources,
        stone: camp.resources.stone - preview.stone,
      },
      lime: {
        version: 1,
        batches: batches as 1 | 5 | 25,
        output: preview.output,
        workLeft: preview.work,
        stonePaid: preview.stone,
      },
    },
    `Prepared ${preview.output} Lime from Stone; paid ${preview.stone} Stone.`,
    'construction',
  );
}
function advanceLime(previous: HumanCamp, next: HumanCamp): HumanCamp {
  if (!previous.lime) return next;
  const job = previous.lime,
    workLeft = Math.max(
      0,
      job.workLeft -
        (limeCrew(previous) * campSupply(previous).fulfillment * CAMP.stepMs) /
          1000,
    );
  if (workLeft > 1e-9) return { ...next, lime: { ...job, workLeft } };
  if (campCapacity(next).lime - campStock(next, 'lime') + 1e-9 < job.output)
    return { ...next, lime: { ...job, workLeft: 0 } };
  const completed = {
    ...next,
    resources: {
      ...next.resources,
      lime: campStock(next, 'lime') + job.output,
    },
  };
  delete completed.lime;
  return refreshCampProgress(
    activity(completed, `Prepared ${job.output} Lime.`, 'construction'),
  );
}

// Preservation tiers by the best building owned: 0 none, 1 drying, 2 smoking,
// 3 salt cellar. Output, fuel and work scale with tier; infrastructure provides
// the spare-hand tenders and the reserve capacity that holds the batch.
const PRESERVE_OUTPUT = [0, 10, 25, 100] as const;
const PRESERVE_FUEL = [0, 0, 2, 4] as const;
const PRESERVE_WORK = [0, 6, 6, 4] as const;
const PRESERVE_BATCHES = [1, 5, 25];
const preservingSlots = (camp: HumanCamp) =>
  (camp.buildings['human.drying_rack'] ?? 0) +
  (camp.buildings['human.smokehouse'] ?? 0) +
  (camp.buildings['human.cellar'] ?? 0);
const preservingTier = (camp: HumanCamp): 0 | 1 | 2 | 3 =>
  (camp.buildings['human.cellar'] ?? 0) > 0
    ? 3
    : (camp.buildings['human.smokehouse'] ?? 0) > 0
      ? 2
      : (camp.buildings['human.drying_rack'] ?? 0) > 0
        ? 1
        : 0;
const machineSlots = (c: HumanCamp) =>
  (c.buildings['human.calibration_bench'] ?? 0) +
  Number(complete(c, 'freight'));
function robotSlots(c: HumanCamp) {
  const rooms = c.buildings['human.control_room'] ?? 0;
  return rooms ? rooms + Number(complete(c, 'control')) : 0;
}
function manufacturingSlots(camp: HumanCamp, product: Product) {
  const facilities = camp.buildings[recipes[product].facility] ?? 0;
  return facilities ? facilities + machineSlots(camp) : 0;
}
// Paid jobs keep their work on withdrawal. Allocate in stable order on every
// tick (including old saves). New jobs can only start on unused hands.
function spareCrew(
  camp: HumanCamp,
  job: 'preserving' | 'fibre' | 'woodland' | 'manufacturing',
) {
  const slots = {
    preserving: preservingSlots(camp),
    fibre: fibreShedCount(camp),
    woodland: woodCampCount(camp),
    manufacturing: safe,
  };
  let left = Math.max(0, freeWorkers(camp));
  // The office lends only workers left after paid production, even mid-cut.
  const priority = camp.forestry
    ? (['preserving', 'fibre', 'manufacturing', 'woodland'] as const)
    : (['preserving', 'fibre', 'woodland', 'manufacturing'] as const);
  for (const id of priority) {
    if (id === 'manufacturing') {
      if (job === id) return left;
      left -= humanStaff(camp, left);
      continue;
    }
    if ((camp[id]?.workLeft ?? 0) <= 0) continue;
    const tending = Math.min(left, slots[id]);
    if (job === id) return tending;
    left -= tending;
  }
  return camp[job] ? 0 : Math.min(left, slots[job]);
}
const preservingCrew = (camp: HumanCamp) => spareCrew(camp, 'preserving');
export function preservingPreview(camp: HumanCamp, batches: number) {
  const tier = preservingTier(camp);
  if (tier === 0)
    return {
      wood: 0,
      output: 0,
      work: 0,
      crew: 0,
      canStart: false,
    };
  const output = batches * PRESERVE_OUTPUT[tier],
    wood = camp.tradition === 'crocks' ? 0 : batches * PRESERVE_FUEL[tier],
    work = batches * PRESERVE_WORK[tier],
    crew = preservingCrew(camp),
    headroom = campCapacity(camp).preserved - campStock(camp, 'preserved');
  return {
    wood,
    output,
    work,
    crew,
    canStart:
      PRESERVE_BATCHES.includes(batches) &&
      !camp.preserving &&
      crew > 0 &&
      campSupply(camp).fulfillment > 0 &&
      camp.resources.food >= output &&
      camp.resources.wood >= wood &&
      headroom >= output,
  };
}
export function startPreserve(camp: HumanCamp, batches: number): HumanCamp {
  const preview = preservingPreview(camp, batches);
  if (!preview.canStart) return camp;
  return activity(
    {
      ...camp,
      resources: {
        ...camp.resources,
        wood: camp.resources.wood - preview.wood,
        food: camp.resources.food - preview.output,
      },
      preserving: {
        version: 1,
        batches: batches as 1 | 5 | 25,
        output: preview.output,
        workLeft: preview.work,
        woodPaid: preview.wood,
      },
    },
    `Started preserving ${preview.output} Food; paid ${preview.wood} Wood.`,
    'construction',
  );
}
function advancePreserve(previous: HumanCamp, next: HumanCamp): HumanCamp {
  if (!previous.preserving) return next;
  const job = previous.preserving,
    workLeft = Math.max(
      0,
      job.workLeft -
        (preservingCrew(previous) *
          campSupply(previous).fulfillment *
          CAMP.stepMs) /
          1000,
    );
  if (workLeft > 1e-9) return { ...next, preserving: { ...job, workLeft } };
  const headroom = campCapacity(next).preserved - campStock(next, 'preserved');
  if (headroom + 1e-9 < job.output)
    return { ...next, preserving: { ...job, workLeft: 0 } };
  const completed = {
    ...next,
    resources: {
      ...next.resources,
      preserved: campStock(next, 'preserved') + job.output,
    },
  };
  delete completed.preserving;
  return refreshCampProgress(
    activity(completed, `Preserved ${job.output} Food.`, 'construction'),
  );
}
// A single Fibre Shed tier: wood is processed into fibre on spare hands.
// Capacity stacks per shed and is boosted by treatments; the batch converts
// wood up front and credits the fibre reserve once there is room to hold it.
const FIBRE_OUTPUT = 10;
const FIBRE_FUEL = 4;
const FIBRE_WORK = 6;
const FIBRE_BATCHES = [1, 5, 25];
const FIBRE_CAPACITY_PER_SHED = 60;
const fibreShedCount = (camp: HumanCamp) =>
  camp.buildings['human.fibre_shed'] ?? 0;
const fibreCrew = (camp: HumanCamp) => spareCrew(camp, 'fibre');
export function fibrePreview(camp: HumanCamp, batches: number) {
  const sheds = fibreShedCount(camp);
  if (sheds === 0)
    return { wood: 0, output: 0, work: 0, crew: 0, canStart: false };
  const output = batches * FIBRE_OUTPUT,
    wood = batches * FIBRE_FUEL,
    work = batches * FIBRE_WORK,
    crew = fibreCrew(camp),
    headroom = campCapacity(camp).fibre - campStock(camp, 'fibre');
  return {
    wood,
    output,
    work,
    crew,
    canStart:
      FIBRE_BATCHES.includes(batches) &&
      !camp.fibre &&
      crew > 0 &&
      campSupply(camp).fulfillment > 0 &&
      camp.resources.wood >= wood &&
      headroom >= output,
  };
}
export function startFibre(camp: HumanCamp, batches: number): HumanCamp {
  const preview = fibrePreview(camp, batches);
  if (!preview.canStart) return camp;
  return activity(
    {
      ...camp,
      resources: {
        ...camp.resources,
        wood: camp.resources.wood - preview.wood,
      },
      fibre: {
        version: 1,
        batches: batches as 1 | 5 | 25,
        output: preview.output,
        workLeft: preview.work,
        woodPaid: preview.wood,
      },
    },
    `Started preparing ${preview.output} Fibre; paid ${preview.wood} Wood.`,
    'construction',
  );
}
function advanceFibre(previous: HumanCamp, next: HumanCamp): HumanCamp {
  if (!previous.fibre) return next;
  const job = previous.fibre,
    workLeft = Math.max(
      0,
      job.workLeft -
        (fibreCrew(previous) * campSupply(previous).fulfillment * CAMP.stepMs) /
          1000,
    );
  if (workLeft > 1e-9) return { ...next, fibre: { ...job, workLeft } };
  const headroom = campCapacity(next).fibre - campStock(next, 'fibre');
  if (headroom + 1e-9 < job.output)
    return { ...next, fibre: { ...job, workLeft: 0 } };
  const completed = {
    ...next,
    resources: {
      ...next.resources,
      fibre: campStock(next, 'fibre') + job.output,
    },
  };
  delete completed.fibre;
  return refreshCampProgress(
    activity(completed, `Prepared ${job.output} Fibre.`, 'construction'),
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
// A coppiced managed stand: the harvest credits a Wood windfall (bounded by
// storage), and the cut plot then regrows, halving Woodcutting yield until the
// regrowth pause ends. One harvest at a time; the stand cannot be coppiced
// again until it has recovered — the present windfall versus future supply.
const COPPICE_OUTPUT = 20;
const COPPICE_WORK = 12;
const COPPICE_BATCHES = [1, 5, 25];
const COPPICE_REGROW_PER_BATCH = 24;
const woodCampCount = (camp: HumanCamp) =>
  camp.buildings['human.wood_camp'] ?? 0;
const coppiceCrew = (camp: HumanCamp) => spareCrew(camp, 'woodland');
// Regrowth is active only while a stand is recovering from a recent harvest;
// Rotational Forestry reduces the regrowth penalty.
export function regrowing(camp: HumanCamp) {
  return !!(camp.woodland && camp.woodland.regrowLeft > 0);
}
export function coppicePreview(camp: HumanCamp, batches: number) {
  if (woodCampCount(camp) === 0)
    return { output: 0, work: 0, crew: 0, regrow: 0, canStart: false };
  const output = batches * COPPICE_OUTPUT,
    work = batches * COPPICE_WORK,
    regrow = batches * COPPICE_REGROW_PER_BATCH,
    crew = coppiceCrew(camp),
    headroom = campCapacity(camp).wood - campStock(camp, 'wood');
  return {
    output,
    work,
    crew,
    regrow,
    canStart:
      (COPPICE_BATCHES.includes(batches) ||
        (batches === 0.5 && !!camp.forestry)) &&
      !camp.woodland &&
      has(camp, 'human.coppicing') &&
      crew > 0 &&
      campSupply(camp).fulfillment > 0 &&
      headroom >= output,
  };
}
export function startCoppice(camp: HumanCamp, batches: number): HumanCamp {
  const preview = coppicePreview(camp, batches);
  if (!preview.canStart) return camp;
  return activity(
    {
      ...camp,
      ...(camp.forestry
        ? {
            forestry: {
              ...camp.forestry,
              last: batches === 0.5 ? (0.5 as const) : (1 as const),
            },
          }
        : {}),
      woodland: {
        version: 1,
        harvest: batches as 0.5 | 1 | 5 | 25,
        workLeft: preview.work,
        regrowLeft: 0,
        woodGained: preview.output,
        stored: false,
      },
    },
    `Coppiced ${preview.output} Wood from a managed stand; it must regrow.`,
    'construction',
  );
}
export function canOpenOffice(c: HumanCamp) {
  return (
    !c.forestry &&
    !!c.settlementProgress?.villageEstablished &&
    !!c.discoveries['human.coppicing'] &&
    woodCampCount(c) > 0 &&
    c.resources.knowledge >= 16 &&
    c.resources.wood >= 20
  );
}
export function openOffice(c: HumanCamp): HumanCamp {
  if (!canOpenOffice(c)) return c;
  return activity(
    {
      ...c,
      resources: {
        ...c.resources,
        wood: c.resources.wood - 20,
        knowledge: c.resources.knowledge - 16,
      },
      forestry: {
        version: 1,
        goal: 'Yield',
        fixed: false,
        last: 0,
        recent: 0,
        models: {},
        ledger: {
          ticks: 0,
          partial: blank,
          frames: [],
          count: 0,
          lastWood: c.resources.wood - 20,
        },
      },
    },
    'Forestry Office opened · manual control',
    'construction',
  );
}
export function setForestry(
  c: HumanCamp,
  goal: Goal,
  fixed: boolean,
): HumanCamp {
  if (!c.forestry || !goals.includes(goal)) return c;
  return { ...c, forestry: { ...c.forestry, goal, fixed, last: 0 } };
}
export function saveAdvice(
  c: HumanCamp,
  goal: Goal,
  targets: Targets,
  trainedAt?: number,
): HumanCamp {
  const o = c.forestry;
  if (!o || o.goal !== goal) return c;
  if (trainedAt !== undefined) {
    if (
      !o.ledger ||
      trainedAt > o.ledger.count ||
      trainedAt - (o.trainedAt?.[goal] ?? 0) < minimumFrames
    )
      return c;
  } else if (o.models[goal]) return c;
  return activity(
    {
      ...c,
      forestry: {
        ...o,
        ...(trainedAt === undefined
          ? {}
          : { trainedAt: { ...o.trainedAt, [goal]: trainedAt } }),
        models: { ...o.models, [goal]: targets },
      },
    },
    'Forestry · ' + goal + ' trials complete. Advice available.',
    'milestone',
  );
}
export function readStand(c: HumanCamp): Stand {
  const supply = campSupply(c);
  const fuel = woodDemand(c);
  const steam = powerState(c, STEAM_POWER_CONFIG);
  const spent = steam.drain + powerState(c, ELECTRICITY_POWER_CONFIG).drain;
  const growth = Math.max(0, supply.wood + spent);
  // Only staffed Woodcutters slow during regrowth. Steam output continues.
  const staffedShare =
    growth > 0
      ? Math.max(
          0,
          1 -
            (steam.automated * steam.multiplier * supply.fulfillment) / growth,
        )
      : 0;
  return {
    wood: c.resources.wood,
    cap: campCapacity(c).wood,
    crew: !c.woodland && supply.fulfillment >= 1 ? coppiceCrew(c) : 0,
    growth,
    fuel,
    recent: !!c.forestry?.recent,
    last: c.forestry?.last ?? 0,
    penalty: staffedShare * (has(c, 'human.rotational_forestry') ? 0.25 : 0.5),
  };
}
function woodDemand(c: HumanCamp) {
  return (
    machineCount(c, STEAM_POWER_CONFIG) * STEAM_POWER_CONFIG.inputPerUnit +
    machineCount(c, ELECTRICITY_POWER_CONFIG) *
      ELECTRICITY_POWER_CONFIG.inputPerUnit
  );
}
const blank: Frame = {
  wood: 0,
  cap: 0,
  crew: 0,
  growth: 0,
  penalty: 0,
  fuel: 0,
  order: 0,
  busy: 0,
};
function recordForestry(
  before: HumanCamp,
  c: HumanCamp,
  supply: ReturnType<typeof campSupply>,
  beforeWorkshop: number,
): HumanCamp {
  const office = c.forestry!;
  const log = office.ledger ?? {
    ticks: 0,
    partial: blank,
    frames: [],
    count: 0,
    lastWood: before.resources.wood,
  };
  const p = log.partial;
  // Observe the crew that would have been available without this cut.
  const competing =
    (before.preserving?.workLeft ? preservingCrew(before) : 0) +
    (before.fibre?.workLeft ? fibreCrew(before) : 0) +
    humanStaff(before);
  const hands = Math.max(0, freeWorkers(before));
  const crew =
    supply.fulfillment >= 1
      ? Math.min(woodCampCount(before), Math.max(0, hands - competing))
      : 0;
  const steam = powerState(before, STEAM_POWER_CONFIG);
  const fueled = powerState(before, ELECTRICITY_POWER_CONFIG);
  const auto = steam.automated * steam.multiplier * supply.fulfillment;
  const reduction = has(before, 'human.rotational_forestry') ? 0.25 : 0.5;
  const cutters =
    Math.max(0, supply.wood + steam.drain + fueled.drain - auto) /
    (regrowing(before) ? 1 - reduction : 1);
  const growth = auto + cutters;
  const ticks = log.ticks + 1;
  const partial: Frame = {
    wood: log.ticks ? p.wood : before.resources.wood,
    cap: log.ticks ? p.cap : campCapacity(before).wood,
    crew: log.ticks ? Math.min(p.crew, crew) : crew,
    growth: p.growth + growth / frameTicks,
    penalty:
      p.penalty + (growth ? (cutters * reduction) / growth : 0) / frameTicks,
    fuel: p.fuel + woodDemand(before) / frameTicks,
    order: Math.min(
      safe,
      p.order +
        Math.max(0, log.lastWood - before.resources.wood) +
        Math.max(0, beforeWorkshop - c.resources.wood),
    ),
    busy: p.busy + (competing > 0 ? 1 / frameTicks : 0),
  };
  const ledger: Ledger =
    ticks === frameTicks
      ? {
          frames: [...log.frames, partial].slice(-maxFrames),
          count: log.count + 1,
          partial: blank,
          ticks: 0,
          lastWood: c.resources.wood,
        }
      : { ...log, partial, ticks, lastWood: c.resources.wood };
  return { ...c, forestry: { ...office, ledger } };
}
function runForestry(c: HumanCamp): HumanCamp {
  const o = c.forestry!;
  const recent =
    c.resources.wood <= 1e-9 ? 30 : Math.max(0, o.recent - CAMP.stepMs / 1000);
  const next = recent === o.recent ? c : { ...c, forestry: { ...o, recent } };
  if (c.woodland || c.simulationSeconds % 6 !== 0) return next;
  if (!o.fixed)
    return o.last ? { ...next, forestry: { ...o, recent, last: 0 } } : next;
  const cut = decide(readStand(next), o.goal);
  const updated = { ...next, forestry: { ...o, recent, last: cut } };
  return cut ? startCoppice(updated, cut) : updated;
}
function advanceWoodland(previous: HumanCamp, next: HumanCamp): HumanCamp {
  const job = previous.woodland;
  if (!job) return next;
  // Phase 1: harvesting the stand on spare hands, then crediting the windfall.
  if (!job.stored) {
    if (job.workLeft > 1e-9) {
      const workLeft = Math.max(
        0,
        job.workLeft -
          (coppiceCrew(previous) *
            campSupply(previous).fulfillment *
            CAMP.stepMs) /
            1000,
      );
      if (workLeft > 1e-9) return { ...next, woodland: { ...job, workLeft } };
    }
    // Harvest finished; credit only if there is room, otherwise wait.
    const headroom = campCapacity(next).wood - campStock(next, 'wood');
    if (headroom + 1e-9 < job.woodGained)
      return { ...next, woodland: { ...job, workLeft: 0 } };
    const harvested = {
      ...next,
      resources: {
        ...next.resources,
        wood: Math.min(safe, campStock(next, 'wood') + job.woodGained),
      },
    };
    return refreshCampProgress(
      activity(
        {
          ...harvested,
          woodland: {
            ...job,
            workLeft: 0,
            stored: true,
            regrowLeft: job.harvest * COPPICE_REGROW_PER_BATCH,
          },
        },
        `Coppiced ${job.woodGained} Wood; the stand is regrowing.`,
        'construction',
      ),
    );
  }
  // Phase 2: regrowth — Woodcutting is reduced until the stand recovers.
  const regrowLeft = Math.max(0, job.regrowLeft - CAMP.stepMs / 1000);
  if (regrowLeft > 1e-9) return { ...next, woodland: { ...job, regrowLeft } };
  const recovered = { ...next };
  delete recovered.woodland;
  return recovered;
}

// Cement is made and used within this manual transaction, never banked.
export function concretePreview(camp: HumanCamp) {
  const recipe = { lime: 4, stone: 8, wood: 2, output: 16 };
  const reason = !has(camp, 'human.portland_cement')
    ? 'Discover Portland Cement.'
    : !(camp.buildings['human.cement_kiln'] ?? 0)
      ? 'Build a Cement Kiln.'
      : !(camp.buildings['human.concrete_mixer'] ?? 0)
        ? 'Build a Concrete Mixer.'
        : campStock(camp, 'lime') < recipe.lime
          ? 'Prepare Lime in a Lime Kiln.'
          : camp.resources.stone < recipe.stone
            ? 'Gather Stone.'
            : camp.resources.wood < recipe.wood
              ? 'Gather Wood.'
              : campCapacity(camp).concrete - campStock(camp, 'concrete') <
                  recipe.output
                ? 'Make room for Concrete.'
                : '';
  return { ...recipe, reason };
}
export function mixConcrete(camp: HumanCamp): HumanCamp {
  const recipe = concretePreview(camp);
  if (recipe.reason) return camp;
  return activity(
    {
      ...camp,
      resources: {
        ...camp.resources,
        lime: campStock(camp, 'lime') - recipe.lime,
        stone: camp.resources.stone - recipe.stone,
        wood: camp.resources.wood - recipe.wood,
        concrete: campStock(camp, 'concrete') + recipe.output,
      },
    },
    `Mixed ${recipe.output} Concrete.`,
    'construction',
  );
}

export function canAutomate(c: HumanCamp, product: Product) {
  return (
    product !== 'designs' &&
    has(c, 'human.programmable_control') &&
    !!c.buildings['human.control_room']
  );
}
// One operator per running line before assigning extra machines. A bench
// supplies one additional slot across the entire settlement.
function staffing(
  c: HumanCamp,
  orders: ManufacturingOrder[],
  hands = spareCrew(c, 'manufacturing'),
) {
  const crew = new Map<Product, number>();
  let robots = robotSlots(c),
    benches = machineSlots(c);
  for (const first of [true, false]) {
    for (const j of orders) {
      const facility = c.buildings[recipes[j.product].facility] ?? 0;
      if (!facility || !j.workLeft) continue;
      const current = crew.get(j.product) ?? 0;
      const count = Math.min(
        j.robotic ? robots : hands,
        first ? 1 : facility + benches - current,
      );
      if (j.robotic) robots -= count;
      else hands -= count;
      benches -= Math.max(0, current + count - facility);
      crew.set(j.product, current + count);
    }
  }
  return crew;
}
function humanStaff(c: HumanCamp, left?: number) {
  const orders = activeOrders(c);
  const staff = staffing(c, orders, left);
  return orders.reduce(
    (n, j) => n + (j.robotic ? 0 : (staff.get(j.product) ?? 0)),
    0,
  );
}
export function manufacturingCrew(c: HumanCamp, j = c.manufacturing): number {
  return j
    ? (staffing(c, activeOrders(c)).get(j.product) ?? 0)
    : spareCrew(c, 'manufacturing');
}
export function productAvailable(c: HumanCamp, id: Product) {
  return (
    has(c, recipes[id].discovery) &&
    (id !== 'instruments' || has(c, 'human.precision_gauges'))
  );
}
export function manufacturingPreview(
  camp: HumanCamp,
  product: Product,
  batches: ManufacturingOrder['batches'],
  powered: boolean,
  robotic = false,
) {
  const terms = orderTerms(product, batches, powered, robotic);
  const slots = manufacturingSlots(camp, product);
  const busy = laneJob(camp, product);
  const candidate: ManufacturingOrder = {
    version: 1,
    product,
    batches,
    powered,
    workLeft: terms.work,
    ...(robotic ? { robotic: true } : {}),
  };
  // Admit only if an operator is available without displacing another
  // line. Preview extra hands in the same stable order as the next tick.
  const occupied = activeOrders(camp).filter(
    (j) => j.workLeft && !!j.robotic === robotic,
  ).length;
  const operators = robotic
    ? robotSlots(camp)
    : spareCrew(camp, 'manufacturing');
  const crew =
    busy || occupied >= operators
      ? 0
      : manufacturingCrew(setOrder(camp, product, candidate), candidate);
  const caps = campCapacity(camp);
  const missing = terms.cost.find(([id, n]) => campStock(camp, id) < n);
  const noRoom =
    terms.output > caps[product] - campStock(camp, product) ||
    terms.cost.some(([id, n]) => n > caps[id] && n > campStock(camp, id));
  const reason = busy
    ? 'Finish the current order.'
    : robotic && (powered || !canAutomate(camp, product))
      ? 'Robotic run unavailable.'
      : !productAvailable(camp, product)
        ? 'Research the technique first.'
        : !slots
          ? 'Build the facility.'
          : ![1, 5, 25].includes(batches) ||
              (powered && !recipes[product].power)
            ? 'Unavailable batch.'
            : !crew
              ? robotic
                ? 'Free a control room.'
                : 'Free a worker or finish another job.'
              : !campSupply(camp).fulfillment
                ? 'Restore food production.'
                : noRoom
                  ? 'Choose a smaller batch or expand storage.'
                  : missing
                    ? 'More ' +
                      (missing[0] === 'mechanicalPower'
                        ? 'Mechanical Power'
                        : missing[0] === 'electricalPower'
                          ? 'Electrical Power'
                          : missing[0] === 'computingPower'
                            ? 'Computing Power'
                            : missing[0]) +
                      ' needed.'
                    : '';
  return { ...terms, crew, reason, noRoom, missing: missing?.[0] };
}
export function startManufacturing(
  camp: HumanCamp,
  product: Product,
  batches: ManufacturingOrder['batches'],
  powered: boolean,
  robotic = false,
) {
  const preview = manufacturingPreview(
    camp,
    product,
    batches,
    powered,
    robotic,
  );
  if (preview.reason) return camp;
  return activity(
    setOrder(
      { ...takeOver(camp), resources: payMaterials(camp, preview.cost) },
      product,
      {
        version: 1,
        product,
        batches,
        powered,
        ...(robotic ? { robotic: true as const } : {}),
        workLeft: preview.work,
        ...(camp.settlementProgress?.villageEstablished
          ? { startedAt: camp.simulationSeconds }
          : {}),
      },
    ),
    `Started ${preview.output} ${recipes[product].name}.`,
    'construction',
  );
}
export function workshopSpeed(
  c: HumanCamp,
  batches: number,
  lines = campSupply(c, true).grid.sent.industry,
  product = c.manufacturing?.product,
) {
  const orders = activeOrders(c);
  const robotic = orders.find((j) => j.product === product)?.robotic;
  const staff = staffing(c, orders);
  const working = orders.filter((j) => staff.get(j.product)).length;
  const projected = product && !laneJob(c, product) ? 1 : 0;
  const sites =
    product &&
    lane(c, product) !== 'shared' &&
    c.manufacturing?.product !== product
      ? (c.buildings[site(sectorFor(product))] ?? 0)
      : 0;
  const saw =
    product === 'lumber' && has(c, 'human.mechanical_saws')
      ? c.chronicle?.river?.use === 'mill'
        ? 2
        : 1.5
      : 1;
  const precision =
    robotic &&
    has(c, 'human.numerical_control') &&
    (product === 'parts' || product === 'bearings' || product === 'motors');
  return (
    (product === 'designs' ? 1 + 0.5 * (c.orbit?.labs ?? 0) : 1) *
    (robotic && c.orbit?.mars ? 1.25 : 1) *
    (precision ? 2 : 1) *
    saw *
    (1 + (batches > 1 ? 0.25 * (c.buildings['human.factory'] ?? 0) : 0)) *
    (c.tradition === 'tables' && product === 'designs' && education(c).pairs
      ? 2
      : 1) *
    projectSpeed(c, product, !!robotic) *
    (1 + sites * 0.15) *
    (1 + lines / Math.max(1, working + projected))
  );
}
function advanceManufacturing(
  previous: HumanCamp,
  next: HumanCamp,
  order: ManufacturingOrder,
  supply: ReturnType<typeof campSupply>,
) {
  const { product, batches, powered } = order;
  const left = Math.max(
    0,
    order.workLeft -
      (manufacturingCrew(previous, order) *
        workshopSpeed(previous, batches, supply.grid.sent.industry, product) *
        supply.fulfillment *
        CAMP.stepMs) /
        1000,
  );
  const output = orderTerms(product, batches, powered).output;
  const stock = campStock(next, product);
  if (left > 1e-9 || stock + output > campCapacity(next)[product])
    return setOrder(next, product, {
      ...order,
      workLeft: left < 1e-9 ? 0 : left,
    });
  const done = setOrder(
    { ...next, resources: { ...next.resources, [product]: stock + output } },
    product,
  );
  let recovered = 0;
  if (product === 'steel' && previous.tradition === 'foundry') {
    const stored = campStock(done, 'charcoal');
    recovered = Math.min(
      batches,
      Math.max(0, campCapacity(done).charcoal - stored),
    );
    if (recovered) done.resources.charcoal = stored + recovered;
  }
  if (product === 'parts')
    done.produced = {
      ...done.produced,
      parts: Math.min(safe, (done.produced.parts ?? 0) + output),
    };
  return refreshCampProgress(
    activity(
      delivered(done, order),
      `Made ${output} ${recipes[product].name}.` +
        (recovered ? ' Recovered ' + recovered + ' Charcoal.' : ''),
      'construction',
    ),
  );
}

export function partnersServed(camp: HumanCamp) {
  return Object.values(camp.deliveries ?? {}).filter((n) => n > 0).length;
}
type Lane = 'caravan' | 'barge';
export function tradePreview(
  camp: HumanCamp,
  loads = 1,
  partner: Partner = 'ridge',
  lane: Lane = 'caravan',
  trips: 1 | 3 = 1,
  express = false,
) {
  const route = routes[partner];
  const posts = camp.buildings['human.trading_post'] ?? 0;
  const carts = camp.buildings['human.freight_cart'] ?? 0;
  const river = lane === 'barge',
    other = river ? camp.caravan : camp.barge;
  const markets = camp.buildings['human.market'] ?? 0,
    docks = camp.buildings['human.river_dock'] ?? 0;
  const delivered = camp.deliveries?.[partner] ?? 0;
  const tier = !markets ? 0 : delivered >= 8 ? 2 : delivered >= 3 ? 1 : 0;
  const price = route.price - Math.floor((route.price * tier) / 12);
  const organised = has(camp, 'human.organisation')
    ? Math.min(markets, camp.buildings['human.university'] ?? 0)
    : 0;
  const stations = camp.buildings['human.rail_station'] ?? 0;
  const capacity = posts
    ? (river ? 4 * docks : posts + 2 * carts + organised + 4 * stations) +
      (tier ? markets : 0)
    : 0;
  const speed = 1 + stations + 0.25 * (camp.buildings['human.stone_road'] ?? 0);
  const fuel = express ? (camp.tradition === 'exchange' ? 1 : 2) * trips : 0;
  const signal = 1 + 0.25 * (camp.buildings['human.telegraph_office'] ?? 0);
  const seconds = Math.ceil(
    (river ? route.seconds * 1.5 : route.seconds / speed / (express ? 2 : 1)) /
      signal /
      coverage(camp, 'freight'),
  );
  const reserve =
    route.input === 'food' ? Math.ceil(campSupply(camp).demand * 30) : 0;
  const space =
    campCapacity(camp)[route.output] - campStock(camp, route.output);
  const stock = campStock(camp, route.input);
  const max = Math.max(
    0,
    Math.min(
      capacity,
      Math.floor((stock - reserve) / (price * trips)),
      Math.floor(space / (route.yield * trips)),
    ),
  );
  const cost = price * loads * trips,
    cargo = route.yield * loads * trips,
    after = stock - cost;
  function blocked() {
    if (trips !== 1 && (trips !== 3 || !tier))
      return 'Trusted partner required';
    if (express && (river || !stations || !has(camp, 'human.fuel_pressing')))
      return 'Express rail unavailable';
    if (express && campStock(camp, 'briquettes') < fuel)
      return 'Need ' + fuel + ' Briquettes';
    if (camp[lane]) return river ? 'Barge away' : 'Caravan away';
    if (other && destination(other) === partner)
      return 'Partner busy · choose another';
    if (!has(camp, 'human.pack_trains')) return 'Research Pack Trains';
    if (!posts) return 'Build a Trading Post';
    if (river) {
      if (!has(camp, 'human.river_navigation'))
        return 'Research River Navigation';
      if (!markets) return 'Build a Market';
      if (!docks) return 'Build a River Dock';
      if (loads < 2) return 'Minimum two loads';
    }
    if (partner === 'forge') {
      if (!carts) return 'Build a Freight Cart';
      if (!has(camp, 'human.steelmaking')) return 'Research Steel Refining';
    }
    if (
      !Number.isSafeInteger(loads) ||
      loads < 1 ||
      loads > capacity ||
      loads > Number.MAX_SAFE_INTEGER / (40 * trips)
    )
      return 'Invalid load';
    if (after < 0) return 'Insufficient ' + route.input;
    if (after < reserve) return 'Protecting food reserve';
    if (cargo > space) return 'Make room for ' + route.output;
    return '';
  }
  const reason = blocked();
  return {
    delivered,
    tier,
    price,
    markets,
    cost,
    cargo,
    after,
    reason,
    reserve,
    max,
    posts,
    capacity,
    seconds,
    fuel,
    route,
  };
}
export function sendCaravan(
  camp: HumanCamp,
  loads: number,
  partner: Partner = 'ridge',
  lane: Lane = 'caravan',
  trips: 1 | 3 = 1,
  express = false,
): HumanCamp {
  const p = tradePreview(camp, loads, partner, lane, trips, express);
  if (p.reason) return camp;
  const { input, output, name } = p.route;
  return activity(
    {
      ...camp,
      resources: payMaterials(camp, [
        [input, p.cost],
        ['briquettes', p.fuel],
      ]),
      [lane]:
        trips === 3
          ? {
              version: 3,
              partner,
              loads,
              remainingMs: p.seconds * 1000,
              tripMs: p.seconds * 1000,
              tripsLeft: 3,
            }
          : { version: 2, partner, loads, remainingMs: p.seconds * 1000 },
    },
    (express ? 'Express rail · ' + p.fuel + ' Briquettes · ' : '') +
      `Sent ${p.cost} ${input} to ${name} for ${p.cargo} ${output}.`,
    'construction',
  );
}
function advanceTrade(next: HumanCamp, job: Caravan, lane: Lane): HumanCamp {
  const remainingMs = Math.max(0, job.remainingMs - CAMP.stepMs);
  const route = routes[destination(job)],
    key = route.output;
  const cargo = job.loads * route.yield,
    total = campStock(next, key) + cargo;
  if (remainingMs || total > campCapacity(next)[key])
    return { ...next, [lane]: { ...job, remainingMs } };
  const done = { ...next, resources: { ...next.resources, [key]: total } };
  if (job.version === 3 && job.tripsLeft > 1)
    done[lane] = {
      ...job,
      tripsLeft: job.tripsLeft - 1,
      remainingMs: job.tripMs,
    };
  else delete done[lane];
  const partner = destination(job),
    before = done.deliveries?.[partner] ?? 0;
  const count = Math.min(safe, before + job.loads);
  done.deliveries = { ...done.deliveries, [partner]: count };
  const reward =
    done.buildings['human.market'] &&
    ((before < 8 && count >= 8) || (before < 3 && count >= 3))
      ? ' Better terms unlocked.'
      : '';
  return refreshCampProgress(
    activity(
      done,
      `${route.name} delivered ${cargo} ${key}.${reward}`,
      'construction',
    ),
  );
}

function workshop(c: HumanCamp): Workshop {
  return c.workshop ?? { version: 1, paused: false, queue: [], rules: [] };
}
export function queueOrder(
  c: HumanCamp,
  j: PlannedOrder,
  fill = false,
): HumanCamp {
  const w = workshop(c),
    r = recipes[j.product];
  if (
    w.queue.length >= queueLimit ||
    !productAvailable(c, j.product) ||
    !c.buildings[r.facility] ||
    ![1, 5, 25].includes(j.batches) ||
    (j.powered && !r.power)
  )
    return c;
  const copies = fill ? queueLimit - w.queue.length : 1;
  return {
    ...takeOver(c),
    workshop: {
      ...w,
      queue: [...w.queue, ...Array.from({ length: copies }, () => ({ ...j }))],
    },
  };
}
export function editOrder(
  c: HumanCamp,
  index: number,
  action: 'remove' | 'first',
): HumanCamp {
  const w = workshop(c),
    queue = w.queue.slice();
  if (!queue[index]) return c;
  const [item] = queue.splice(index, 1);
  if (item && action === 'first') queue.unshift(item);
  return { ...c, workshop: { ...w, queue } };
}
export function setStockRule(c: HumanCamp, rule: StockRule): HumanCamp {
  const w = workshop(c),
    r = recipes[rule.product];
  if (
    !has(c, 'human.production_planning') ||
    !Number.isSafeInteger(rule.target) ||
    rule.target < 0
  )
    return c;
  const rules = w.rules.filter((x) => x.product !== rule.product);
  if (rule.target) {
    if (
      (rule.guard !== undefined &&
        (!validGuard(rule.guard) ||
          !has(c, 'human.relay_logic') ||
          rule.guard.minimum > campCapacity(c)[rule.guard.resource])) ||
      (rule.robotic !== undefined &&
        (rule.robotic !== true || !canAutomate(c, rule.product))) ||
      !productAvailable(c, rule.product) ||
      !c.buildings[r.facility] ||
      rule.target > campCapacity(c)[rule.product]
    )
      return c;
    // Try the edited machine target first. A successful start rotates it to the back.
    if (rule.robotic) rules.unshift(rule);
    else rules.push(rule);
  }
  return { ...takeOver(c), workshop: { ...w, rules } };
}
export function toggleWorkshop(c: HumanCamp): HumanCamp {
  const w = workshop(c);
  return { ...takeOver(c), workshop: { ...w, paused: !w.paused } };
}
// Targets are reorder points. Use shared setup for large deficits, then
// single batches. A reserve protects one standard recipe, even on bulk runs.
export function stockPlan(c: HumanCamp, rule: StockRule) {
  const { product, target, reserve } = rule,
    r = recipes[product];
  const deficit = target - campStock(c, product);
  if (deficit <= 0) return { reason: 'Stocked', batches: 1 as const };
  if (rule.guard && !has(c, 'human.relay_logic'))
    return { reason: 'Requires Relay Logic', batches: 1 as const };
  const base = orderTerms(product, 1, false, rule.robotic);
  for (const batches of [5, 1] as const) {
    if (batches === 5 && deficit < 5 * r.yield) continue;
    const p = manufacturingPreview(c, product, batches, false, rule.robotic);
    const guard = rule.guard;
    const protectedCost = guard
      ? (p.cost.find(([key]) => key === guard.resource)?.[1] ?? 0)
      : 0;
    const reason =
      p.reason ||
      (guard && campStock(c, guard.resource) - protectedCost < guard.minimum
        ? 'Keep ' + guard.minimum + ' ' + reserves[guard.resource]
        : '') ||
      (reserve &&
      base.cost.some(([key, n]) => campStock(c, key) < n * (batches + 1))
        ? 'Keeping inputs'
        : '');
    if (!reason || batches === 1) return { reason, batches };
  }
  throw new Error('No standard batch');
}
function runWorkshop(c: HumanCamp): HumanCamp {
  const w = workshop(c);
  if (w.paused) return c;
  const reserved = new Set<string>();
  let index = 0;
  for (const j of w.queue) {
    const key = lane(c, j.product);
    const next =
      reserved.has(key) || laneJob(c, j.product)
        ? c
        : startManufacturing(c, j.product, j.batches, j.powered);
    reserved.add(key);
    if (next === c) index++;
    else c = editOrder(next, index, 'remove');
  }
  if (!has(c, 'human.production_planning')) return c;
  for (const rule of w.rules) {
    if (reserved.has(lane(c, rule.product)) || laneJob(c, rule.product))
      continue;
    const plan = stockPlan(c, rule);
    if (plan.reason) continue;
    const next = startManufacturing(
      c,
      rule.product,
      plan.batches,
      false,
      rule.robotic,
    );
    if (next !== c) {
      const current = workshop(next);
      c = {
        ...next,
        workshop: {
          ...current,
          rules: [
            ...current.rules.filter((r) => r.product !== rule.product),
            rule,
          ],
        },
      };
    }
  }
  return c;
}

export function launch(c: HumanCamp, id: Mission): HumanCamp {
  const { cost, reason, seconds } = launchTerms(c, id);
  if (reason) return c;
  return activity(
    {
      ...c,
      resources: payMaterials(c, cost),
      orbit: {
        ...(c.orbit ?? emptyOrbit),
        flight: { id, remaining: seconds * 4 },
      },
    },
    missions[id].name + ' launched.',
    'milestone',
  );
}
function advanceOrbit(c: HumanCamp) {
  const o = c.orbit,
    f = o?.flight;
  if (!o || !f) return c;
  if (f.remaining > 1)
    return {
      ...c,
      orbit: { ...o, flight: { ...f, remaining: f.remaining - 1 } },
    };
  const orbit = { ...o, [f.id]: o[f.id] + 1 };
  delete orbit.flight;
  return activity(
    { ...c, orbit },
    missions[f.id].name + ' operational. ' + missions[f.id].effect + '.',
    'milestone',
  );
}

// Observe eligible lane heads after scheduling. Do not classify normal
// rotation behind a running job, a paused workshop or paid inputs as stalls.
function workshopWaits(c: HumanCamp) {
  const waits: Wait[] = [];
  for (const j of activeOrders(c)) {
    if (!j.workLeft) waits.push({ product: j.product, block: 'storage' });
    else if (!manufacturingCrew(c, j))
      waits.push({ product: j.product, block: j.robotic ? 'robots' : 'hands' });
  }
  const w = c.workshop;
  if (!w || w.paused) return waits;
  const reserved = new Set<string>();
  function inspect(j: PlannedOrder, robotic = false, protectedStock = false) {
    const { product, batches, powered } = j;
    const p = manufacturingPreview(c, product, batches, powered, robotic);
    if (!p.reason) {
      if (protectedStock) waits.push({ product, block: 'reserve' });
      return;
    }
    if (!p.crew) waits.push({ product, block: robotic ? 'robots' : 'hands' });
    else if (p.noRoom) waits.push({ product, block: 'storage' });
    else if (p.missing) {
      const input = p.missing;
      if (
        input &&
        !activeOrders(c).some((order) => order.product === input) &&
        !(input === 'charcoal' && c.charcoal)
      )
        waits.push({ product, block: 'input', input });
    }
  }
  for (const j of w.queue) {
    const key = lane(c, j.product);
    if (!reserved.has(key) && !laneJob(c, j.product)) inspect(j);
    reserved.add(key);
  }
  for (const r of w.rules) {
    if (
      reserved.has(lane(c, r.product)) ||
      laneJob(c, r.product) ||
      campStock(c, r.product) >= r.target
    )
      continue;
    const plan = stockPlan(c, r);
    if (plan.reason)
      inspect(
        { product: r.product, batches: plan.batches, powered: false },
        !!r.robotic,
        true,
      );
  }
  return waits;
}
export function economicSample(c: HumanCamp): Sample {
  const supply = campSupply(c),
    caps = campCapacity(c),
    rates = campRates(c);
  const gaps: Sample['gaps'] = {};
  for (const row of objectivePlan(c)?.rows ?? []) {
    const missing = row.required - row.held - row.paid;
    if (missing > 0) gaps[row.id] = missing;
  }
  const stock: Sample['stock'] = {},
    capacity: Sample['capacity'] = {},
    flow: Sample['rates'] = {};
  for (const k of Object.keys(caps) as CampResource[]) {
    const n = campStock(c, k);
    capacity[k] = caps[k];
    if (
      n ||
      gaps[k] ||
      rates[k] ||
      c.workshop?.rules.some((r) => r.product === k)
    ) {
      stock[k] = n;
      if (rates[k]) flow[k] = rates[k];
    }
  }
  return {
    at: c.simulationSeconds,
    stock,
    capacity,
    rates: flow,
    gaps,
    ...(c.objective ? { goal: { ...c.objective } } : {}),
    population: c.resources.population,
    housing: campHousing(c),
    free: freeWorkers(c),
    workers: Object.fromEntries(
      campJobs.map(({ id }) => [id, c.workers[id]]),
    ) as Sample['workers'],
    foodNet: supply.foodNet,
    generation: supply.grid.generation,
    draw: supply.grid.fab + supply.grid.draw,
    short: supply.grid.short,
    targets: Object.fromEntries(
      (c.workshop?.rules ?? []).map((r) => [r.product, r.target]),
    ),
    queue: c.workshop?.queue.map((j) => j.product) ?? [],
    paused: !!c.workshop?.paused,
    running: Object.fromEntries(
      activeOrders(c).map((j) => [j.product, manufacturingCrew(c, j)]),
    ),
    waits: workshopWaits(c),
  };
}

// Replay only subsistence and current preservation. Future events and
// economic decisions are deliberately outside the elders' information.
export function forecastCamp(c: HumanCamp) {
  let next = c;
  let arrival: number | undefined,
    loss: number | undefined,
    shortage: number | undefined;
  for (let ms = 0; ms < horizon * 1000; ms += CAMP.stepMs) {
    const before = next;
    const supply = campSupply(before);
    if (supply.starving) shortage ??= ms / 1000;
    next = advancePreserve(before, stepCamp(before, supply));
    const change = next.resources.population - before.resources.population;
    const when = (ms + CAMP.stepMs) / 1000;
    if (change > 0) arrival ??= when;
    if (change < 0) loss ??= when;
  }
  return {
    food: next.resources.food,
    people: next.resources.population,
    reserve: next.resources.preserved ?? 0,
    arrival,
    loss,
    shortage,
    net: campSupply(next).foodNet,
  };
}

// Thirty active seconds with today's paid work. No future draws, purchases,
// route arrivals, new orders or policy decisions enter this projection.
export function projectGrid(start: HumanCamp) {
  const dt = CAMP.stepMs / 1000;
  const trace: { food: number; fab: number }[] = [];
  let c = start,
    work = 0,
    fab = 0,
    burn = 0,
    short = 0,
    hungry = 0;
  for (let ms = 0; ms < 30000; ms += CAMP.stepMs) {
    const supply = campSupply(c);
    const grid = supply.grid;
    fab += grid.fab * dt;
    burn += grid.burn * dt;
    if (grid.short > 1e-8) short += dt;
    if (supply.starving) hungry += dt;
    const next = stepProduction(c, supply);
    for (const j of activeOrders(c)) {
      work += j.workLeft - (laneJob(next, j.product)?.workLeft ?? 0);
    }
    c = next;
    trace.push({
      food: c.resources.food + campStock(c, 'preserved'),
      fab: grid.fab,
    });
  }
  return {
    trace,
    work,
    fab,
    burn,
    short,
    hungry,
    food: c.resources.food + campStock(c, 'preserved'),
    knowledge: c.resources.knowledge,
    mechanical: campStock(c, 'mechanicalPower'),
    battery: campStock(c, 'electricalPower'),
  };
}
