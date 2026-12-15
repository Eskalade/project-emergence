import type { EconomyState, ActiveModifier } from './economy';
import type { ResourceId } from '../content/resources';
import type { StructureDefinition } from '../content/structures';
import { POPULATION_UPKEEP } from '../content/allocations';
const RESOURCE_KEYS: ResourceId[] = [
  'nutrients',
  'energy',
  'biomass',
  'insight',
  'population',
];
function emptyRates(): Record<ResourceId, number> {
  return { nutrients: 0, energy: 0, biomass: 0, insight: 0, population: 0 };
}
// The operating inputs (consumed) and outputs (produced) of one owned
// structure, per second. Inputs are what a structure burns to run; outputs are
// what it makes. Both derive from the same production/upkeep maps so there is
// one source of truth: a negative production value is an input (an operating
// cost), a positive one is an output, and upkeep is always an input.
export interface StructureFlow {
  inputs: Record<ResourceId, number>;
  outputs: Record<ResourceId, number>;
}

export function structureFlow(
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

// Per-capita population upkeep, reduced by any upkeep-reduction policy or
// upgrade.
export function populationUpkeep(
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

export function operatingDemand(
  state: EconomyState,
  definitions: StructureDefinition[],
  modifiers: ActiveModifier[],
) {
  const demand = populationUpkeep(state, modifiers);
  for (const def of definitions) {
    const flow = structureFlow(def, state.structures[def.id] ?? 0, modifiers);
    for (const key of RESOURCE_KEYS) demand[key] += flow.inputs[key];
  }
  return demand;
}
