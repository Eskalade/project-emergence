import { it, expect } from 'vitest';
import { createHumanCamp, newCampaign, validCampaign } from './campaign';
import { initialEconomyState } from './economy';
import { createCampaignSave, loadSave, saveToString } from './save';
it('round-trips both tutorial preferences without altering chapter progress', () => {
  const human = createHumanCamp();
  human.tutorial = {
    version: 1,
    completed: ['human.shelter'],
    dismissed: true,
    replay: false,
  };
  const campaign = {
    ...newCampaign(),
    human,
    originsComplete: true,
    originsTutorial: {
      version: 1 as const,
      completed: ['origins.membrane'],
      dismissed: false,
      replay: true,
    },
  };
  const save = createCampaignSave(
    structuredClone(initialEconomyState),
    campaign,
  );
  expect(loadSave(saveToString(save)).campaign).toEqual(campaign);
  expect(
    validCampaign({
      ...campaign,
      originsTutorial: { ...campaign.originsTutorial, replay: 'yes' },
    }),
  ).toBe(false);
  expect(
    validCampaign({
      ...campaign,
      human: { ...human, tutorial: { ...human.tutorial, replay: 1 } },
    }),
  ).toBe(false);
  expect(
    validCampaign({
      ...campaign,
      originsTutorial: {
        ...campaign.originsTutorial,
        completed: ['duplicate', 'duplicate'],
      },
    }),
  ).toBe(false);
});
