import { describe, it, expect } from 'vitest';
import {
  createHumanCamp,
  newCampaign,
  validHumanCamp,
  type HumanCamp,
} from './campaign';
import { discoveries } from '../content/settlement';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
import {
  advanceCamp,
  assignWorker,
  buildCamp,
  campCapacity,
  campRates,
  canBuildCamp,
  charcoalPreview,
  charKilnCrew,
  discoverCamp,
  firingPreview,
  startCharcoal,
  startFiring,
  studyWorkers,
  workerSlots,
} from './settlement';
function village() {
  const c = createHumanCamp();
  c.housing = 20;
  c.resources = {
    food: 100,
    wood: 100,
    stone: 60,
    knowledge: 0,
    population: 10,
  };
  c.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 3,
    'human.kiln': 2,
    'human.char_kiln': 2,
  };
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  c.discoveries['human.insulated_kilns'] = false;
  c.discoveries['human.bonded_brickwork'] = false;
  c.workers = {
    foraging: 2,
    woodcutting: 1,
    stoneworking: 0,
    farming: 0,
    observing: 2,
    studying: 3,
  };
  c.settlementProgress = {
    revealedDiscoveries: {},
    populationPeak: 10,
    villageEstablished: true,
  };
  return c;
}
const reload = (c: HumanCamp) =>
  loadSave(
    saveToString(
      createCampaignSave(structuredClone(initialEconomyState), {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human: c,
      }),
    ),
  ).campaign.human!;
