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
];
