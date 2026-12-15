import { structures } from '../content/structures';
import type { StructureDefinition } from '../content/structures';
import type { CampaignState } from './campaign';
import { tryPurchase, type EconomyState, type ActiveModifier } from './economy';
import { advanceEconomy } from './advance';
export const originNames: Record<string, string> = {
  membrane: 'Membrane',
  ribosome: 'Metabolism',
  colony: 'Colony',
};
export function shortOrigins(campaign: CampaignState) {
  return campaign.originRoute === 'standard' && campaign.originsVersion === 1;
}
export function originVisible(state: EconomyState, id: string) {
  return (
    id === 'membrane' ||
    (id === 'ribosome' && !!state.structures.membrane) ||
    (id === 'colony' &&
      !!state.structures.membrane &&
      !!state.structures.ribosome)
  );
}
export function campaignPurchase(
  state: EconomyState,
  campaign: CampaignState,
  definition: StructureDefinition,
) {
  if (
    campaign.activeChapter !== 'origins' ||
    (shortOrigins(campaign) && !originVisible(state, definition.id))
  )
    return {
      success: false,
      newState: state,
      reason: 'Not available in this chapter',
    };
  return tryPurchase(state, definition);
}
export function originDefinitions(campaign: CampaignState) {
  return shortOrigins(campaign) && campaign.originsResting ? [] : structures;
}
export function advanceChapter(
  state: EconomyState,
  campaign: CampaignState,
  elapsedMs: number,
  modifiers: ActiveModifier[] = [],
) {
  if (campaign.activeChapter !== 'origins') return state;
  return advanceEconomy(
    state,
    originDefinitions(campaign),
    elapsedMs,
    modifiers,
  );
}
export function gatherOrigins(state: EconomyState, campaign: CampaignState) {
  if (!shortOrigins(campaign) || campaign.activeChapter !== 'origins')
    return { state, campaign };
  return {
    state: {
      ...state,
      allocations: {
        growth: 0,
        exploration: 0,
        gathering: Math.max(
          0,
          Math.floor(state.resources.population) - (state.habitat?.team ?? 0),
        ),
      },
    },
    campaign: { ...campaign, originsResting: true },
  };
}
