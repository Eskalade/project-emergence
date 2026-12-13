import type { ResourceId } from '../content/resources';
import type { StructureDefinition } from '../content/structures';
import {
  COST_GROWTH,
  EXPLORATION_RATE,
  GATHER_RATES,
  POPULATION_UPKEEP,
  SIM,
  type AllocationType,
} from '../content/allocations';
import type { PolicyDefinition, PolicyModifier } from '../content/policies';
import type { UpgradeDefinition } from '../content/upgradeDefinitions';
import {
  events,
  type EventCondition,
  type EventDefinition,
} from '../content/events';

// The colony economy engine. Pure and deterministic: given a state, a set of
// structures, an elapsed time and the unlocked policies, it returns the next
// state. There is no UI or browser dependency here, so the same logic runs in
// the foreground tick and in offline catch-up.

export type { AllocationType };

// Any content entry whose effect is a PolicyModifier: base policies and their
// upgrades. The engine applies both uniformly, so callers just pass the set of
// modifiers currently in force.
type ActiveModifier = { modifier: PolicyModifier };

export type { ActiveModifier, UpgradeDefinition, EventDefinition };

const RESOURCE_KEYS: ResourceId[] = [
  'nutrients',
  'energy',
  'biomass',
  'insight',
  'population',
];

export interface EconomyState {
  resources: Record<ResourceId, number>;
  structures: Record<string, number>;
  allocations: Record<AllocationType, number>;
  policies: Record<string, boolean>; // unlocked policy ids
  // Optional so earlier saves migrate without loss; added as this milestone
  // grows. Upgrades are splittable modifiers on a base policy; events are the
  // milestone log, recorded the first time each fires.
  upgrades?: Record<string, boolean>;
  events?: Record<string, boolean>;
}

export const initialEconomyState: EconomyState = {
  resources: {
    nutrients: 100,
    energy: 70,
    biomass: 10,
    insight: 0,
    population: 5,
  },
  structures: {},
  allocations: {
    growth: 0,
    gathering: 0,
    exploration: 0,
  },
  policies: {},
  upgrades: {},
  events: {},
};

interface GrossRates {
  production: Record<ResourceId, number>;
  consumption: Record<ResourceId, number>;
}

function emptyRates(): Record<ResourceId, number> {
  return { nutrients: 0, energy: 0, biomass: 0, insight: 0, population: 0 };
}

function cloneState(state: EconomyState): EconomyState {
  return {
    resources: { ...state.resources },
    structures: { ...state.structures },
    allocations: { ...state.allocations },
    policies: { ...state.policies },
    upgrades: { ...state.upgrades },
    events: { ...state.events },
  };
}

// The operating inputs (consumed) and outputs (produced) of one owned
// structure, per second. Inputs are what a structure burns to run; outputs are
// what it makes. Both derive from the same production/upkeep maps so there is
// one source of truth: a negative production value is an input (an operating
// cost), a positive one is an output, and upkeep is always an input.
interface StructureFlow {
  inputs: Record<ResourceId, number>;
  outputs: Record<ResourceId, number>;
}

function structureFlow(
  structure: StructureDefinition,
  count: number,
  modifiers: ActiveModifier[],
): StructureFlow {
  const production = { ...structure.production };
  const upkeep = { ...structure.upkeep };

  for (const mod of modifiers) {
    const pm = mod.modifier.productionMultiplier?.[structure.id];
    if (pm) {
      for (const [resource, factor] of Object.entries(pm)) {
        const key = resource as ResourceId;
        production[key] = (production[key] ?? 0) * factor;
      }
    }
  }
  for (const mod of modifiers) {
    const um = mod.modifier.upkeepMultiplier?.[structure.id];
    if (um) {
      for (const [resource, factor] of Object.entries(um)) {
        const key = resource as ResourceId;
        upkeep[key] = (upkeep[key] ?? 0) * factor;
      }
    }
  }

  const inputs = emptyRates();
  const outputs = emptyRates();
  for (const [resource, value] of Object.entries(production)) {
    const key = resource as ResourceId;
    const amount = value ?? 0;
    if (amount > 0) outputs[key] += amount;
    else if (amount < 0) inputs[key] += -amount;
  }
  for (const [resource, value] of Object.entries(upkeep ?? {})) {
    const key = resource as ResourceId;
    const amount = value ?? 0;
    if (amount > 0) inputs[key] += amount;
    else if (amount < 0) outputs[key] += -amount;
  }

  // Scale to the number of owned copies.
  for (const key of RESOURCE_KEYS) {
    inputs[key] *= count;
    outputs[key] *= count;
  }
  return { inputs, outputs };
}

