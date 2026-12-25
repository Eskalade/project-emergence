import { it, expect } from 'vitest';
import {
  createHumanCamp,
  validHumanCamp,
  newCampaign,
  type HumanCamp,
} from './campaign';
import {
  advanceCamp,
  sendCaravan,
  campCapacity,
  startCoppice,
} from './settlement';
import {
  credits,
  mark,
  archive,
  follow,
  honours,
  reviewStudies,
  observeHeritage,
} from './heritage';
import { discoveries } from '../content/settlement';
import { products } from '../content/manufacturing';
import { adopt } from './traditions';
import { initialEconomyState } from './economy';
import { loadSave, saveToString, createCampaignSave } from './save';
function village() {
  const c = createHumanCamp();
  c.settlementProgress = {
    populationPeak: 6,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  c.buildings = {
    'human.trading_post': 2,
    'human.river_dock': 1,
    'human.market': 1,
    'human.wood_camp': 1,
  };
  c.resources.food = 120;
  c.resources.stone = 70;
  return c;
}
function reload(human: HumanCamp) {
  return loadSave(
    saveToString(
      createCampaignSave(initialEconomyState, {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human,
      }),
    ),
  ).campaign.human!;
}
it('archives a storage setback and recovery beyond the rolling window', () => {
  const c = sendCaravan(village(), 2, 'forest', 'barge');
  c.resources.charcoal = campCapacity(c).charcoal;
  const waiting = advanceCamp(c, 40000);
  expect(waiting.heritage?.notes.waiting?.value).toBe(2);
  expect(honours(waiting.heritage)).toEqual([]);
  waiting.resources.charcoal = 0;
  const done = advanceCamp(reload(waiting), 250);
  expect(done.heritage?.notes.landed?.at).toBe(40.25);
  const later = reload(advanceCamp(done, 660000));
  expect(later.memory?.samples[0]?.at).toBeGreaterThan(41);
  expect(later.heritage?.notes.waiting).toEqual(
    waiting.heritage?.notes.waiting,
  );
  expect(honours(later.heritage)).toHaveLength(1);
});
it('earns stewardship only after three actual recoveries and keeps the first roots', () => {
  let c = follow(village(), 'stewardship');
  for (let i = 1; i <= 3; i++) {
    c.resources.wood = 0;
    c.resources.food = 100;
    c = startCoppice(c, 1);
    expect(credits(c.heritage)).toBe(0);
    c = advanceCamp(c, 50000);
    expect(c.heritage?.deeds.stewardship).toHaveLength(i);
  }
  expect(credits(c.heritage)).toBe(1);
  expect(c.heritage?.pinned).toBeUndefined();
  c = mark(advanceCamp(c, 250), 'industrial', 'iron');
  c = mark(c, 'industrial', 'steel');
  expect(honours(reload(c).heritage).map((d) => d.p)).toEqual([
    'stewardship',
    'stewardship',
    'industrial',
  ]);
});
it('preserves witnessed Study dates without inventing legacy achievements', () => {
  const c = village();
  expect(honours(reviewStudies(c).heritage)).toEqual([]);
  c.simulationSeconds = 60;
  c.discoveryRecord = Object.fromEntries(
    discoveries
      .slice(0, 4)
      .map((d, i) => [
        d.id,
        { time: 40 - i * 5, population: 6, jobs: { studying: i } },
      ]),
  );
  const old = reviewStudies(c);
  expect(honours(old.heritage)[0]?.at).toBe(35);
  expect(reviewStudies(old)).toBe(old);
});
it('bounds twelve achievements and six lessons, prevents repeat or locked redemption and rejects invalid evidence', () => {
  let c = village();
  for (const id of products)
    for (const p of ['industrial', 'automated'] as const) c = mark(c, p, id);
  for (const d of discoveries) c = mark(c, 'scholarly', d.id);
  for (const id of ['ridge', 'forest', 'forge', 'forge'])
    c = mark(c, 'maritime', id);
  for (let i = 0; i < 6; i++)
    c = mark(mark(c, 'stewardship', 'regrowth'), 'orbital', 'labs');
  expect(honours(c.heritage)).toHaveLength(12);
  expect(credits(c.heritage)).toBe(6);
  expect(adopt(c, 'teaching', true)).toBe(c);
  c = adopt(c, 'teaching');
  expect(adopt(c, 'teaching', true)).toBe(c);
  expect(adopt(c, 'foundry', true)).toBe(c);
  c.produced.parts = 8;
  for (let i = 0; i < 6; i++)
    c = reload(adopt(c, i % 2 ? 'teaching' : 'foundry', true));
  expect(credits(c.heritage)).toBe(0);
  expect(adopt(c, 'foundry', true)).toBe(c);
  const d = c.heritage!.deeds.maritime![0]!;
  for (const patch of [
    { spent: 7 },
    { spent: -1 },
    { notes: { waiting: null } },
    { deeds: { maritime: [d, d] } },
    { deeds: { orbital: [{ ...d, id: 'labs', at: 1 }] } },
    { deeds: { unknown: [] } },
  ])
    expect(
      validHumanCamp({ ...c, heritage: { ...c.heritage, ...patch } }),
    ).toBe(false);
});
it('keeps the largest Council miss and first grid recovery', () => {
  const c = village();
  const short = observeHeritage(c, c, 12);
  const restored = observeHeritage(short, short, 0);
  const old = archive(archive(restored, 'miss', 25), 'miss', 110);
  expect(old.heritage?.notes).toMatchObject({
    miss: { value: 25, food: 120 },
    shortage: { value: 12 },
    restored: { value: 0 },
  });
});