describe('char burning banks a firing ingredient and fires bricks with it', () => {
  it('pays wood once and rejects missing labour/capability/fuel/space or duplicate starts without changing anything', () => {
    const c = village(),
      started = startCharcoal(c, 1);
    expect(started.resources.wood).toBe(94);
    expect(started.resources.charcoal).toBeUndefined();
    expect(started.charcoal?.output).toBe(4);
    expect(started.charcoal?.woodPaid).toBe(6);
    expect(startCharcoal(started, 1)).toBe(started); // one batch at a time
    expect(started.workers).toEqual(c.workers);
    for (const batches of [0, 2, -1, NaN, Infinity])
      expect(startCharcoal(c, batches)).toBe(c);
    for (const broken of [
      { ...c, resources: { ...c.resources, wood: 5 } },
      {
        ...c,
        resources: {
          ...c.resources,
          charcoal: campCapacity(c).charcoal - 1,
        },
      },
      { ...c, workers: { ...c.workers, studying: 0 } },
      { ...c, buildings: { ...c.buildings, 'human.char_kiln': 0 } },
      { ...c, discoveries: { ...c.discoveries, 'human.charcoal': false } },
    ])
      expect(startCharcoal(broken, 1)).toBe(broken);
    expect(reload(c)).toEqual(c);
    expect(reload(started)).toEqual(started);
  });
  it('tends on Study hands while banked, then restores research staff on completion', () => {
    const c = village();
    expect(studyWorkers(c)).toBe(3);
    expect(charcoalPreview(c, 1).crew).toBe(2); // two Kilns, spare Study hands
    const active = startCharcoal(c, 1);
    expect(charKilnCrew(active)).toBe(2);
    expect(studyWorkers(active)).toBe(1);
    let done = advanceCamp(active, 14750);
    expect(done.charcoal?.workLeft).toBeCloseTo(0.5);
    expect(done.resources.charcoal).toBeUndefined();
    done = advanceCamp(done, 250);
    expect(done.charcoal).toBeUndefined();
    expect(done.resources.charcoal).toBe(4);
    expect(studyWorkers(done)).toBe(3);
    const noSpare = startCharcoal(
      { ...c, workers: { ...c.workers, studying: 2 } },
      1,
    );
    expect(charKilnCrew(noSpare)).toBe(2);
    expect(studyWorkers(noSpare)).toBe(0);
  });
  it('pauses safely without assigned workers or food and advances identically across saved partial steps', () => {
    let c = startCharcoal(village(), 5);
    c = assignWorker(c, 'studying', -3);
    expect(advanceCamp(c, 10000).charcoal).toEqual(c.charcoal);
    c = assignWorker(c, 'studying', 3);
    c.resources.food = 0;
    c.workers.foraging = 0;
    expect(advanceCamp(c, 10000).charcoal).toEqual(c.charcoal);
    c.workers.foraging = 2;
    const whole = advanceCamp(c, 32137);
    let split = reload(advanceCamp(c, 137));
    for (const ms of [13, 1001, 20000, 2999, 7987])
      split = advanceCamp(split, ms);
    expect(split).toEqual(whole);
    expect(whole.charcoal!.workLeft).toBeLessThan(c.charcoal!.workLeft);
    expect(reload(whole)).toEqual(whole);
  });
  it('holds finished Charcoal when storage fills mid-batch and credits it exactly once room frees', () => {
    let c = village();
    c = startCharcoal(c, 1);
    c.resources.charcoal = campCapacity(c).charcoal; // fill the brim before it finishes
    const held = reload(advanceCamp(c, 15000));
    expect(held.charcoal).toBeDefined();
    expect(held.charcoal!.workLeft).toBe(0);
    expect(held.resources.charcoal).toBe(campCapacity(held).charcoal);
    expect(
      held.history!.filter((e) => e.message === 'Prepared 4 Charcoal.'),
    ).toHaveLength(0);
    expect(startCharcoal(held, 1)).toBe(held); // still full, cannot start another
    // Firing consumes the banked fuel, freeing room so the held batch completes.
    const fired = startFiring(held, 1, 'charcoal');
    expect(fired.resources.charcoal).toBe(campCapacity(held).charcoal - 6);
    const credited = advanceCamp(fired, 15000);
    expect(credited.charcoal).toBeUndefined();
    expect(credited.resources.charcoal).toBe(
      campCapacity(held).charcoal - 6 + 4,
    );
    expect(
      credited.history!.filter((e) => e.message === 'Prepared 4 Charcoal.'),
    ).toHaveLength(1);
  });
  it('banks Wood into Charcoal and spends it as the firing kiln ingredient instead of Wood', () => {
    const banked = advanceCamp(startCharcoal(village(), 1), 15000);
    expect(banked.resources.charcoal).toBe(4);
    const needMore = firingPreview(banked, 1, 'charcoal');
    expect(needMore.wood).toBe(0);
    expect(needMore.charcoal).toBe(6);
    expect(needMore.output).toBe(4);
    expect(needMore.canStart).toBe(false); // only 4 banked, the kiln wants 6
    const more = advanceCamp(startCharcoal(banked, 1), 15000);
    expect(more.resources.charcoal).toBe(8);
    const fired = startFiring(more, 1, 'charcoal');
    expect(fired.firing?.woodPaid).toBe(0);
    expect(fired.firing?.charcoal).toBe(6);
    expect(fired.resources.charcoal).toBe(2);
    const done = advanceCamp(fired, 15000);
    expect(done.firing).toBeUndefined();
    expect(done.resources.bricks).toBe(4);
    expect(done.resources.charcoal).toBe(2);
  });
  it('offers Wood or Charcoal as the firing fuel and defaults to Wood', () => {
    const c = village();
    const wood = firingPreview(c, 1);
    expect(wood.wood).toBe(6);
    expect(wood.charcoal).toBe(0);
    expect(wood.canStart).toBe(true);
    const fired = startFiring(c, 1); // default fuel is Wood
    expect(fired).not.toBe(c);
    expect(fired.firing?.woodPaid).toBe(6);
    expect(fired.firing?.charcoal).toBeUndefined();
    const charcoal = firingPreview(c, 1, 'charcoal');
    expect(charcoal.wood).toBe(0);
    expect(charcoal.charcoal).toBe(6);
    expect(charcoal.canStart).toBe(false); // no banked Charcoal yet
    expect(startFiring(c, 1, 'charcoal')).toBe(c); // rejected, unchanged
  });
  it('gates the Char Kiln behind the Char Burning discovery', () => {
    let c = village();
    expect(canBuildCamp(c, 'human.char_kiln')).toBe(true);
    expect(
      buildCamp(c, 'human.char_kiln').camp.buildings['human.char_kiln'],
    ).toBe(3);
    c = buildCamp(c, 'human.char_kiln').camp;
    c.discoveries['human.charcoal'] = false;
    expect(canBuildCamp(c, 'human.char_kiln')).toBe(false);
    expect(buildCamp(c, 'human.char_kiln').camp).toBe(c);
  });
  it('reveals Char Burning from research, not from imported Char Kiln stock', () => {
    let c = village();
    c.discoveries['human.charcoal'] = false;
    c.buildings['human.char_kiln'] = 1;
    expect(discoverCamp(c, 'human.charcoal').success).toBe(false);
    c.resources.knowledge = 20;
    c = discoverCamp(c, 'human.charcoal').camp;
    expect(c.discoveries['human.charcoal']).toBe(true);
  });
  it('rejects malformed charcoal and charcoal-fuelled firing jobs while keeping old camps valid', () => {
    const c = village();
    expect(validHumanCamp(c)).toBe(true);
    expect(reload(c)).toEqual(c);
    for (const charcoal of [-1, NaN, Infinity, null])
      expect(
        validHumanCamp({ ...c, resources: { ...c.resources, charcoal } }),
      ).toBe(false);
    const active = startCharcoal(c, 1);
    for (const bad of [
      null,
      [],
      { ...active.charcoal, version: 2 },
      { ...active.charcoal, workLeft: Infinity },
      { ...active.charcoal, workLeft: 31 },
      { ...active.charcoal, batches: 2 },
      { ...active.charcoal, output: 5 },
      { ...active.charcoal, woodPaid: 5 },
    ])
      expect(validHumanCamp({ ...c, charcoal: bad })).toBe(false);
    const fired = startFiring(
      { ...c, resources: { ...c.resources, charcoal: 20 } },
      1,
      'charcoal',
    );
    for (const bad of [
      null,
      [],
      { ...fired.firing, version: 2 },
      { ...fired.firing, workLeft: Infinity },
      { ...fired.firing, batches: 2 },
      { ...fired.firing, output: 5 },
      { ...fired.firing, woodPaid: 6 }, // a charcoal batch must pay no Wood
      { ...fired.firing, charcoal: 5 }, // the batch needs 6 Charcoal
    ])
      expect(validHumanCamp({ ...c, firing: bad })).toBe(false);
  });
  it('keeps the continuous charcoal rate zero like other batched payouts', () => {
    const c = village();
    expect(campRates(c).charcoal).toBe(0);
    const active = startCharcoal(c, 1);
    expect(campRates(active).charcoal).toBe(0);
    expect(workerSlots(c, 'studying')).toBe(c.buildings['human.workshop'] ?? 0);
  });
});
