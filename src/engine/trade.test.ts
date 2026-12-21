import { it, expect } from 'vitest';
import { createHumanCamp, newCampaign, validHumanCamp } from './campaign';
import { createCampaignSave, loadSave, saveToString } from './save';
import { initialEconomyState } from './economy';
import {
  advanceCamp,
  campCapacity,
  sendCaravan,
  tradePreview,
} from './settlement';
function town() {
  const c = createHumanCamp();
  c.resources.food = 120;
  c.discoveries['human.pack_trains'] = true;
  c.buildings['human.trading_post'] = 2;
  return c;
}
it('protects current gross upkeep, validates load counts and never spends preserved food', () => {
  const c = town();
  expect(tradePreview(c).max).toBe(2);
  for (const n of [0, -1, 1.2, 3, Infinity, NaN])
    expect(sendCaravan(c, n)).toBe(c);
  c.resources.preserved = 10;
  c.resources.food = 40 + tradePreview(c).reserve - 0.01;
  expect(sendCaravan(c, 1)).toBe(c);
  c.resources.food += 0.01;
  expect(sendCaravan(c, 1).resources.food).toBe(tradePreview(c).reserve);
  delete c.discoveries['human.pack_trains'];
  expect(sendCaravan(c, 1)).toBe(c);
});
it('resumes a paid caravan, holds cargo through a storage race and delivers once', () => {
  const c = town();
  const run = sendCaravan(c, 2);
  expect(run.resources.food).toBe(40);
  expect(sendCaravan(run, 1)).toBe(run);
  const human = advanceCamp(run, 10113);
  const save = createCampaignSave(initialEconomyState, {
    ...newCampaign(),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
  const loaded = loadSave(saveToString(save)).campaign.human!;
  expect(loaded).toEqual(human);
  expect(advanceCamp(loaded, 19886).caravan?.remainingMs).toBe(250);
  loaded.resources.iron = campCapacity(loaded).iron;
  const full = { ...loaded };
  delete full.caravan;
  expect(sendCaravan(full, 1)).toBe(full);
  const waiting = advanceCamp(loaded, 19887);
  expect(waiting.caravan?.remainingMs).toBe(0);
  waiting.resources.iron = 1;
  const done = advanceCamp(waiting, 1000);
  expect(done.resources.iron).toBe(9);
  expect(done.caravan).toBeUndefined();
  for (const patch of [
    { version: 2 },
    { loads: 0 },
    { loads: 1.5 },
    { remainingMs: 30001 },
  ])
    expect(
      validHumanCamp({ ...loaded, caravan: { ...loaded.caravan, ...patch } }),
    ).toBe(false);
});
