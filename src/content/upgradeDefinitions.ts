import type { PolicyModifier } from './policies';

// Policy upgrades for the opening colony: two upgrades per base policy. Each
// upgrade is an optional, splittable modifier applied on top of its base
// policy, unlocked by spending insight. Every pair targets a distinct modifier
// key so a policy's two upgrades never multiplicatively stack the same value;
// some upgrades are additionally gated behind a milestone event.

export interface UpgradeDefinition {
  id: string; // stable id, e.g. 'efficient_membranes_up1'
  basePolicy: string; // the base policy this upgrade extends
  name: string;
  family: string;
  description: string;
  unlockInsight: number; // insight spent to unlock
  // Optional milestone gate: the upgrade only becomes available once the named
  // event has fired, so late upgrades read as earned.
  requiresEvent?: string;
  modifier: PolicyModifier;
}

// Each pair: up1 strengthens the base policy's primary axis; up2 adds a
// secondary axis or trims an operating cost. Insight costs sit above the base
// policy they extend; thresholds are proposals, tune from playtest.
export const upgradeDefinitions: UpgradeDefinition[] = [
  // --- efficient_membranes (Acquisition) ---
  {
    id: 'efficient_membranes_up1',
    basePolicy: 'efficient_membranes',
    name: 'Reinforced Membranes',
    family: 'Acquisition',
    description:
      'Extra membrane folds double the nutrient absorption of every membrane.',
    unlockInsight: 18,
    modifier: {
      productionMultiplier: { membrane: { nutrients: 2 } },
    },
  },
  {
    id: 'efficient_membranes_up2',
    basePolicy: 'efficient_membranes',
    name: 'Lipid Recycling',
    family: 'Acquisition',
    description:
      'Membranes reclaim operating energy, burning markedly less to stay alive.',
    unlockInsight: 34,
    requiresEvent: 'first_energy',
    modifier: {
      productionMultiplier: { membrane: { energy: 0.75 } },
    },
  },
  // --- reserved_feeding (Reserves) ---
  {
    id: 'reserved_feeding_up1',
    basePolicy: 'reserved_feeding',
    name: 'Granular Reserves',
    family: 'Reserves',
    description:
      'Stored granules let the colony run on even fewer nutrients per individual.',
    unlockInsight: 24,
    modifier: {
      upkeepReduction: { nutrients: 0.4 },
    },
  },
  {
    id: 'reserved_feeding_up2',
    basePolicy: 'reserved_feeding',
    name: 'Metabolic Shift',
    family: 'Reserves',
    description:
      'The colony lowers its energy drain further, tolerating lean energy budgets.',
    unlockInsight: 40,
    modifier: {
      upkeepReduction: { energy: 0.25 },
    },
  },
  // --- focused_gathering (Learning) ---
  {
    id: 'focused_gathering_up1',
    basePolicy: 'focused_gathering',
    name: 'Collection Networks',
    family: 'Learning',
    description:
      'Coordinated collectors halve the energy gathered per gathering individual.',
    unlockInsight: 22,
    modifier: {
      allocationBonus: {
        gathering: { energy: 0.3 },
      },
    },
  },
  {
    id: 'focused_gathering_up2',
    basePolicy: 'focused_gathering',
    name: 'Harvest Channels',
    family: 'Learning',
    description:
      'Dedicated channels let gatherers also move nutrients into storage.',
    unlockInsight: 38,
    requiresEvent: 'population_10',
    modifier: {
      allocationBonus: {
        gathering: { nutrients: 0.06 },
      },
    },
  },
  // --- curiosity (Exploration) ---
  {
    id: 'curiosity_up1',
    basePolicy: 'curiosity',
    name: 'Focused Curiosity',
    family: 'Exploration',
    description:
      'Directed investigation more than doubles the insight each explorer yields.',
    unlockInsight: 26,
    modifier: {
      allocationBonus: {
        exploration: { insight: 0.2 },
      },
    },
  },
  {
    id: 'curiosity_up2',
    basePolicy: 'curiosity',
    name: 'Adaptive Scouting',
    family: 'Exploration',
    description:
      'Scouts also collect usable energy as a byproduct of their surveys.',
    unlockInsight: 42,
    requiresEvent: 'population_10',
    modifier: {
      allocationBonus: {
        exploration: { energy: 0.03 },
      },
    },
  },
  // --- selective_uptake (Acquisition) ---
  {
    id: 'selective_uptake_up1',
    basePolicy: 'selective_uptake',
    name: 'Selective Gills',
    family: 'Acquisition',
    description:
      'Uptake structures filter the richest feedstock, doubling their nutrient yield.',
    unlockInsight: 28,
    modifier: {
      productionMultiplier: {
        villus: { nutrients: 2 },
        pilus: { nutrients: 2 },
      },
    },
  },
  {
    id: 'selective_uptake_up2',
    basePolicy: 'selective_uptake',
    name: 'Concentrated Digestion',
    family: 'Acquisition',
    description:
      'Uptake structures convert a share of harvested material directly into biomass.',
    unlockInsight: 44,
    requiresEvent: 'nutrient_surplus',
    modifier: {
      productionMultiplier: {
        villus: { biomass: 0.15 },
        pilus: { biomass: 0.15 },
      },
    },
  },
  // --- stress_response (Protection) ---
  {
    id: 'stress_response_up1',
    basePolicy: 'stress_response',
    name: 'Scarcity Tolerance',
    family: 'Protection',
    description:
      'The colony leans harder on stored feedstock, cutting nutrient upkeep further.',
    unlockInsight: 30,
    modifier: {
      upkeepReduction: { nutrients: 0.3 },
    },
  },
  {
    id: 'stress_response_up2',
    basePolicy: 'stress_response',
    name: 'Deep Quiescence',
    family: 'Protection',
    description:
      'During the deepest scarcity the colony slashes its energy drain almost in half.',
    unlockInsight: 46,
    modifier: {
      upkeepReduction: { energy: 0.2 },
    },
  },
  // --- quorum_sensing (Cooperation) ---
  {
    id: 'quorum_sensing_up1',
    basePolicy: 'quorum_sensing',
    name: 'Synced Harvest',
    family: 'Cooperation',
    description:
      'Synchronised gathering nearly doubles the nutrients collected per individual.',
    unlockInsight: 32,
    modifier: {
      allocationBonus: {
        gathering: { nutrients: 0.16 },
      },
    },
  },
  {
    id: 'quorum_sensing_up2',
    basePolicy: 'quorum_sensing',
    name: 'Hive Coordination',
    family: 'Cooperation',
    description:
      'The colony moves as one, doubling the energy gathered per gathering individual.',
    unlockInsight: 48,
    requiresEvent: 'energy_surplus',
    modifier: {
      allocationBonus: {
        gathering: { energy: 0.08 },
      },
    },
  },
  // --- rapid_reproduction (Expansion) ---
  {
    id: 'rapid_reproduction_up1',
    basePolicy: 'rapid_reproduction',
    name: 'Prolific Division',
    family: 'Expansion',
    description:
      'Reproduction sites build biomass markedly faster as the colony expands.',
    unlockInsight: 34,
    requiresEvent: 'first_reproduction',
    modifier: {
      productionMultiplier: {
        colony: { biomass: 2 },
        nucleoid: { biomass: 2 },
      },
    },
  },
  {
    id: 'rapid_reproduction_up2',
    basePolicy: 'rapid_reproduction',
    name: 'Genetic Redundancy',
    family: 'Expansion',
    description:
      'Redundant genes let Colony Clusters run far more cheaply on feedstock.',
    unlockInsight: 50,
    requiresEvent: 'population_20',
    modifier: {
      upkeepMultiplier: { colony: { nutrients: 0.5 } },
    },
  },
  // --- parallel_experiments (Research) ---
  {
    id: 'parallel_experiments_up1',
    basePolicy: 'parallel_experiments',
    name: 'Peer Review',
    family: 'Research',
    description:
      'Cross-checking findings yields materially more insight per exploring individual.',
    unlockInsight: 36,
    requiresEvent: 'insight_50',
    modifier: {
      allocationBonus: {
        exploration: { insight: 0.08 },
      },
    },
  },
  {
    id: 'parallel_experiments_up2',
    basePolicy: 'parallel_experiments',
    name: 'Interdisciplinary Teams',
    family: 'Research',
    description:
      'Gatherers occasionally surface useful observations, adding a trickle of insight.',
    unlockInsight: 52,
    modifier: {
      allocationBonus: {
        gathering: { insight: 0.02 },
      },
    },
  },
];
