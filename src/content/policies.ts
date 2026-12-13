import type { AllocationType } from './allocations';
import type { ResourceId } from './resources';

// Policy definitions for the colony. Policies add effects, conditional
// behaviour and synergies on top of the economy; they do not replace the
// player's purchases, allocations and research decisions.
//
// Each policy is a small declarative modifier. The engine applies the
// modifiers of the unlocked policies. This keeps policy logic in typed content
// and the engine, never in UI event handlers (see AGENTS.md).

// A modifier multiplies a structure's production or upkeep, boosts per-person
// allocation yields, or reduces population upkeep (as a fraction 0..1).
export interface PolicyModifier {
  productionMultiplier?: Record<string, Partial<Record<ResourceId, number>>>;
  upkeepMultiplier?: Record<string, Partial<Record<ResourceId, number>>>;
  allocationBonus?: Partial<
    Record<AllocationType, Partial<Record<ResourceId, number>>>
  >;
  upkeepReduction?: Partial<Record<ResourceId, number>>;
}

export interface PolicyDefinition {
  id: string;
  name: string;
  family: string;
  description: string;
  // Insight spent to unlock. Knowledge unlocks a policy permanently; operating
  // it costs nothing beyond the unlock.
  unlockInsight: number;
  // Adjustable priority. Present for the policy-card interface; the focused
  // prototype's policies do not yet conflict, so ordering is not exercised.
  priority: number;
  modifier: PolicyModifier;
  // Unlock gate: this policy only becomes available once the named base policy
  // is already unlocked. Forms a prerequisite tree so later policies read as
  // earned rather than always-on.
  requiresPolicy?: string;
}

// Initial policy subset for the focused prototype. Four cards spanning four
// families, each tied to one resource stream so the player can feel the
// difference immediately.
export const policies: PolicyDefinition[] = [
  {
    id: 'efficient_membranes',
    name: 'Efficient Membranes',
    family: 'Acquisition',
    description:
      'Tighter membrane tissue yields more nutrients per membrane, at the same energy cost.',
    unlockInsight: 10,
    priority: 1,
    modifier: {
      productionMultiplier: {
        membrane: { nutrients: 1.5 },
      },
    },
  },
  {
    id: 'reserved_feeding',
    name: 'Reserved Feeding',
    family: 'Reserves',
    description:
      'Store-feeding practices let the colony sustain itself on less feedstock, cutting per-capita nutrient upkeep.',
    unlockInsight: 15,
    priority: 1,
    modifier: {
      upkeepReduction: { nutrients: 0.25 },
    },
  },
  {
    id: 'focused_gathering',
    name: 'Focused Gathering',
    family: 'Learning',
    description:
      'Coordinated collection channels gathered effort into usable energy, doubling the energy gathered per individual.',
    unlockInsight: 10,
    priority: 1,
    modifier: {
      allocationBonus: {
        gathering: { energy: 0.15 },
      },
    },
  },
  {
    id: 'curiosity',
    name: 'Curiosity',
    family: 'Exploration',
    description:
      'A restless drive to investigate turns exploring individuals into twice the insight per person.',
    unlockInsight: 12,
    priority: 1,
    modifier: {
      allocationBonus: {
        exploration: { insight: 0.1 },
      },
    },
  },
  {
    id: 'selective_uptake',
    name: 'Selective Uptake',
    family: 'Acquisition',
    description:
      'Specialised transport proteins preferentially harvest the richest nutrients, multiplying the output of the colony\u2019s uptake structures.',
    unlockInsight: 14,
    priority: 1,
    requiresPolicy: 'efficient_membranes',
    modifier: {
      productionMultiplier: {
        villus: { nutrients: 1.5 },
        pilus: { nutrients: 1.5 },
      },
    },
  },
  {
    id: 'stress_response',
    name: 'Stress Response',
    family: 'Protection',
    description:
      'When resources run low, the colony shuts down non-essential work and tolerates scarcity, cutting per-capita upkeep of feedstock and energy.',
    unlockInsight: 16,
    priority: 1,
    modifier: {
      upkeepReduction: { nutrients: 0.15, energy: 0.1 },
    },
  },
  {
    id: 'quorum_sensing',
    name: 'Quorum Sensing',
    family: 'Cooperation',
    description:
      'Chemical signals let the colony act as one: coordinated gathering channels every individual\u2019s effort, boosting the nutrients and energy collected per person.',
    unlockInsight: 18,
    priority: 1,
    requiresPolicy: 'focused_gathering',
    modifier: {
      allocationBonus: {
        gathering: { nutrients: 0.08, energy: 0.04 },
      },
    },
  },
  {
    id: 'rapid_reproduction',
    name: 'Rapid Reproduction',
    family: 'Expansion',
    description:
      'The colony divides faster, multiplying the biomass each reproduction site and genetic store produces.',
    unlockInsight: 16,
    priority: 1,
    requiresPolicy: 'reserved_feeding',
    modifier: {
      productionMultiplier: {
        colony: { biomass: 1.5 },
        nucleoid: { biomass: 1.5 },
      },
    },
  },
  {
    id: 'parallel_experiments',
    name: 'Parallel Experiments',
    family: 'Research',
    description:
      'Running several lines of inquiry at once turns explorers into researchers, yielding more insight per exploring individual.',
    unlockInsight: 20,
    priority: 1,
    requiresPolicy: 'curiosity',
    modifier: {
      allocationBonus: {
        exploration: { insight: 0.05 },
      },
    },
  },
];
