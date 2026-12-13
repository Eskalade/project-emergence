import type { ResourceId } from './resources';

// A purchasable biological structure. These are early equivalents of
// buildings, not literal factories inside an isolated cell.
//
// Production and upkeep are rates per structure per second. A negative rate is
// consumption (upkeep), a positive rate is income. Costs, upkeep, production
// and prerequisites let the player read the bottleneck directly.

export interface StructureDefinition {
  id: string;
  name: string;
  description: string;
  cost: Partial<Record<ResourceId, number>>;
  upkeep?: Partial<Record<ResourceId, number>>;
  production: Partial<Record<ResourceId, number>>;
  prerequisite?: string;
  maxCount?: number;
}

// Biological structures for the colony economy. Numbers are proposed balance
// targets; tune them from playtest, not from guesswork.

export const structures: StructureDefinition[] = [
  {
    id: 'membrane',
    name: 'Protective Membrane',
    description:
      'A tough outer matrix that filters nutrients from the environment, spending a little operating energy to keep the colony fed.',
    cost: { nutrients: 50, energy: 20 },
    upkeep: {},
    production: { nutrients: 2, energy: -1 },
    maxCount: 6,
  },
  {
    id: 'villus',
    name: 'Nutrient Vilus',
    description:
      'A finger-like projection that raises nutrient uptake without draining energy. Cheaper to run than a membrane but gathers less per unit.',
    cost: { nutrients: 40, energy: 25 },
    prerequisite: 'membrane',
    production: { nutrients: 1.2 },
    maxCount: 5,
  },
  {
    id: 'ribosome',
    name: 'Energy Ribosome',
    description:
      'A synthesis site that converts stored nutrients into usable energy. Building one lets energy stop being the thing that runs out first.',
    cost: { nutrients: 60, energy: 30 },
    prerequisite: 'membrane',
    upkeep: { nutrients: 1 },
    production: { energy: 3 },
    maxCount: 6,
  },
  {
    id: 'colony',
    name: 'Colony Cluster',
    description:
      'The central reproduction site. It spins up new biomass the growing population needs, so population can keep climbing instead of stalling.',
    cost: { nutrients: 40, energy: 30 },
    upkeep: { nutrients: 2 },
    production: { biomass: 1 },
    maxCount: 1,
  },
  {
    id: 'cilia',
    name: 'Scouting Cilia',
    description:
      'Fine hairs that sweep the local environment and turn discovery into insight. Unlocks only once energy synthesis is underway and costs a little insight to build.',
    cost: { nutrients: 70, energy: 50, insight: 5 },
    prerequisite: 'ribosome',
    upkeep: { energy: 1 },
    production: { insight: 0.4 },
    maxCount: 3,
  },
];
