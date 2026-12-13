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
    cost: { nutrients: 60, energy: 15 },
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
  {
    id: 'pilus',
    name: 'Surface Pilus',
    description:
      'Hair-like appendages that anchor the colony to surfaces and scrape additional nutrients from them. Cheap to run, and gathers on its own without spending operating energy.',
    cost: { nutrients: 45, energy: 20 },
    prerequisite: 'villus',
    production: { nutrients: 1.5 },
    maxCount: 5,
  },
  {
    id: 'chromatophore',
    name: 'Chromatophore',
    description:
      'Light-harvesting compartments that synthesise energy from sunlight and chemicals, with no nutrient feedstock to burn. Energy that does not compete with the colony\u2019s own feeding.',
    cost: { nutrients: 80, energy: 40 },
    prerequisite: 'ribosome',
    production: { energy: 2.2 },
    maxCount: 4,
  },
  {
    id: 'flagellum',
    name: 'Flagellum',
    description:
      'A rotary propulsion tail that carries part of the colony to richer patches of habitat, discovering new ground as it moves. Combines mobility with exploration.',
    cost: { nutrients: 60, energy: 35 },
    prerequisite: 'ribosome',
    production: { insight: 0.3, nutrients: 0.5 },
    maxCount: 3,
  },
  {
    id: 'nucleoid',
    name: 'Nucleoid',
    description:
      'An organised store of genetic material that scales reproduction and preserves hereditary variation, so the colony grows its biomass faster as it matures.',
    cost: { nutrients: 80, energy: 45 },
    prerequisite: 'colony',
    production: { biomass: 0.8 },
    maxCount: 3,
  },
];