// Operating speed in [0,1] given the resources in stock now. Each input is
// rationed across every consumer of it, so an input at zero stalls all its
// consumers and scarcity throttles production proportionally rather than
// letting a structure keep making something while its feedstock is empty.
function structureSpeed(
  inputs: Record<ResourceId, number>,
  demandRates: Record<ResourceId, number>,
  stock: Record<ResourceId, number>,
  elapsedSeconds: number,
): number {
  let speed = 1;
  for (const resource of RESOURCE_KEYS) {
    const rate = inputs[resource] ?? 0;
    const demand = demandRates[resource] ?? 0;
    if (rate <= 0 || demand <= 0 || elapsedSeconds <= 0) continue;
    const factor = stock[resource] / (demand * elapsedSeconds);
    if (factor < speed) speed = factor;
  }
  return Math.max(0, Math.min(1, speed));
}

// Aggregate the coupled production and upkeep of every owned structure,
// applying structure-scoped multipliers (from unlocked policies and upgrades)
// and throttling each structure to the speed its inputs allow over the interval.
function structureRates(
  state: EconomyState,
  structures: StructureDefinition[],
  modifiers: ActiveModifier[],
  elapsedSeconds: number,
): GrossRates {
  // First pass: full-speed demand per input resource, so consumers can be
  // rationed against shared stock.
  const demandRates = emptyRates();
  const rows: StructureFlow[] = [];
  for (const structure of structures) {
    const count = state.structures[structure.id] || 0;
    if (count === 0) continue;
    const flow = structureFlow(structure, count, modifiers);
    for (const resource of RESOURCE_KEYS) {
      const rate = flow.inputs[resource] ?? 0;
      if (rate > 0) {
        demandRates[resource] = (demandRates[resource] ?? 0) + rate;
      }
    }
    rows.push(flow);
  }

  const production = emptyRates();
  const consumption = emptyRates();
  for (const flow of rows) {
    const speed = structureSpeed(
      flow.inputs,
      demandRates,
      state.resources,
      elapsedSeconds,
    );
    for (const resource of RESOURCE_KEYS) {
      const output = flow.outputs[resource] ?? 0;
      if (output !== 0) {
        production[resource] = (production[resource] ?? 0) + output * speed;
      }
    }
    for (const resource of RESOURCE_KEYS) {
      const input = flow.inputs[resource] ?? 0;
      if (input !== 0) {
        consumption[resource] = (consumption[resource] ?? 0) + input * speed;
      }
    }
  }

  return { production, consumption };
}

// Income from manned allocations: gathering collects nutrients and energy;
// exploration turns scouting into insight. Policy and upgrade allocation
// bonuses stack on top of the base per-person yields.
function allocationRates(
  state: EconomyState,
  modifiers: ActiveModifier[],
): Record<ResourceId, number> {
  const gathering = state.allocations.gathering || 0;
  const exploration = state.allocations.exploration || 0;

  const rates = emptyRates();

  rates.nutrients = GATHER_RATES.nutrients * gathering;
  rates.energy = GATHER_RATES.energy * gathering;
  rates.insight = (EXPLORATION_RATE.insight ?? 0) * exploration;

  for (const mod of modifiers) {
    const bonus = mod.modifier.allocationBonus;
    if (!bonus) continue;
    const g = bonus.gathering;
    if (g) {
      if (g.nutrients) rates.nutrients += g.nutrients * gathering;
      if (g.energy) rates.energy += g.energy * gathering;
    }
    const e = bonus.exploration;
    if (e && e.insight) rates.insight += e.insight * exploration;
  }

  return rates;
}

