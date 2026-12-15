import type { EconomyState } from '../engine/economy';
import { populationUpkeep, structureFlow } from '../engine/flows';
import { structures } from '../content/structures';
import { policies } from '../content/policies';
import { upgradeDefinitions } from '../content/upgradeDefinitions';
import { GATHER_RATES } from '../content/allocations';
import {
  expedition,
  fieldSurveys,
  lagoonProjectCost,
  surveyEffortRequired,
} from '../content/habitat';
import { discoveryCount, tideAt } from '../engine/habitat';

// Advice only: full operating income minus demand while this team gathers.
// Actual stock-limited rates remain in the resource dashboard. In particular,
// exhausted energy must not make a stalled membrane appear self-sustaining.
export function gatheringBalance(state: EconomyState) {
  const modifiers = [
    ...policies.filter((p) => state.policies[p.id]),
    ...upgradeDefinitions.filter((u) => state.upgrades?.[u.id]),
  ];
  const upkeep = populationUpkeep(state, modifiers);
  const net = {
    nutrients:
      state.allocations.gathering * GATHER_RATES.nutrients - upkeep.nutrients,
    energy: state.allocations.gathering * GATHER_RATES.energy - upkeep.energy,
  };
  for (const def of structures) {
    const flow = structureFlow(def, state.structures[def.id] ?? 0, modifiers);
    for (const k of ['nutrients', 'energy'] as const)
      net[k] += flow.outputs[k] - flow.inputs[k];
  }
  for (const modifier of modifiers)
    for (const type of ['growth', 'gathering', 'exploration'] as const)
      for (const k of ['nutrients', 'energy'] as const)
        net[k] +=
          state.allocations[type] *
          (modifier.modifier.allocationBonus?.[type]?.[k] ?? 0);
  if (state.habitat) {
    net.nutrients +=
      state.habitat.team *
      expedition.gatherNutrients *
      tideAt(state.habitat).phase.gather;
    net.energy += state.habitat.team * expedition.gatherEnergy;
  }
  return net;
}
export interface OpeningAdvice {
  title: string;
  text: string;
  target: 'structures' | 'habitat' | 'allocations' | 'policies';
  structure?: string;
}
export function openingAdvice(state: EconomyState): OpeningAdvice {
  const balance = gatheringBalance(state),
    h = state.habitat;
  if (!state.structures.membrane)
    return {
      title: 'Start a nutrient supply',
      text: 'Build a Protective Membrane. It collects nutrients but spends energy, so energy production is your next investment.',
      target: 'structures',
      structure: 'membrane',
    };
  if (balance.energy < -0.001)
    return {
      title: 'Make energy sustainable',
      text: `Even with the habitat team gathering, operating energy use exceeds income. ${state.structures.ribosome ? 'Add energy production or reduce demand.' : 'Build an Energy Ribosome to convert nutrients into energy.'}`,
      target: 'structures',
      structure: state.structures.ribosome ? 'chromatophore' : 'ribosome',
    };
  if (balance.nutrients < -0.001)
    return {
      title: 'Support your operating costs',
      text: 'Nutrient demand exceeds full operating income even while the habitat team gathers. Add nutrient supply before expanding demand.',
      target: 'structures',
      structure: 'villus',
    };
  const contributors =
    state.resources.population -
    Object.values(state.allocations).reduce((a, b) => a + b, 0) -
    (h?.team ?? 0) +
    state.allocations.growth;
  if (
    state.resources.biomass <= 0 &&
    contributors > 0 &&
    !state.structures.colony
  )
    return {
      title: 'Restore population growth',
      text: 'Biomass is exhausted. A Colony Cluster produces more, but consumes nutrients; check its purchase preview first.',
      target: 'structures',
      structure: 'colony',
    };
  if (!h)
    return {
      title: 'Discover a changing habitat',
      text: 'Enter Tidal Shallows and reserve a small team. You can chart new ground manually or use fixed control; learning is optional.',
      target: 'habitat',
    };
  if (!h.team) {
    const free =
      Math.floor(state.resources.population) -
      Object.values(state.allocations).reduce((a, b) => a + b, 0);
    return {
      title: 'Choose your habitat team',
      text:
        free > 0
          ? `${free} individuals are unassigned. Delegate up to four to begin; those individuals leave ordinary allocation work.`
          : 'Everyone is assigned already. Release some ordinary allocations before delegating a habitat team.',
      target: free > 0 ? 'habitat' : 'allocations',
    };
  }
  if (
    h.interrupted ||
    state.resources.nutrients <= h.nutrientFloor ||
    state.resources.energy <= h.energyFloor
  )
    return {
      title: h.interrupted
        ? 'Replenish expedition supplies'
        : 'Build an expedition buffer',
      text: h.interrupted
        ? 'Exploration is waiting at your protected supplies. Gather to rebuild a buffer, or change your team and limits. Colony upkeep still runs.'
        : 'Current stocks are at or below your expedition limits. Gather to make exploration affordable; colony upkeep continues.',
      target: 'habitat',
    };
  if (discoveryCount(h) < 3) {
    const phase = tideAt(h).phase;
    const missing = (h.progress?.surveys[phase.id] ?? 0) < surveyEffortRequired;
    return {
      title: missing ? 'Chart this tide' : 'Prepare for the next survey',
      text: missing
        ? `Explore during ${phase.name.toLowerCase()} to chart this phase. Gathering builds supplies; basic exploration earns insight but cannot chart habitat surveys.`
        : `This tide is charted. Gather a construction buffer or earn insight while waiting for another phase. ${3 - discoveryCount(h)} surveys remain.`,
      target: 'habitat',
    };
  }
  if (!h.progress?.lagoonUnlocked) {
    if (
      state.resources.biomass < lagoonProjectCost.biomass &&
      !state.structures.colony
    )
      return {
        title: 'Prepare biomass for the lagoon',
        text: 'The lagoon project needs five biomass. Build a Colony Cluster if you need a renewable supply; its nutrient demand is part of the investment.',
        target: 'structures',
        structure: 'colony',
      };
    return {
      title: 'Choose your next foraging ground',
      text: 'All three surveys are charted. The lagoon offers steadier gathering and cheaper expeditions with lower peak insight. Fund it when you can spare the construction supplies.',
      target: 'habitat',
    };
  }
  if (!state.policies.efficient_membranes && state.resources.insight < 10)
    return {
      title: 'Explore for your next investment',
      text: 'Earn 10 insight to compare your first permanent policy. Basic explorers and paid habitat expeditions both earn insight; only the habitat team charts surveys.',
      target: 'habitat',
    };
  if (!state.policies.efficient_membranes)
    return {
      title: 'Invest your insight',
      text: 'Compare permanent policies with more infrastructure. Efficient Membranes improves nutrient supply. Purchases or policy changes pause learned control until the new setup is evaluated.',
      target: 'policies',
    };
  return {
    title: 'Shape your next colony',
    text: 'The first habitat is established. Compare both locations, build a larger production buffer, or try another foraging goal. Keep manual or fixed control whenever it suits your plan.',
    target: 'habitat',
  };
}
export function surveyOpportunity(state: EconomyState) {
  const h = state.habitat!;
  const current = tideAt(h);
  if (discoveryCount(h) === 3) return 'All three field surveys are charted.';
  const field = fieldSurveys.find((s) => s.phase === current.phase.id)!;
  return (h.progress?.surveys[current.phase.id] ?? 0) < surveyEffortRequired
    ? `Available now: ${field.name}. Fund exploration during this tide to chart it.`
    : 'This phase is charted. Gather supplies or earn insight while the tide changes.';
}
