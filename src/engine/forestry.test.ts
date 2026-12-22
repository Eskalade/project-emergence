import { expect, it } from 'vitest';
import {
  createHumanCamp,
  newCampaign,
  validHumanCamp,
  type HumanCamp,
} from './campaign';
import { createCampaignSave, loadSave, saveToString } from './save';
import { initialEconomyState } from './economy';
import {
  compare,
  decide,
  finalWorld,
  fit,
  goals,
  neutral,
  validOffice,
} from './forestry';
import {
  advanceCamp,
  openOffice,
  readStand,
  saveAdvice,
  setForestry,
  startCoppice,
  regrowing,
} from './settlement';

function village() {
  const c = createHumanCamp();
  c.housing = 8;
  c.resources = { wood: 70, knowledge: 50, food: 95, stone: 0, population: 8 };
  c.buildings = {
    'human.shelter': 3,
    'human.hearth': 1,
    'human.wood_camp': 1,
    'human.farm': 1,
  };
  c.workers = { ...c.workers, foraging: 2, woodcutting: 1, farming: 2 };
  c.discoveries['human.coppicing'] = true;
  c.settlementProgress = {
    villageEstablished: true,
    populationPeak: 8,
    revealedDiscoveries: {},
  };
  return c;
}
function reload(human: HumanCamp) {
  return loadSave(
    saveToString(
      createCampaignSave(structuredClone(initialEconomyState), {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human,
      }),
    ),
  ).campaign.human!;
}
it('opens once after Coppicing and lets spare hands take a half cut', () => {
  const old = reload(village());
  expect(startCoppice(old, 0.5)).toBe(old);
  const locked = { ...old, discoveries: {} };
  expect(openOffice(locked)).toBe(locked);
  const c = openOffice(old);
  expect(c.resources).toMatchObject({ wood: 50, knowledge: 34 });
  expect(openOffice(c)).toBe(c);
  const job = reload(startCoppice(c, 0.5));
  expect(job.woodland?.workLeft).toBe(6);
  const done = advanceCamp(job, 6000);
  expect(done.woodland?.regrowLeft).toBe(12);
  expect(done.resources.wood).toBeCloseTo(62.4);
  expect(advanceCamp(done, 12000).woodland).toBeUndefined();
});
it('respects a manual takeover, even across a save mid-cut', () => {
  const c = setForestry(openOffice(village()), 'Yield', true);
  expect(advanceCamp(c, 5999).woodland).toBeUndefined();
  const started = advanceCamp(c, 6000);
  expect(started.woodland?.woodGained).toBe(20);
  const manual = reload(setForestry(started, 'Fuel', false));
  expect(advanceCamp(manual, 60000).woodland).toBeUndefined();
  expect(advanceCamp(reload(advanceCamp(c, 6111)), 23889)).toEqual(
    advanceCamp(c, 30000),
  );
});
it('avoids blocked work, full storage and cuts costing more than the timber gained', () => {
  const s = readStand(openOffice(village()));
  for (const patch of [{ crew: 0 }, { wood: 94 }, { growth: 2 }])
    expect(decide({ ...s, ...patch }, 'Yield')).toBe(0);
  expect(decide(s, 'Fuel')).toBe(0);
  expect(decide({ ...s, fuel: 1 }, 'Fuel')).toBe(0.5);
  expect(decide({ ...s, fuel: 1, wood: 40 }, 'Fuel')).toBe(1);
  expect(decide({ ...s, recent: true, wood: 40 }, 'Fuel')).toBe(0.5);
});
it('isolates fitted advice, rejects malformed state and never delegates training', () => {
  const c = openOffice(village());
  const targets = fit('Yield').targets;
  const trained = reload(saveAdvice(c, 'Yield', targets));
  expect(trained.resources).toEqual(c.resources);
  expect(trained.forestry?.fixed).toBe(false);
  expect(advanceCamp(trained, 10000).woodland).toBeUndefined();
  for (const patch of [
    { goal: 'x' },
    { last: 5 },
    { recent: 31 },
    { fixed: 'learned' },
    { models: { Fuel: [200] } },
  ]) {
    const forestry = { ...trained.forestry, ...patch };
    expect(validOffice(forestry)).toBe(false);
    expect(validHumanCamp({ ...trained, forestry })).toBe(false);
  }
});
it.each(goals)(
  'fits %s through feedback and checks every holdout without enabling failed models',
  (g) => {
    const { returns, targets } = fit(g);
    expect(targets).not.toEqual(neutral);
    expect(returns).toHaveLength(14);
    expect(returns.at(-1)!).toBeGreaterThan(returns[0]!);
    const r = compare(g, targets, finalWorld);
    expect(r.learned.score).toBeGreaterThan(r.base.score);
    expect(r.learned.output).toBeGreaterThan(r.fixed.output);
    expect(r.learned.short).toBeLessThan(r.fixed.short);
    expect(r.reasons).toEqual(
      g === 'Yield'
        ? ['Fixed · gain below 5%', 'Manual · gain below 5%']
        : [g === 'Reserve' ? 'Manual · switching' : 'Fixed · gain below 5%'],
    );
  },
);
it('responds to different training experiences and the cost of delayed regrowth', () => {
  const a = fit('Fuel').targets;
  expect(fit('Fuel').targets).toEqual(a);
  expect(fit('Fuel', 73000).targets).not.toEqual(a);
  const s = { ...readStand(village()), wood: 50, growth: 0.8, fuel: 0.8 };
  expect(decide(s, 'Fuel', a)).toBe(0);
  expect(decide({ ...s, penalty: 0.25 }, 'Fuel', a)).toBe(1);
});
it('compares ten minutes of scripted spending under fuel pressure in the full settlement', () => {
  const model = fit('Fuel').targets;
  function session(mode: 'manual' | 'fixed' | 'advice') {
    let c = setForestry(openOffice(village()), 'Fuel', mode === 'fixed');
    c.buildings['human.power_plant'] = 5;
    let missed = 0,
      ready = 0;
    for (let t = 1; t <= 600; t++) {
      c = advanceCamp(c, 1000);
      if (!c.woodland) {
        ready++;
        if (mode === 'manual' && t % 30 === 0 && c.resources.wood < 55)
          c = startCoppice(c, 1);
        if (mode === 'advice' && t % 6 === 0) {
          const cut = decide(readStand(c), 'Fuel', model);
          if (cut) c = startCoppice(c, cut);
        }
      }
      if (t % 30 === 0) {
        if (c.resources.wood >= 10) c.resources.wood -= 10;
        else missed++;
      }
      if (regrowing(c)) expect(c.woodland?.stored).toBe(true);
      expect(c.resources.wood).toBeGreaterThanOrEqual(0);
    }
    return { missed, ready, wood: c.resources.wood };
  }
  const runs = [session('manual'), session('fixed'), session('advice')];
  expect(runs.map((r) => r.missed)).toEqual([3, 0, 0]);
  expect(runs[2]!.wood).toBeGreaterThan(runs[1]!.wood);
  expect(runs[2]!.ready).toBeLessThan(runs[1]!.ready);
});

it('only charges regrowth against staffed cutting, leaving steam automation intact', () => {
  const c = openOffice(village());
  c.buildings['human.steam_engine'] = 3;
  const s = readStand(c);
  expect(s.growth).toBeCloseTo(1.6 * 1.3);
  expect(s.penalty * s.growth).toBeCloseTo(0.4 * 1.3 * 0.5);
});