// Per-capita population upkeep, reduced by any upkeep-reduction policy or
// upgrade.
function populationUpkeep(
  state: EconomyState,
  modifiers: ActiveModifier[],
): Record<ResourceId, number> {
  const population = state.resources.population || 0;

  const rates: Record<ResourceId, number> = {
    nutrients: POPULATION_UPKEEP.nutrients * population,
    energy: POPULATION_UPKEEP.energy * population,
    biomass: 0,
    insight: 0,
    population: 0,
  };

  for (const mod of modifiers) {
    const reduction = mod.modifier.upkeepReduction;
    if (!reduction) continue;
    if (reduction.nutrients) {
      rates.nutrients *= 1 - reduction.nutrients;
    }
    if (reduction.energy) {
      rates.energy *= 1 - reduction.energy;
    }
  }

  return rates;
}

function grossRates(
  state: EconomyState,
  elapsedSeconds: number,
  structures: StructureDefinition[],
  modifiers: ActiveModifier[],
): GrossRates {
  const structuresPart = structureRates(
    state,
    structures,
    modifiers,
    elapsedSeconds,
  );
  const allocations = allocationRates(state, modifiers);
  const upkeep = populationUpkeep(state, modifiers);

  const production = emptyRates();
  const consumption = emptyRates();

  for (const resource of RESOURCE_KEYS) {
    production[resource] =
      (structuresPart.production[resource] ?? 0) + (allocations[resource] ?? 0);
    consumption[resource] =
      (structuresPart.consumption[resource] ?? 0) + (upkeep[resource] ?? 0);
  }

  return { production, consumption };
}

export function calculateTick(
  state: EconomyState,
  structures: StructureDefinition[],
  elapsedSeconds: number,
  modifiers: ActiveModifier[] = [],
): EconomyState {
  const elapsed = Math.max(0, elapsedSeconds);
  if (elapsed === 0) {
    return cloneState(state);
  }

  const gross = grossRates(state, elapsed, structures, modifiers);

  // Population grows from contributors (unallocated population plus those on
  // Growth), consuming biomass. Growth throttles down to whatever biomass is
  // available, so shortage slows reproduction rather than killing anyone. This
  // is a total over the interval, applied directly (not multiplied again).
  const totalAllocated =
    (state.allocations.growth || 0) +
    (state.allocations.gathering || 0) +
    (state.allocations.exploration || 0);
  const unallocated = Math.max(0, state.resources.population - totalAllocated);
  const contributors = unallocated + (state.allocations.growth || 0);

  let growthTotal = contributors * SIM.growthRate * elapsed;
  let biomassConsumed = growthTotal * SIM.biomassPerNewPopulation;
  const biomassAvailable = state.resources.biomass;
  if (biomassConsumed > biomassAvailable) {
    growthTotal = biomassAvailable / SIM.biomassPerNewPopulation;
    biomassConsumed = biomassAvailable;
  }

  const newState = cloneState(state);
  newState.resources.population += growthTotal;

  for (const resource of RESOURCE_KEYS) {
    if (resource === 'population' || resource === 'biomass') {
      continue;
    }
    const net =
      (gross.production[resource] - gross.consumption[resource]) * elapsed;
    newState.resources[resource] = Math.max(
      0,
      newState.resources[resource] + net,
    );
  }

  // Biomass is produced/consumed as a rate by structures, and consumed as a
  // total by growth (handled above).
  const biomassNet =
    gross.production.biomass * elapsed -
    gross.consumption.biomass * elapsed -
    biomassConsumed;
  newState.resources.biomass = Math.max(
    0,
    newState.resources.biomass + biomassNet,
  );

  // Record any milestones now true. This runs on every tick, including offline
  // catch-up, so events fire exactly once and stay deterministic.
  recordFiredEvents(newState, events);

  return newState;
}

