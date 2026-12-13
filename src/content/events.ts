import type { ResourceId } from './resources';

// Deterministic milestones for the opening colony. Each event fires exactly
// once, the first time its condition holds, with no randomness. Events are a
// consequence-of-actions log and also gate upgrades: an upgrade that lists an
// event id only becomes available once that milestone has fired.

// A milestone condition. Every listed clause must hold for the event to fire;
// the engine reads the live economy state, so conditions stay pure data.
export interface EventCondition {
  // Each listed resource must be at or above the given level.
  resourceAtLeast?: Partial<Record<ResourceId, number>>;
  // Each listed structure must be owned at or above the given count.
  hasStructure?: Partial<Record<string, number>>;
}

export interface EventDefinition {
  id: string;
  name: string;
  description: string;
  condition: EventCondition;
}

// Opening milestones. Thresholds are proposals; tune from playtest, not from
// guesswork.
export const events: EventDefinition[] = [
  {
    id: 'first_energy',
    name: 'First Light',
    description:
      'Your first Ribosome turns stored nutrients into usable energy.',
    condition: { hasStructure: { ribosome: 1 } },
  },
  {
    id: 'first_reproduction',
    name: 'Colony Forms',
    description:
      'A Colony Cluster begins reproducing the biomass the colony needs.',
    condition: { hasStructure: { colony: 1 } },
  },
  {
    id: 'population_10',
    name: 'Growing Colony',
    description: 'The colony has grown to ten individuals.',
    condition: { resourceAtLeast: { population: 10 } },
  },
  {
    id: 'energy_surplus',
    name: 'Energy Abundance',
    description: 'The colony has banked a surplus of usable energy.',
    condition: { resourceAtLeast: { energy: 250 } },
  },
  {
    id: 'nutrient_surplus',
    name: 'Abundant Feeding',
    description: 'The colony has banked a surplus of nutrients.',
    condition: { resourceAtLeast: { nutrients: 400 } },
  },
  {
    id: 'population_20',
    name: 'Thriving Colony',
    description: 'The colony has grown to twenty individuals.',
    condition: { resourceAtLeast: { population: 20 } },
  },
  {
    id: 'insight_50',
    name: 'Flood of Ideas',
    description: 'The colony has gathered fifty points of insight.',
    condition: { resourceAtLeast: { insight: 50 } },
  },
];
