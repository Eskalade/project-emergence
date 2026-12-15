import { describe, expect, it } from 'vitest';
import { initialEconomyState, tryPurchase } from './economy';
import { advanceEconomy } from './advance';
import { structures } from '../content/structures';
it('reproduces stalled energy recovery with a membrane but no converter', () => {
  let state = tryPurchase(
    structuredClone(initialEconomyState),
    structures.find((s) => s.id === 'membrane')!,
  ).newState;
  state.allocations = {
    growth: 0,
    gathering: Math.floor(state.resources.population),
    exploration: 0,
  };
  state = advanceEconomy(state, structures, 120000);
  expect(state.resources.energy).toBeLessThan(15);
  expect(
    tryPurchase(
      state,
      structures.find((s) => s.id === 'ribosome')!,
    ).success,
  ).toBe(false);
});

import {
  campaignPurchase,
  advanceChapter,
  gatherOrigins,
  originDefinitions,
  originVisible,
} from './origins';
import { newCampaign } from './campaign';
import { createCampaignSave, loadSave, saveToString } from './save';
import { getEffectiveProductionRates } from './economy';
describe('short origins rules', () => {
  it('rejects premature and advanced purchases without spending, while legacy rules remain available', () => {
    const state = structuredClone(initialEconomyState),
      campaign = newCampaign();
    for (const id of ['ribosome', 'colony', 'cilia']) {
      const definition = structures.find((s) => s.id === id)!;
      expect(definition).toBeDefined();
      expect(campaignPurchase(state, campaign, definition).success).toBe(false);
      expect(originVisible(state, id)).toBe(false);
    }
    expect(
      campaignPurchase(
        state,
        campaign,
        structures.find((s) => s.id === 'membrane')!,
      ).success,
    ).toBe(true);
    expect(
      campaignPurchase(
        state,
        newCampaign(true),
        structures.find((s) => s.id === 'colony')!,
      ).success,
    ).toBe(true);
    const advanced = structures.find((s) => s.id === 'cilia')!;
    const funded = {
      ...structuredClone(state),
      structures: { membrane: 1, ribosome: 1 },
      resources: {
        ...state.resources,
        nutrients: 1000,
        energy: 1000,
        insight: 1000,
      },
    };
    expect(tryPurchase(funded, advanced).success).toBe(true);
    expect(campaignPurchase(funded, campaign, advanced).success).toBe(false);
    expect(state.structures).toEqual({});
  });
  it('finishes the normal route without cost changes or a survey/learning requirement', () => {
    let state = structuredClone(initialEconomyState);
    const campaign = newCampaign();
    let elapsed = 0;
    for (const id of ['membrane', 'ribosome', 'colony']) {
      const definition = structures.find((s) => s.id === id)!;
      let result = campaignPurchase(state, campaign, definition);
      while (!result.success && elapsed < 180000) {
        state = advanceChapter(state, campaign, 250);
        elapsed += 250;
        result = campaignPurchase(state, campaign, definition);
      }
      expect(result.success).toBe(true);
      state = result.newState;
    }
    expect(state.habitat).toBeUndefined();
    expect(elapsed).toBeLessThan(180000);
  });
  it('recovers from empty nutrient/energy stocks with the same kernel and truthful paused-production rates', () => {
    let state = {
      ...structuredClone(initialEconomyState),
      structures: { membrane: 1 },
      resources: { ...initialEconomyState.resources, nutrients: 0, energy: 0 },
    };
    const original = structuredClone(state);
    const recovering = gatherOrigins(state, newCampaign());
    let campaign = recovering.campaign;
    state = recovering.state as typeof state;
    const save = loadSave(saveToString(createCampaignSave(state, campaign)));
    expect(save.campaign.originsResting).toBe(true);
    campaign = save.campaign;
    const rates = getEffectiveProductionRates(
      state,
      originDefinitions(campaign),
      [],
    );
    const step = advanceChapter(state, campaign, 250);
    expect((step.resources.energy - state.resources.energy) * 4).toBeCloseTo(
      rates.energy,
      10,
    );
    expect(rates.energy).toBeGreaterThan(0);
    state = advanceChapter(state, campaign, 60000) as typeof state;
    expect(
      campaignPurchase(
        state,
        campaign,
        structures.find((s) => s.id === 'ribosome')!,
      ).success,
    ).toBe(true);
    expect(original.resources.energy).toBe(0);
    const legacy = newCampaign(true);
    expect(gatherOrigins(original, legacy).state).toBe(original);
    expect(advanceChapter(original, legacy, 250)).toEqual(
      advanceEconomy(original, structures, 250),
    );
  });
});