// Whether every clause of a milestone condition holds against the state.
function conditionMet(condition: EventCondition, state: EconomyState): boolean {
  for (const resource of Object.keys(condition.resourceAtLeast ?? {})) {
    const key = resource as ResourceId;
    if ((state.resources[key] ?? 0) < (condition.resourceAtLeast?.[key] ?? 0)) {
      return false;
    }
  }
  for (const id of Object.keys(condition.hasStructure ?? {})) {
    if ((state.structures[id] ?? 0) < (condition.hasStructure?.[id] ?? 0)) {
      return false;
    }
  }
  return true;
}

// Mark milestones that have just become true in `state` and return their ids,
// so the UI can surface newly-triggered events. Only milestones not already
// recorded are considered.
export function recordFiredEvents(
  state: EconomyState,
  eventDefs: EventDefinition[] = events,
): string[] {
  const fired = { ...(state.events ?? {}) };
  const newly: string[] = [];
  for (const def of eventDefs) {
    if (fired[def.id]) continue;
    if (conditionMet(def.condition, state)) {
      fired[def.id] = true;
      newly.push(def.id);
    }
  }
  state.events = fired;
  return newly;
}

// Per-second net rates across structures, allocations and upkeep, used by the
// UI to show production, consumption and bottlenecks. Growth is shown
// unthrottled (assumes biomass is ample); the per-tick calculation clamps it.
export function getEffectiveProductionRates(
  state: EconomyState,
  structures: StructureDefinition[],
  modifiers: ActiveModifier[] = [],
): Record<ResourceId, number> {
  // Display uses a one-second interval so the shown rate is per second; the
  // tick uses the real elapsed time. Same coupling, different window.
  const gross = grossRates(state, 1, structures, modifiers);

  const totalAllocated =
    (state.allocations.growth || 0) +
    (state.allocations.gathering || 0) +
    (state.allocations.exploration || 0);
  const unallocated = Math.max(0, state.resources.population - totalAllocated);
  const contributors = unallocated + (state.allocations.growth || 0);
  const populationGrowth = contributors * SIM.growthRate;

  const rates = emptyRates();
  for (const resource of RESOURCE_KEYS) {
    rates[resource] = gross.production[resource] - gross.consumption[resource];
  }
  rates.population += populationGrowth;
  rates.biomass -= populationGrowth * SIM.biomassPerNewPopulation;

  return rates;
}

// Cost to buy the next copy of a structure when owning `count` already: each
// additional copy costs COST_GROWTH times the previous one. Counts never go
// negative, so the first copy costs exactly the base cost (opening prices stay
// put) and later copies scale gently.
export function structureCost(
  structure: StructureDefinition,
  count: number,
): Partial<Record<ResourceId, number>> {
  const growth = Math.pow(COST_GROWTH, Math.max(0, count));
  const cost: Partial<Record<ResourceId, number>> = {};
  for (const [resource, base] of Object.entries(structure.cost)) {
    cost[resource as ResourceId] = Math.max(
      1,
      Math.round((base ?? 0) * growth),
    );
  }
  return cost;
}

export function tryPurchase(
  state: EconomyState,
  structure: StructureDefinition,
): { success: boolean; newState: EconomyState; reason?: string } {
  const existingCount = state.structures[structure.id] || 0;
  const cost = structureCost(structure, existingCount);

  if (structure.maxCount !== undefined && existingCount >= structure.maxCount) {
    return { success: false, newState: state, reason: 'Maximum count reached' };
  }

  if (structure.prerequisite) {
    const hasPrerequisite =
      (state.structures[structure.prerequisite!] || 0) > 0;
    if (!hasPrerequisite) {
      return {
        success: false,
        newState: state,
        reason: 'Missing prerequisite',
      };
    }
  }

  for (const [resource, value] of Object.entries(cost)) {
    if (state.resources[resource as ResourceId] < value!) {
      return {
        success: false,
        newState: state,
        reason: `Insufficient ${resource}`,
      };
    }
  }

  const newState = cloneState(state);

  for (const [resource, value] of Object.entries(cost)) {
    newState.resources[resource as ResourceId] -= value!;
  }
  newState.structures[structure.id] = existingCount + 1;

  return { success: true, newState };
}

