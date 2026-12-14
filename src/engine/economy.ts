import { structureFlow, populationUpkeep, type StructureFlow } from './flows';
import { prepareLivePolicy, type PolicySlot } from './policyModel';
import { applyHabitat, type HabitatState } from './habitat';
import type { ResourceId } from '../content/resources';
import type { StructureDefinition } from '../content/structures';
import {
  COST_GROWTH,
  EXPLORATION_RATE,
  GATHER_RATES,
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
// active-play stepping and isolated trials.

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

export interface ActivityEntry {
  message: string;
  kind: 'milestone' | 'construction' | 'policy' | 'upgrade' | 'habitat';
  time: number | null;
}

export function withActivity(
  state: EconomyState,
  message: string,
  kind: ActivityEntry['kind'],
): EconomyState {
  return {
    ...state,
    history: [
      ...(state.history ?? []),
      { message, kind, time: state.simulationSeconds ?? 0 },
    ].slice(-60),
  };
}

export interface EconomyState {
  habitat?: HabitatState;
  learnedPolicy?: PolicySlot;
  previousLearnedPolicy?: PolicySlot;
  history?: ActivityEntry[];
  simulationSeconds?: number;
  remainderMs?: number;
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
    ...(state.learnedPolicy ? { learnedPolicy: state.learnedPolicy } : {}),
    ...(state.previousLearnedPolicy
      ? { previousLearnedPolicy: state.previousLearnedPolicy }
      : {}),
    ...(state.habitat ? { habitat: state.habitat } : {}),
    history: [...(state.history ?? [])],
    simulationSeconds: state.simulationSeconds ?? 0,
    remainderMs: state.remainderMs ?? 0,
    resources: { ...state.resources },
    structures: { ...state.structures },
    allocations: { ...state.allocations },
    policies: { ...state.policies },
    upgrades: { ...state.upgrades },
    events: { ...state.events },
  };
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
  const demandRates = populationUpkeep(state, modifiers);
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

// Low-level interval accounting evaluator. Application frame durations must use
// advanceEconomy so arbitrary frame partitioning cannot alter results.
export function calculateTick(
  input: EconomyState,
  structures: StructureDefinition[],
  elapsedSeconds: number,
  modifiers: ActiveModifier[] = [],
): EconomyState {
  const state = prepareLivePolicy(input);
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
    (state.allocations.exploration || 0) +
    (state.habitat?.team ?? 0);
  const unallocated = Math.max(0, state.resources.population - totalAllocated);
  const contributors = unallocated + (state.allocations.growth || 0);

  let growthTotal = contributors * SIM.growthRate * elapsed;
  let biomassConsumed = growthTotal * SIM.biomassPerNewPopulation;
  const biomassAvailable = Math.max(
    0,
    state.resources.biomass - gross.consumption.biomass * elapsed,
  );
  if (biomassConsumed > biomassAvailable) {
    growthTotal = biomassAvailable / SIM.biomassPerNewPopulation;
    biomassConsumed = biomassAvailable;
  }

  const newState = cloneState(state);
  newState.simulationSeconds = (state.simulationSeconds ?? 0) + elapsed;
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

  applyHabitat(state, newState, elapsed);

  // Record milestones on logical active-play steps; they fire once.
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
      state.history = [
        ...(state.history ?? []),
        {
          message: `${def.name}: ${def.description}`,
          kind: 'milestone' as const,
          time: state.simulationSeconds ?? 0,
        },
      ].slice(-60);
    }
  }
  state.events = fired;
  return newly;
}

// Actual next logical step, expressed per second. This includes scarcity,
// growth throttling and stock-limited consumption rather than potential yields.
export function getEffectiveProductionRates(
  state: EconomyState,
  structures: StructureDefinition[],
  modifiers: ActiveModifier[] = [],
): Record<ResourceId, number> {
  const next = calculateTick(state, structures, 0.25, modifiers);
  const rates = emptyRates();
  for (const key of RESOURCE_KEYS)
    rates[key] = (next.resources[key] - state.resources[key]) / 0.25;
  return rates;
}

export function getStructureRates(
  state: EconomyState,
  structure: StructureDefinition,
  definitions: StructureDefinition[],
  modifiers: ActiveModifier[] = [],
) {
  const demand = populationUpkeep(state, modifiers);
  for (const def of definitions) {
    const flow = structureFlow(def, state.structures[def.id] ?? 0, modifiers);
    for (const key of RESOURCE_KEYS) demand[key] += flow.inputs[key];
  }
  const flow = structureFlow(
    structure,
    state.structures[structure.id] ?? 0,
    modifiers,
  );
  const speed = structureSpeed(flow.inputs, demand, state.resources, 0.25);
  const net = emptyRates();
  for (const key of RESOURCE_KEYS)
    net[key] = (flow.outputs[key] - flow.inputs[key]) * speed;
  return net;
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
  const free =
    Math.floor(state.resources.population) -
    placed -
    (state.habitat?.team ?? 0);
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
