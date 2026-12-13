import type { ResourceId } from '../content/resources';
import type { StructureDefinition } from '../content/structures';
import {
  EXPLORATION_RATE,
  GATHER_RATES,
  POPULATION_UPKEEP,
  SIM,
  type AllocationType,
} from '../content/allocations';
import type { PolicyDefinition } from '../content/policies';

// The colony economy engine. Pure and deterministic: given a state, a set of
// structures, an elapsed time and the unlocked policies, it returns the next
// state. There is no UI or browser dependency here, so the same logic runs in
// the foreground tick and in offline catch-up.

export type { AllocationType };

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
}

export const initialEconomyState: EconomyState = {
  resources: {
    nutrients: 100,
    energy: 50,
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
  };
}

// Aggregate the passive income and upkeep of every owned structure, applying
// any structure-scoped policy modifiers (production/upkeep multipliers).
function structureRates(
  state: EconomyState,
  structures: StructureDefinition[],
  unlockedPolicies: PolicyDefinition[],
): GrossRates {
  const production = emptyRates();
  const consumption = emptyRates();

  for (const structure of structures) {
    const count = state.structures[structure.id] || 0;
    if (count === 0) continue;

    const structureProduction = { ...structure.production };
    const structureUpkeep = { ...structure.upkeep };

    for (const policy of unlockedPolicies) {
      const pm = policy.modifier.productionMultiplier?.[structure.id];
      if (pm) {
        for (const [resource, factor] of Object.entries(pm)) {
          const key = resource as ResourceId;
          structureProduction[key] = (structureProduction[key] ?? 0) * factor;
        }
      }
      const um = policy.modifier.upkeepMultiplier?.[structure.id];
      if (um) {
        for (const [resource, factor] of Object.entries(um)) {
          const key = resource as ResourceId;
          structureUpkeep[key] = (structureUpkeep[key] ?? 0) * factor;
        }
      }
    }

    for (const [resource, amount] of Object.entries(structureProduction)) {
      production[resource as ResourceId] += (amount ?? 0) * count;
    }
    for (const [resource, amount] of Object.entries(structureUpkeep)) {
      consumption[resource as ResourceId] += (amount ?? 0) * count;
    }
  }

  return { production, consumption };
}

// Income from manned allocations: gathering collects nutrients and energy;
// exploration turns scouting into insight. Policy allocation bonuses stack on
// top of the base per-person yields.
function allocationRates(
  state: EconomyState,
  unlockedPolicies: PolicyDefinition[],
): Record<ResourceId, number> {
  const gathering = state.allocations.gathering || 0;
  const exploration = state.allocations.exploration || 0;

  const rates = emptyRates();

  rates.nutrients = GATHER_RATES.nutrients * gathering;
  rates.energy = GATHER_RATES.energy * gathering;
  rates.insight = (EXPLORATION_RATE.insight ?? 0) * exploration;

  for (const policy of unlockedPolicies) {
    const bonus = policy.modifier.allocationBonus;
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

// Per-capita population upkeep, reduced by any upkeep-reduction policy.
function populationUpkeep(
  state: EconomyState,
  unlockedPolicies: PolicyDefinition[],
): Record<ResourceId, number> {
  const population = state.resources.population || 0;

  const rates: Record<ResourceId, number> = {
    nutrients: POPULATION_UPKEEP.nutrients * population,
    energy: POPULATION_UPKEEP.energy * population,
    biomass: 0,
    insight: 0,
    population: 0,
  };

  for (const policy of unlockedPolicies) {
    const reduction = policy.modifier.upkeepReduction;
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
  structures: StructureDefinition[],
  unlockedPolicies: PolicyDefinition[],
): GrossRates {
  const structuresPart = structureRates(state, structures, unlockedPolicies);
  const allocations = allocationRates(state, unlockedPolicies);
  const upkeep = populationUpkeep(state, unlockedPolicies);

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
  unlockedPolicies: PolicyDefinition[] = [],
): EconomyState {
  const elapsed = Math.max(0, elapsedSeconds);
  if (elapsed === 0) {
    return cloneState(state);
  }

  const gross = grossRates(state, structures, unlockedPolicies);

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

  return newState;
}

// Per-second net rates across structures, allocations and upkeep, used by the
// UI to show production, consumption and bottlenecks. Growth is shown
// unthrottled (assumes biomass is ample); the per-tick calculation clamps it.
export function getEffectiveProductionRates(
  state: EconomyState,
  structures: StructureDefinition[],
  unlockedPolicies: PolicyDefinition[] = [],
): Record<ResourceId, number> {
  const gross = grossRates(state, structures, unlockedPolicies);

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

export function tryPurchase(
  state: EconomyState,
  structure: StructureDefinition,
): { success: boolean; newState: EconomyState; reason?: string } {
  const existingCount = state.structures[structure.id] || 0;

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

  for (const [resource, cost] of Object.entries(structure.cost)) {
    if (state.resources[resource as ResourceId] < cost!) {
      return {
        success: false,
        newState: state,
        reason: `Insufficient ${resource}`,
      };
    }
  }

  const newState = cloneState(state);

  for (const [resource, cost] of Object.entries(structure.cost)) {
    newState.resources[resource as ResourceId] -= cost!;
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

export function tryUnlockPolicy(
  state: EconomyState,
  policy: PolicyDefinition,
): { success: boolean; newState: EconomyState; reason?: string } {
  if (state.policies[policy.id]) {
    return { success: false, newState: state, reason: 'Already unlocked' };
  }
  if (state.resources.insight < policy.unlockInsight) {
    return { success: false, newState: state, reason: 'Insufficient insight' };
  }

  const newState = cloneState(state);
  newState.resources.insight -= policy.unlockInsight;
  newState.policies = { ...state.policies, [policy.id]: true };

  return { success: true, newState };
}

export {};