export function tryReallocate(
  state: EconomyState,
  fromAllocation: AllocationType,
  toAllocation: AllocationType,
  amount: number,
): { success: boolean; newState: EconomyState; reason?: string } {
  const fromCurrent = state.allocations[fromAllocation];
  if (amount <= 0) {
    return {
      success: false,
      newState: state,
      reason: 'Amount must be positive',
    };
  }
  if (fromCurrent < amount) {
    return {
      success: false,
      newState: state,
      reason: `Insufficient population in ${fromAllocation}`,
    };
  }

  const newState = cloneState(state);
  newState.allocations[fromAllocation] -= amount;
  newState.allocations[toAllocation] += amount;

  return { success: true, newState };
}

export interface AutoAllocateResult {
  success: boolean;
  newState: EconomyState;
  moved: number; // people placed during this call
  unallocated: number; // free people left after all priorities are full
}

// Fill the unallocated population into allocations in priority order, each
// slot up to its optional target cap. A slot with no cap absorbs everyone
// remaining, so with no targets set the top-priority slot takes all free
// people and lower priorities are only reached when a slot hits its cap.
export function autoAllocate(
  state: EconomyState,
  priority: AllocationType[],
  targets: Record<AllocationType, number | null>,
): AutoAllocateResult {
  const placed =
    (state.allocations.growth || 0) +
    (state.allocations.gathering || 0) +
    (state.allocations.exploration || 0);
  const free = Math.floor(state.resources.population) - placed;
  if (free <= 0) {
    return { success: false, newState: state, moved: 0, unallocated: 0 };
  }

  const newState = cloneState(state);
  let remaining = free;
  for (const type of priority) {
    if (remaining <= 0) break;
    const cap = targets[type];
    const current = newState.allocations[type];
    const space = cap == null ? Infinity : cap - current;
    const add = space <= 0 ? 0 : Math.min(remaining, space);
    newState.allocations[type] = current + add;
    remaining -= add;
  }

  return {
    success: true,
    newState,
    moved: free - remaining,
    unallocated: remaining,
  };
}

export function tryUnlockPolicy(
  state: EconomyState,
  policy: PolicyDefinition,
): { success: boolean; newState: EconomyState; reason?: string } {
  if (state.policies[policy.id]) {
    return { success: false, newState: state, reason: 'Already unlocked' };
  }
  if (policy.requiresPolicy) {
    const prerequisitesMet =
      (state.structures[policy.requiresPolicy] || 0) > 0 ||
      Boolean(state.policies[policy.requiresPolicy]);
    if (!prerequisitesMet) {
      return {
        success: false,
        newState: state,
        reason: 'Requires a prerequisite first',
      };
    }
  }
  if (state.resources.insight < policy.unlockInsight) {
    return { success: false, newState: state, reason: 'Insufficient insight' };
  }

  const newState = cloneState(state);
  newState.resources.insight -= policy.unlockInsight;
  newState.policies = { ...state.policies, [policy.id]: true };

  return { success: true, newState };
}

// Unlock an upgrade by spending insight. Requires its base policy already
// unlocked and any milestone event gate already fired; on success records the
// upgrade so its modifier takes effect.
export function tryUnlockUpgrade(
  state: EconomyState,
  upgrade: UpgradeDefinition,
): { success: boolean; newState: EconomyState; reason?: string } {
  if (state.upgrades?.[upgrade.id]) {
    return { success: false, newState: state, reason: 'Already unlocked' };
  }
  const basePolicyUnlocked = Boolean(state.policies[upgrade.basePolicy]);
  if (!basePolicyUnlocked) {
    return {
      success: false,
      newState: state,
      reason: 'Requires its base policy',
    };
  }
  if (upgrade.requiresEvent) {
    if (!state.events?.[upgrade.requiresEvent]) {
      return {
        success: false,
        newState: state,
        reason: 'Requires a milestone first',
      };
    }
  }
  if (state.resources.insight < upgrade.unlockInsight) {
    return { success: false, newState: state, reason: 'Insufficient insight' };
  }

  const newState = cloneState(state);
  newState.resources.insight -= upgrade.unlockInsight;
  newState.upgrades = { ...state.upgrades, [upgrade.id]: true };

  return { success: true, newState };
}

export {};
