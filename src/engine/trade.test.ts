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

function port() {
  const c = town();
  c.discoveries['human.market_days'] = true;
  c.discoveries['human.river_navigation'] = true;
  c.buildings['human.market'] = 1;
  c.buildings['human.river_dock'] = 1;
  c.resources.stone = 96;
  return c;
}
it('keeps land and river independent through reload and rewards only unloaded cargo', () => {
  const c = port();
  const boat = sendCaravan(c, 4, 'forest', 'barge');
  expect(boat.resources.stone).toBe(0);
  expect(boat.deliveries).toBeUndefined();
  expect(tradePreview(boat, 1, 'forest').reason).toContain('busy');
  const human = advanceCamp(sendCaravan(boat, 1), 125);
  const save = createCampaignSave(initialEconomyState, {
    ...newCampaign(),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
  const loaded = loadSave(saveToString(save)).campaign.human!;
  expect(loaded).toEqual(human);
  loaded.resources.charcoal = campCapacity(loaded).charcoal;
  const waiting = advanceCamp(loaded, 40000);
  expect(waiting.deliveries).toEqual({ ridge: 1 });
  expect(waiting.barge?.remainingMs).toBe(0);
  waiting.resources.charcoal = 0;
  const done = advanceCamp(waiting, 1000);
  expect(done.resources.charcoal).toBe(16);
  expect(done.deliveries).toEqual({ ridge: 1, forest: 4 });
  expect(done.barge).toBeUndefined();
  expect(tradePreview(done, 2, 'forest', 'barge')).toMatchObject({
    price: 22,
    capacity: 5,
  });
  expect(tradePreview(done, 1, 'ridge').price).toBe(40);
});
it('offers bounded partner-specific discounts and keeps the domestic reserve on both lanes', () => {
  const c = port();
  for (const [count, prices] of [
    [2, [40, 24, 12]],
    [3, [37, 22, 11]],
    [8, [34, 20, 10]],
    [1000, [34, 20, 10]],
  ] as const) {
    c.deliveries = { ridge: count, forest: count, forge: count };
    expect(
      (['ridge', 'forest', 'forge'] as const).map(
        (id) => tradePreview(c, 1, id).price,
      ),
    ).toEqual(prices);
  }
  const p = tradePreview(c, 2, 'ridge', 'barge');
  c.resources.food = p.cost + p.reserve - 1;
  expect(sendCaravan(c, 2, 'ridge', 'barge')).toBe(c);
  c.resources.food++;
  expect(sendCaravan(c, 2, 'ridge', 'barge').resources.food).toBe(p.reserve);
  delete c.buildings['human.market'];
  expect(tradePreview(c).price).toBe(40);
  expect(sendCaravan(c, 2, 'forest', 'barge')).toBe(c);
});
it('rejects invalid freight, reputation and underfilled boats', () => {
  const c = port();
  for (const loads of [1, 5, 2.5])
    expect(sendCaravan(c, loads, 'forest', 'barge')).toBe(c);
  const run = sendCaravan(c, 2, 'forest', 'barge');
  for (const patch of [
    { version: 1 },
    { loads: 1 },
    { remainingMs: 36001 },
    { partner: 'unknown' },
  ])
    expect(validHumanCamp({ ...run, barge: { ...run.barge, ...patch } })).toBe(
      false,
    );
  for (const deliveries of [{ ridge: -1 }, { forest: 1.5 }, { fake: 10 }])
    expect(validHumanCamp({ ...c, deliveries })).toBe(false);
  delete c.buildings['human.river_dock'];
  expect(sendCaravan(c, 2, 'forest', 'barge')).toBe(c);
});

it('prepays once, waits for room between trips and never renews the contract', () => {
  const c = port();
  expect(sendCaravan(c, 1, 'ridge', 'caravan', 3)).toBe(c);
  c.deliveries = { ridge: 7 };
  const reserve = tradePreview(c).reserve;
  c.resources.food = 110 + reserve;
  expect(sendCaravan(c, 1, 'ridge', 'caravan', 3)).toBe(c);
  c.resources.food++;
  const paid = sendCaravan(c, 1, 'ridge', 'caravan', 3);
  expect(paid.resources.food).toBe(reserve);
  expect(paid.caravan).toMatchObject({
    version: 3,
    tripsLeft: 3,
    tripMs: 30000,
  });
  const first = advanceCamp(paid, 30000);
  expect(first.deliveries?.ridge).toBe(8);
  first.resources.iron = campCapacity(first).iron;
  first.buildings['human.stone_road'] = 3;
  const held = advanceCamp(first, 61000);
  expect(held.caravan).toMatchObject({ remainingMs: 0, tripsLeft: 2 });
  expect(held.deliveries?.ridge).toBe(8);
  held.resources.iron = 0;
  const last = advanceCamp(held, 250);
  expect(last.caravan).toMatchObject({ remainingMs: 30000, tripsLeft: 1 });
  const done = advanceCamp(last, 90000);
  expect(done.caravan).toBeUndefined();
  expect(done.deliveries?.ridge).toBe(10);
  expect(done.resources.iron).toBe(8);
  for (const patch of [
    { tripsLeft: 4 },
    { tripsLeft: 0 },
    { tripMs: 0 },
    { tripMs: 31000 },
    { remainingMs: 30001 },
  ]) {
    expect(
      validHumanCamp({ ...paid, caravan: { ...paid.caravan, ...patch } }),
    ).toBe(false);
  }
});
