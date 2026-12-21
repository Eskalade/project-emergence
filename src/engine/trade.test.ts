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
    { version: 3 },
    { partner: 'constructor' },
    { loads: 0 },
    { loads: 1.5 },
    { remainingMs: 30001 },
  ])
    expect(
      validHumanCamp({ ...loaded, caravan: { ...loaded.caravan, ...patch } }),
    ).toBe(false);
});
it('honours original shipments and fixed departure times despite later roads', () => {
  const c = town();
  c.caravan = { version: 1, loads: 2, remainingMs: 250 };
  expect(validHumanCamp(c)).toBe(true);
  expect(advanceCamp(c, 250).resources.iron).toBe(8);
  delete c.caravan;
  c.resources.stone = 48;
  const run = sendCaravan(c, 2, 'forest');
  expect(run.resources.stone).toBe(0);
  expect(run.resources.food).toBe(120);
  run.buildings['human.stone_road'] = 2;
  expect(advanceCamp(run, 23750).caravan?.remainingMs).toBe(250);
  expect(advanceCamp(run, 24000).resources.charcoal).toBe(8);
});
it('requires both cart and steel knowledge and preserves a freight order on reload', () => {
  const c = town();
  c.resources.lumber = 36;
  expect(sendCaravan(c, 1, 'forge')).toBe(c);
  c.buildings['human.freight_cart'] = 1;
  expect(sendCaravan(c, 1, 'forge')).toBe(c);
  c.discoveries['human.steelmaking'] = true;
  c.buildings['human.stone_road'] = 1;
  expect(tradePreview(c, 1, 'forge')).toMatchObject({
    max: 3,
    capacity: 4,
    seconds: 39,
  });
  const human = sendCaravan(c, 3, 'forge');
  expect(human.resources.lumber).toBe(0);
  const save = createCampaignSave(initialEconomyState, {
    ...newCampaign(),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
  const loaded = loadSave(saveToString(save)).campaign.human!;
  expect(loaded).toEqual(human);
  expect(advanceCamp(loaded, 39000).resources.steel).toBe(18);
});
