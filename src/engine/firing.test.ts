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
  campHousing,
  campRates,
  campSupply,
  canBuildCamp,
  discoverCamp,
  firingPreview,
  kilnCrew,
  startFiring,
  studyWorkers,
  workerSlots,
} from './settlement';
function village() {
  const c = createHumanCamp();
  c.housing = 18;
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
  };
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  c.discoveries['human.insulated_kilns'] = false;
  c.discoveries['human.bonded_brickwork'] = false;
  c.discoveries['human.limecrete'] = false;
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
describe('paid active-only brick firing and construction', () => {
  it('pays fuel once and rejects missing labour/capability/fuel/space or duplicate starts without changing anything', () => {
    const c = village(),
      started = startFiring(c, 1);
    expect(started.resources.wood).toBe(94);
    expect(started.resources.bricks).toBeUndefined();
    expect(started.firing?.output).toBe(4);
    expect(startFiring(started, 1)).toBe(started);
    expect(started.workers).toEqual(c.workers);
    for (const batches of [0, 2, -1, NaN, Infinity])
      expect(startFiring(c, batches)).toBe(c);
    for (const broken of [
      { ...c, resources: { ...c.resources, wood: 5 } },
      { ...c, resources: { ...c.resources, bricks: campCapacity(c).bricks } },
      { ...c, workers: { ...c.workers, studying: 0 } },
      { ...c, buildings: { ...c.buildings, 'human.kiln': 0 } },
      { ...c, discoveries: { ...c.discoveries, 'human.brick_firing': false } },
    ])
      expect(startFiring(broken, 1)).toBe(broken);
    expect(reload(c)).toEqual(c);
    expect(reload(started)).toEqual(started);
  });
  it('trades assigned Study output for firing while spare scholars sustain apprenticeship, then restores research', () => {
    const c = village(),
      before = campSupply(c).knowledge;
    let active = startFiring(c, 1);
    expect(kilnCrew(active)).toBe(2);
    expect(studyWorkers(active)).toBe(1);
    expect(before - campSupply(active).knowledge).toBeCloseTo(0.8625);
    const beforeBricks = active.resources.bricks;
    expect(campRates(active).bricks).toBe(0);
    expect(active.resources.bricks).toBe(beforeBricks);
    active = advanceCamp(active, 14750);
    expect(active.firing?.workLeft).toBeCloseTo(0.5);
    expect(active.resources.bricks).toBeUndefined();
    active = advanceCamp(active, 250);
    expect(active.firing).toBeUndefined();
    expect(active.resources.bricks).toBe(4);
    expect(campSupply(active).knowledge).toBeCloseTo(before);
    const noSpare = startFiring(
      { ...c, workers: { ...c.workers, studying: 2 } },
      1,
    );
    expect(campSupply(noSpare).knowledge).toBeCloseTo(2 * 0.08 * 1.5 * 1.25); // no active scholar for apprenticeship; proto-writing enriches observers
  });
  it('pauses safely without assigned workers or food and advances identically across saved partial steps', () => {
    let c = startFiring(village(), 5);
    c = assignWorker(c, 'studying', -3);
    expect(advanceCamp(c, 10000).firing).toEqual(c.firing);
    c = assignWorker(c, 'studying', 3);
    c.resources.food = 0;
    c.workers.foraging = 0;
    expect(advanceCamp(c, 10000).firing).toEqual(c.firing);
    c.workers.foraging = 2;
    const whole = advanceCamp(c, 32137);
    let split = reload(advanceCamp(c, 137));
    for (const ms of [13, 1001, 20000, 2999, 7987])
      split = advanceCamp(split, ms);
    expect(split).toEqual(whole);
    expect(whole.firing!.workLeft).toBeLessThan(c.firing!.workLeft);
    expect(reload(whole)).toEqual(whole);
  });
  it('captures paid requirements so insulation upgrades affect future jobs rather than rewriting an existing batch', () => {
    let c = startFiring(village(), 1);
    c.discoveries['human.insulated_kilns'] = true;
    expect(c.firing?.workLeft).toBe(30);
    expect(c.firing?.woodPaid).toBe(6);
    c = advanceCamp(c, 15000);
    const p = firingPreview(c, 1);
    expect(p.wood).toBe(4);
    expect(p.work).toBe(24);
    const next = startFiring(c, 1);
    expect(next.firing?.woodPaid).toBe(4);
    expect(next.firing?.workLeft).toBe(24);
  });
  it('holds finished paid output when space vanishes and credits it exactly once after storage frees', () => {
    let c = village();
    c.resources.bricks = campCapacity(c).bricks - 4;
    c = startFiring(c, 1);
    c.resources.bricks = campCapacity(c).bricks;
    c = reload(advanceCamp(c, 15000));
    expect(c.firing?.workLeft).toBe(0);
    expect(kilnCrew(c)).toBe(0);
    expect(studyWorkers(c)).toBe(3);
    expect(startFiring(c, 1)).toBe(c);
    const before = c.resources.bricks!;
    c = buildCamp(c, 'human.brick_house').camp;
    expect(c.resources.bricks).toBe(before - 7);
    c = advanceCamp(c, 250);
    expect(c.firing).toBeUndefined();
    expect(c.resources.bricks).toBe(before - 3);
    const again = advanceCamp(reload(c), 1000);
    expect(again.resources.bricks).toBe(c.resources.bricks);
    expect(
      again.history!.filter((e) => e.message === 'Fired 4 Bricks.'),
    ).toHaveLength(1);
  });
  it('requires full atomic brick payment and makes repeatable housing, material storage and Libraries useful', () => {
    let c = village();
    const original = structuredClone(c);
    expect(canBuildCamp(c, 'human.brick_house')).toBe(false);
    expect(buildCamp(c, 'human.brick_house').camp).toBe(c);
    expect(c).toEqual(original);
    c.resources.bricks = 100;
    const housing = campHousing(c);
    c = buildCamp(c, 'human.brick_house').camp;
    // Base six from Masonry, plus the full architecture spine's +6 per house.
    expect(campHousing(c)).toBe(housing + 12);
    c.resources.knowledge = 50;
    c = discoverCamp(c, 'human.bonded_brickwork').camp;
    expect(campHousing(c)).toBeGreaterThanOrEqual(housing + 8);
    const slots = workerSlots(c, 'studying'),
      cap = campCapacity(c).knowledge;
    c = buildCamp(c, 'human.library').camp;
    expect(workerSlots(c, 'studying')).toBe(slots + 2);
    expect(campCapacity(c).knowledge).toBe(cap + 75);
    const material = campCapacity(c);
    c = buildCamp(c, 'human.storehouse').camp;
    expect(campCapacity(c).bricks).toBeCloseTo(material.bricks * 1.4);
    expect(campCapacity(c).wood).toBeCloseTo(material.wood * 1.4);
    expect(validHumanCamp(c)).toBe(true);
    expect(reload(c)).toEqual(c);
  });
  it('reveals Masonry from a real completed batch, rather than imported brick stock', () => {
    let c = village();
    c.discoveries['human.masonry'] = false;
    c.resources.knowledge = 50;
    c.resources.bricks = 100;
    expect(discoverCamp(c, 'human.masonry').success).toBe(false);
    c = advanceCamp(startFiring(c, 1), 15000);
    expect(c.produced.bricks).toBe(4);
    expect(c.settlementProgress!.revealedDiscoveries['human.masonry']).toBe(
      true,
    );
    expect(discoverCamp(c, 'human.masonry').success).toBe(true);
    expect(reload(c).produced.bricks).toBe(4);
  });
  it('rejects malformed optional resources and jobs while accepting unchanged old camps', () => {
    const c = village();
    expect(reload(c)).toEqual(c);
    for (const bricks of [-1, NaN, Infinity, null])
      expect(
        validHumanCamp({ ...c, resources: { ...c.resources, bricks } }),
      ).toBe(false);
    const active = startFiring(c, 1);
    for (const bad of [
      null,
      [],
      { ...active.firing, version: 2 },
      { ...active.firing, workLeft: Infinity },
      { ...active.firing, workLeft: 31 },
      { ...active.firing, batches: 2 },
      { ...active.firing, output: 8 },
      { ...active.firing, woodPaid: 0 },
    ])
      expect(validHumanCamp({ ...c, firing: bad })).toBe(false);
  });
});
