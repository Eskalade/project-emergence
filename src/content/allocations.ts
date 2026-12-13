import type { ResourceId } from './resources';

// Where the unassigned population directs its effort. Allocation is a
// player-owned strategic choice; the population may adapt within declared
// limits, but the player keeps authority over these knobs.

export type AllocationType = 'growth' | 'gathering' | 'exploration';

export interface AllocationDefinition {
  id: AllocationType;
  name: string;
  description: string;
}

export const allocations: AllocationDefinition[] = [
  {
    id: 'growth',
    name: 'Growth',
    description: 'Reproduction and biomass expansion',
  },
  {
    id: 'gathering',
    name: 'Gathering',
    description: 'Nutrient and energy collection',
  },
  {
    id: 'exploration',
    name: 'Exploration',
    description: 'Scouting and discovery',
  },
];

// Per-second, per-person yields when those allocations are manned. These are
// the "make allocations matter" rates: gathering collects, exploration
// discovers. Tuned as proposed targets; adjust from playtest.
export const GATHER_RATES = {
  nutrients: 0.25,
  energy: 0.15,
} as const;

export const EXPLORATION_RATE: Record<ResourceId, number> = {
  nutrients: 0,
  energy: 0,
  biomass: 0,
  insight: 0.1,
  population: 0,
};

// Population upkeep: each individual consumes a little feedstock and operating
// energy every second. This is the baseline pressure that makes gathering and
// structure income meaningful.
export const POPULATION_UPKEEP = {
  nutrients: 0.04,
  energy: 0.02,
} as const;

// Population grows from contributors (unallocated population plus those placed
// on Growth), spending biomass. Growth throttles when biomass runs low, so the
// Colony becomes a real, diagnosable bottleneck.
export const SIM = {
  growthRate: 0.005,
  biomassPerNewPopulation: 0.2,
} as const;

// Per-copy structure cost growth. Each additional copy of a structure costs
// COST_GROWTH times the previous one, so expansion is paced rather than the
// colony buying everything at once. A shared, gentle factor keeps the whole
// economy scaling together. Balance target; tune from playtest.
export const COST_GROWTH = 1.15;
