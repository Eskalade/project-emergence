import { validHeritage, type Heritage } from './heritage';
import { validCouncil, type Council } from './council';
import { validMemory, type Memory } from './memory';
import { earned, traditionIds, type TraditionId } from './traditions';
import { validWorks, type Works } from './projects';
import { campBuildings } from '../content/settlement';
import { sectorFor, sectorIds, site, type Sector } from './lines';
import { validObjective, type Objective } from './objective';
import { validOrbit, type Orbit } from './orbit';
import { validGrid, type Grid } from './grid';
import { validOffice, type Office } from './forestry';
import { validChronicle, type Chronicle } from './chronicle';
import { routes, type Partner, type Caravan } from '../content/trade';
import {
  products,
  queueLimit,
  validGuard,
  type Workshop,
  recipes,
  orderTerms,
  type Product,
  type ManufacturingOrder,
} from '../content/manufacturing';
import { validCampEvents, type CampEventState } from './campEvents';
import type { EconomyState, ActivityEntry } from './economy';

export type Chapter = 'origins' | 'human';
// Session consent survives immutable updates but never JSON, imports or worker snapshots.
export const mandate = Symbol('workshop mandate');
export const councilFocus = Symbol('council focus');
export interface HumanCamp {
  [councilFocus]?: import('./counsel').Focus;
  [mandate]?: import('./delegation').Mandate;
  memory?: Memory;
  heritage?: Heritage;
  council?: Council;
  tradition?: TraditionId;
  works?: Works;
  caravan?: Caravan;
  barge?: Caravan;
  deliveries?: Partial<Record<Partner, number>>;
  manufacturing?: ManufacturingOrder;
  parallel?: Partial<Record<Sector, ManufacturingOrder>>;
  workshop?: Workshop;
  firing?: {
    version: 1;
    batches: 1 | 5 | 25;
    output: number;
    workLeft: number;
    woodPaid: number;
    charcoal?: number;
  };
  charcoal?: {
    version: 1;
    batches: 1 | 5 | 25;
    output: number;
    workLeft: number;
    woodPaid: number;
  };
  lime?: {
    version: 1;
    batches: 1 | 5 | 25;
    output: number;
    workLeft: number;
    stonePaid: number;
  };
  preserving?: {
    version: 1;
    batches: 1 | 5 | 25;
    output: number;
    workLeft: number;
    woodPaid: number;
  };
  fibre?: {
    version: 1;
    batches: 1 | 5 | 25;
    output: number;
    workLeft: number;
    woodPaid: number;
  };
  grid?: Grid;
  orbit?: Orbit;
  objective?: Objective;
  forestry?: Office;
  woodland?: {
    version: 1;
    harvest: 0.5 | 1 | 5 | 25;
    workLeft: number;
    regrowLeft: number;
    woodGained: number;
    stored: boolean;
  };
  discoveryRecord?: Record<
    string,
    { time: number; population: number; jobs: Record<string, number> }
  >;
  chronicle?: Chronicle;
  worldEvents?: CampEventState;
  history?: ActivityEntry[];
  settlementProgress?: {
    revealedDiscoveries: Record<string, boolean>;
    populationPeak: number;
    villageEstablished: boolean;
  };
  resources: Record<
    'food' | 'wood' | 'stone' | 'knowledge' | 'population',
    number
  > &
    Partial<Record<Product, number>> & {
      bricks?: number;
      preserved?: number;
      fibre?: number;
      charcoal?: number;
      lime?: number;
      concrete?: number;
      mechanicalPower?: number;
      electricalPower?: number;
      computingPower?: number;
    };
  workers: Record<
    | 'foraging'
    | 'woodcutting'
    | 'stoneworking'
    | 'farming'
    | 'observing'
    | 'studying',
    number
  >;
  buildings: Record<string, number>;
  discoveries: Record<string, boolean>;
  housing: number;
  simulationSeconds: number;
  remainderMs: number;
  arrivalProgressMs: number;
  starvationProgress?: number;
  produced: {
    food: number;
    stone: number;
    bricks?: number;
    parts?: number;
  };
  tutorial: {
    version: 1;
    completed: string[];
    dismissed: boolean;
    replay?: boolean;
  };
}
export interface CampaignState {
  activeChapter: Chapter;
  originRoute: 'standard' | 'legacy';
  originsComplete: boolean;
  originsVersion?: 1;
  originsResting?: boolean;
  human: HumanCamp | null;
  originsTutorial?: HumanCamp['tutorial'];
}
export function extendedOrigins(economy: EconomyState): boolean {
  return (
    !!economy.habitat ||
    economy.allocations.exploration > 0 ||
    Object.entries(economy.structures).some(
      ([id, n]) => n > 0 && !['membrane', 'ribosome', 'colony'].includes(id),
    ) ||
    Object.values(economy.policies ?? {}).some(Boolean) ||
    Object.values(economy.upgrades ?? {}).some(Boolean)
  );
}
export function newCampaign(legacy = false): CampaignState {
  return {
    activeChapter: 'origins',
    originRoute: legacy ? 'legacy' : 'standard',
    originsComplete: false,
    ...(legacy ? {} : { originsVersion: 1 as const, originsResting: false }),
    human: null,
  };
}
export function createHumanCamp(): HumanCamp {
  return {
    resources: { food: 60, wood: 20, stone: 0, knowledge: 0, population: 6 },
    workers: {
      foraging: 2,
      woodcutting: 1,
      stoneworking: 0,
      farming: 0,
      observing: 0,
      studying: 0,
    },
    buildings: {},
    discoveries: {},
    housing: 6,
    simulationSeconds: 0,
    remainderMs: 0,
    arrivalProgressMs: 0,
    starvationProgress: 0,
    produced: { food: 0, stone: 0 },
    tutorial: { version: 1, completed: [], dismissed: false },
  };
}
export function originsReady(
  campaign: CampaignState,
  economy: EconomyState,
): boolean {
  return (
    campaign.originRoute === 'legacy' ||
    campaign.originsComplete ||
    ['membrane', 'ribosome', 'colony'].every(
      (id) => (economy.structures[id] ?? 0) > 0,
    )
  );
}
export function enterHuman(
  campaign: CampaignState,
  economy: EconomyState,
): CampaignState {
  if (!originsReady(campaign, economy)) return campaign;
  if (campaign.activeChapter === 'human') return campaign;
  return {
    ...campaign,
    activeChapter: 'human',
    originsComplete: true,
    human: campaign.human ?? createHumanCamp(),
  };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function finite(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= Number.MAX_SAFE_INTEGER
  );
}
function integer(value: unknown): value is number {
  return finite(value) && Number.isSafeInteger(value);
}
function numberMap(value: unknown): value is Record<string, number> {
  return record(value) && Object.values(value).every(integer);
}
export function validHumanCamp(value: unknown): value is HumanCamp {
  if (!record(value) || !record(value.resources) || !record(value.workers))
    return false;
  if (value.objective !== undefined && !validObjective(value.objective))
    return false;
  if (value.grid !== undefined && !validGrid(value.grid)) return false;
  const resources = value.resources,
    workers = value.workers;
  if (
    !['food', 'wood', 'stone', 'knowledge', 'population'].every((key) =>
      finite(resources[key]),
    ) ||
    !integer(resources.population)
  )
    return false;
  if (
    ![
      'foraging',
      'woodcutting',
      'stoneworking',
      'farming',
      'observing',
      'studying',
    ].every((key) => integer(workers[key]))
  )
    return false;
  if (
    Object.values(workers).some((v) => !integer(v)) ||
    Object.values(workers).reduce<number>((a, v) => a + (v as number), 0) >
      resources.population
  )
    return false;
  if (
    !numberMap(value.buildings) ||
    !record(value.discoveries) ||
    !Object.values(value.discoveries).every((v) => typeof v === 'boolean')
  )
    return false;
  if (
    (value.orbit !== undefined &&
      !validOrbit(value.orbit, value.buildings, value.discoveries)) ||
    !validWorks(value as unknown as HumanCamp) ||
    !integer(value.housing) ||
    value.housing < resources.population ||
    !finite(value.simulationSeconds) ||
    (value.heritage !== undefined &&
      !validHeritage(value.heritage, value.simulationSeconds)) ||
    (value.council !== undefined &&
      !validCouncil(value.council, value.simulationSeconds)) ||
    (value.memory !== undefined &&
      !validMemory(value.memory, value.simulationSeconds)) ||
    !integer(value.remainderMs) ||
    value.remainderMs >= 250 ||
    !integer(value.arrivalProgressMs) ||
    value.arrivalProgressMs >= 45000
  )
    return false;
  if (
    !record(value.produced) ||
    !finite(value.produced.food) ||
    !finite(value.produced.stone) ||
    (value.produced.bricks !== undefined && !finite(value.produced.bricks))
  )
    return false;
  if (
    !record(value.tutorial) ||
    value.tutorial.version !== 1 ||
    (value.tutorial.replay !== undefined &&
      typeof value.tutorial.replay !== 'boolean') ||
    typeof value.tutorial.dismissed !== 'boolean' ||
    !Array.isArray(value.tutorial.completed) ||
    value.tutorial.completed.length > 100 ||
    value.tutorial.completed.some(
      (v) => typeof v !== 'string' || v.length > 100,
    ) ||
    new Set(value.tutorial.completed).size !== value.tutorial.completed.length
  )
    return false;
  if (
    value.history !== undefined &&
    (!Array.isArray(value.history) ||
      value.history.length > 60 ||
      value.history.some(
        (entry) =>
          !record(entry) ||
          typeof entry.message !== 'string' ||
          entry.message.length > 500 ||
          typeof entry.kind !== 'string' ||
          ![
            'construction',
            'milestone',
            'policy',
            'upgrade',
            'habitat',
          ].includes(entry.kind) ||
          (entry.time !== null && !finite(entry.time)),
      ))
  )
    return false;
  if (resources.bricks !== undefined && !finite(resources.bricks)) return false;
  if (resources.preserved !== undefined && !finite(resources.preserved))
    return false;
  if (resources.fibre !== undefined && !finite(resources.fibre)) return false;
  if (resources.charcoal !== undefined && !finite(resources.charcoal))
    return false;
  if (resources.lime !== undefined && !finite(resources.lime)) return false;
  if (resources.concrete !== undefined && !finite(resources.concrete))
    return false;
  if (
    resources.mechanicalPower !== undefined &&
    !finite(resources.mechanicalPower)
  )
    return false;
  if (
    resources.electricalPower !== undefined &&
    !finite(resources.electricalPower)
  )
    return false;
  if (
    resources.computingPower !== undefined &&
    !finite(resources.computingPower)
  )
    return false;
  if (value.produced.parts !== undefined && !integer(value.produced.parts))
    return false;
  if (
    products.some((id) => resources[id] !== undefined && !finite(resources[id]))
  )
    return false;
  if (
    value.deliveries !== undefined &&
    (!numberMap(value.deliveries) ||
      Object.keys(value.deliveries).some((key) => !Object.hasOwn(routes, key)))
  )
    return false;
  for (const lane of ['caravan', 'barge'] as const) {
    const j = value[lane];
    if (j === undefined) continue;
    if (
      !record(j) ||
      !(
        (lane === 'caravan' && j.version === 1) ||
        ((j.version === 2 || j.version === 3) &&
          typeof j.partner === 'string' &&
          Object.hasOwn(routes, j.partner))
      ) ||
      (j.version === 3 &&
        (!integer(j.tripsLeft) ||
          j.tripsLeft < 1 ||
          j.tripsLeft > 3 ||
          !integer(j.tripMs) ||
          j.tripMs < 1000 ||
          j.tripMs % 1000 !== 0 ||
          j.tripMs >
            routes[j.partner as Partner].seconds *
              (lane === 'barge' ? 1500 : 1000) ||
          !integer(j.remainingMs) ||
          j.remainingMs > j.tripMs)) ||
      !integer(j.loads) ||
      j.loads < (lane === 'barge' ? 2 : 1) ||
      j.loads > Number.MAX_SAFE_INTEGER / (j.version === 3 ? 120 : 40) ||
      !integer(j.remainingMs) ||
      j.remainingMs >
        (j.version === 1
          ? 30000
          : routes[j.partner as Partner].seconds *
            (lane === 'barge' ? 1500 : 1000))
    )
      return false;
  }
  if (value.workshop !== undefined) {
    const w = value.workshop;
    if (
      !record(w) ||
      w.version !== 1 ||
      typeof w.paused !== 'boolean' ||
      !Array.isArray(w.queue) ||
      w.queue.length > queueLimit ||
      !Array.isArray(w.rules) ||
      w.rules.length > products.length
    )
      return false;
    for (const j of w.queue) {
      if (
        !record(j) ||
        !products.includes(j.product as Product) ||
        ![1, 5, 25].includes(j.batches as number) ||
        typeof j.powered !== 'boolean' ||
        (j.powered && !recipes[j.product as Product].power)
      )
        return false;
    }
    const seen = new Set();
    for (const r of w.rules) {
      if (
        !record(r) ||
        !products.includes(r.product as Product) ||
        seen.has(r.product) ||
        !integer(r.target) ||
        !r.target ||
        (r.guard !== undefined &&
          (!validGuard(r.guard) || !value.discoveries['human.relay_logic'])) ||
        (r.robotic !== undefined &&
          (r.robotic !== true ||
            r.product === 'designs' ||
            !value.discoveries['human.programmable_control'] ||
            !value.buildings['human.control_room'])) ||
        typeof r.reserve !== 'boolean'
      )
        return false;
      seen.add(r.product);
    }
  }
  const orders: unknown[] =
    value.manufacturing === undefined ? [] : [value.manufacturing];
  if (value.parallel !== undefined) {
    if (!record(value.parallel)) return false;
    for (const [key, j] of Object.entries(value.parallel)) {
      const s = key as Sector;
      const tech = campBuildings.find((b) => b.id === site(s))?.discovery;
      if (
        !sectorIds.includes(s) ||
        !tech ||
        !value.discoveries[tech] ||
        !value.buildings[site(s)] ||
        !record(j) ||
        !products.includes(j.product as Product) ||
        sectorFor(j.product as Product) !== s ||
        !value.discoveries[recipes[j.product as Product].discovery] ||
        !value.buildings[recipes[j.product as Product].facility] ||
        (record(value.manufacturing) &&
          sectorFor(value.manufacturing.product as Product) === s)
      )
        return false;
      orders.push(j);
    }
  }
  for (const j of orders) {
    if (
      !record(j) ||
      j.version !== 1 ||
      (j.assisted !== undefined && j.assisted !== true) ||
      (j.startedAt !== undefined &&
        (!finite(j.startedAt) || j.startedAt > value.simulationSeconds)) ||
      !products.includes(j.product as Product) ||
      ![1, 5, 25].includes(j.batches as number) ||
      typeof j.powered !== 'boolean' ||
      (j.robotic !== undefined &&
        (j.robotic !== true ||
          j.product === 'designs' ||
          j.powered ||
          !value.discoveries['human.programmable_control'] ||
          !value.buildings['human.control_room'] ||
          !value.buildings[recipes[j.product as Product].facility])) ||
      !finite(j.workLeft)
    )
      return false;
    const product = j.product as Product;
    if (
      (j.powered && !recipes[product].power) ||
      j.workLeft >
        orderTerms(
          product,
          j.batches as ManufacturingOrder['batches'],
          j.powered,
        ).work
    )
      return false;
  }
  if (value.firing !== undefined) {
    const job = value.firing;
    if (
      !record(job) ||
      job.version !== 1 ||
      ![1, 5, 25].includes(job.batches as number) ||
      !integer(job.output) ||
      job.output !== (job.batches as number) * 4 ||
      !finite(job.workLeft) ||
      job.workLeft > (job.batches as number) * 30
    )
      return false;
    const batches = job.batches as number;
    const paysCharcoal = job.charcoal !== undefined;
    if (
      paysCharcoal
        ? job.woodPaid !== 0 ||
          !integer(job.charcoal) ||
          ![4, 6].some((fuel) => job.charcoal === fuel * batches)
        : !integer(job.woodPaid) ||
          ![4, 6].some((fuel) => job.woodPaid === fuel * batches)
    )
      return false;
  }
  if (value.charcoal !== undefined) {
    const job = value.charcoal;
    if (
      !record(job) ||
      job.version !== 1 ||
      ![1, 5, 25].includes(job.batches as number) ||
      !integer(job.output) ||
      job.output !== (job.batches as number) * 4 ||
      !finite(job.workLeft) ||
      job.workLeft > (job.batches as number) * 30 ||
      !integer(job.woodPaid) ||
      job.woodPaid !== (job.batches as number) * 6
    )
      return false;
  }
  if (value.lime !== undefined) {
    const job = value.lime;
    if (
      !record(job) ||
      job.version !== 1 ||
      ![1, 5, 25].includes(job.batches as number) ||
      !integer(job.output) ||
      job.output !== (job.batches as number) * 4 ||
      !finite(job.workLeft) ||
      job.workLeft > (job.batches as number) * 30 ||
      !integer(job.stonePaid) ||
      job.stonePaid !== (job.batches as number) * 6
    )
      return false;
  }
  if (value.preserving !== undefined) {
    const job = value.preserving;
    if (
      !record(job) ||
      job.version !== 1 ||
      ![1, 5, 25].includes(job.batches as number) ||
      !integer(job.output) ||
      (job.output !== (job.batches as number) * 10 &&
        job.output !== (job.batches as number) * 25 &&
        job.output !== (job.batches as number) * 100) ||
      !finite(job.workLeft) ||
      job.workLeft > (job.batches as number) * 6 ||
      !integer(job.woodPaid) ||
      ![0, 2, 4].some((fuel) => job.woodPaid === fuel * (job.batches as number))
    )
      return false;
  }
  if (value.fibre !== undefined) {
    const job = value.fibre;
    if (
      !record(job) ||
      job.version !== 1 ||
      ![1, 5, 25].includes(job.batches as number) ||
      !integer(job.output) ||
      job.output !== (job.batches as number) * 10 ||
      !finite(job.workLeft) ||
      job.workLeft > (job.batches as number) * 6 ||
      !integer(job.woodPaid) ||
      job.woodPaid !== (job.batches as number) * 4
    )
      return false;
  }
  if (
    value.forestry !== undefined &&
    (!validOffice(value.forestry) ||
      value.discoveries['human.coppicing'] !== true ||
      !value.buildings['human.wood_camp'])
  )
    return false;
  if (value.woodland !== undefined) {
    const job = value.woodland;
    if (
      !record(job) ||
      job.version !== 1 ||
      !(value.forestry ? [0.5, 1, 5, 25] : [1, 5, 25]).includes(
        job.harvest as number,
      ) ||
      !integer(job.woodGained) ||
      job.woodGained !== (job.harvest as number) * 20 ||
      !finite(job.workLeft) ||
      job.workLeft > (job.harvest as number) * 12 ||
      !finite(job.regrowLeft) ||
      job.regrowLeft > (job.harvest as number) * 24 ||
      typeof job.stored !== 'boolean'
    )
      return false;
  }
  const discovered = value.discoveries,
    simulationSeconds = value.simulationSeconds;
  if (
    value.discoveryRecord !== undefined &&
    (!record(value.discoveryRecord) ||
      Object.entries(value.discoveryRecord).some(
        ([id, memory]) =>
          id.length > 100 ||
          !record(memory) ||
          discovered[id] !== true ||
          !finite(memory.time) ||
          memory.time > simulationSeconds ||
          !integer(memory.population) ||
          !numberMap(memory.jobs) ||
          Object.keys(memory.jobs).some((job) => job.length > 100) ||
          Object.values(memory.jobs).reduce((a, b) => a + b, 0) >
            memory.population,
      ))
  )
    return false;
  if (
    value.chronicle !== undefined &&
    !validChronicle(value.chronicle, simulationSeconds)
  )
    return false;
  if (value.worldEvents !== undefined && !validCampEvents(value.worldEvents))
    return false;
  if (value.settlementProgress !== undefined) {
    const progress = value.settlementProgress;
    if (
      !record(progress) ||
      !integer(progress.populationPeak) ||
      typeof progress.villageEstablished !== 'boolean' ||
      !record(progress.revealedDiscoveries) ||
      !Object.values(progress.revealedDiscoveries).every(
        (v) => typeof v === 'boolean',
      )
    )
      return false;
  }
  if (
    value.tradition !== undefined &&
    (!traditionIds.includes(value.tradition as TraditionId) ||
      !earned(value as unknown as HumanCamp, value.tradition as TraditionId))
  )
    return false;
  if (
    value.starvationProgress !== undefined &&
    !finite(value.starvationProgress)
  )
    return false;
  return (
    value.learnedPolicy === undefined &&
    value.previousLearnedPolicy === undefined
  );
}
export function validCampaign(value: unknown): value is CampaignState {
  if (
    !record(value) ||
    (value.activeChapter !== 'origins' && value.activeChapter !== 'human') ||
    (value.originRoute !== 'standard' && value.originRoute !== 'legacy') ||
    typeof value.originsComplete !== 'boolean'
  )
    return false;
  if (value.originsVersion !== undefined && value.originsVersion !== 1)
    return false;
  if (
    value.originsResting !== undefined &&
    typeof value.originsResting !== 'boolean'
  )
    return false;
  if (
    value.originsTutorial !== undefined &&
    !validHumanCamp({ ...createHumanCamp(), tutorial: value.originsTutorial })
  )
    return false;
  if (value.human !== null && !validHumanCamp(value.human)) return false;
  if (value.human !== null && !value.originsComplete) return false;
  return value.activeChapter !== 'human' || value.human !== null;
}
