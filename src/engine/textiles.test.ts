import { describe, it, expect } from 'vitest';
import {
  createHumanCamp,
  newCampaign,
  validHumanCamp,
  type HumanCamp,
  type TextileKind,
} from './campaign';
import { discoveries } from '../content/settlement';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
import {
  advanceCamp,
  assignWorker,
  assignedWorkers,
  buildCamp,
  canBuildCamp,
  campCapacity,
  campHousing,
  campRates,
  campStock,
  campSupply,
  canDiscover,
  freeWorkers,
  startFiring,
  startTextileWork,
  textileCrew,
  textilePreview,
  workerSlots,
} from './settlement';
function village() {
  const c = createHumanCamp();
  c.housing = 20;
  c.resources = {
    food: 100,
    wood: 100,
    stone: 60,
    knowledge: 50,
    population: 12,
    fibre: 100,
    yarn: 20,
  };
  c.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 2,
    'human.kiln': 1,
    'human.spinning_hut': 2,
    'human.loom': 2,
    'human.wood_camp': 1,
    'human.stone_camp': 1,
  };
  c.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  c.discoveries['human.insulated_kilns'] = false;
  c.discoveries['human.spindle_whorls'] = false;
  c.discoveries['human.loom_weights'] = false;
  c.workers = {
    foraging: 2,
    woodcutting: 1,
    stoneworking: 1,
    observing: 1,
    studying: 1,
    spinning: 2,
    weaving: 2,
    farming: 0,
  };
  c.settlementProgress = {
    populationPeak: 12,
    villageEstablished: true,
    revealedDiscoveries: {},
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
describe('the textile production chain', () => {
  it('keeps missing worker fields absent and preserves unknown saved assignments while enforcing real workforce capacity', () => {
    const c = createHumanCamp(),
      raw = JSON.stringify(c);
    expect(assignedWorkers(c, 'spinning')).toBe(0);
    expect(assignWorker(c, 'spinning', 1)).toBe(c);
    expect(reload(c)).toEqual(c);
    expect(JSON.stringify(c)).toBe(raw);
    c.discoveries['human.hand_spinning'] = true;
    c.resources.stone = 10;
    let n = buildCamp(c, 'human.spinning_hut').camp;
    n = assignWorker(n, 'spinning', 1);
    expect(n.workers.spinning).toBe(1);
    expect(freeWorkers(n)).toBe(2);
    expect(assignWorker(n, 'spinning', 1)).toBe(n);
    expect(assignWorker(n, 'weaving', 1)).toBe(n);
    n = assignWorker(n, 'spinning', -1);
    expect(n.workers.spinning).toBe(0);
    expect(freeWorkers(n)).toBe(3);
    Object.assign(n.workers, { future_role: 1 });
    expect(assignWorker(n, 'future_role', -1).workers).toMatchObject({
      future_role: 0,
    });
    expect(reload(n)).toEqual(n);
  });
  it('adds capped, fed Forager Fibre without changing food and never deletes older over-cap holdings', () => {
    const c = village();
    delete c.resources.fibre;
    const noTech = {
      ...c,
      discoveries: { ...c.discoveries, 'human.fibre_processing': false },
    };
    expect(campSupply(c).food).toBe(campSupply(noTech).food);
    expect(campRates(c).fibre).toBeCloseTo(0.2);
    const n = advanceCamp(c, 1000);
    expect(n.resources.fibre).toBeCloseTo(0.2);
    expect(n.produced.fibre).toBeCloseTo(0.2);
    c.resources.fibre = campCapacity(c).fibre - 0.025;
    const capped = advanceCamp(c, 1000);
    expect(capped.resources.fibre).toBe(campCapacity(c).fibre);
    expect(capped.produced.fibre).toBeCloseTo(0.025);
    c.resources.fibre = 1000;
    expect(advanceCamp(c, 1000).resources.fibre).toBe(1000);
    expect(campRates(c).fibre).toBe(0);
    const old = createHumanCamp();
    expect(advanceCamp(old, 1000).resources.fibre).toBeUndefined();
  });
  it('pays spinning inputs once, keeps Knowledge production independent, and unlocks weaving from actual work rather than held Yarn', () => {
    const c = village();
    c.discoveries['human.loom_weaving'] = false;
    c.resources.yarn = 100;
    expect(canDiscover(c, 'human.loom_weaving')).toBe(false);
    let n = startTextileWork(c, 'spinning', 1);
    expect(n.resources.fibre).toBe(92);
    expect(n.workers).toEqual(c.workers);
    expect(campSupply(n).knowledge).toBe(campSupply(c).knowledge);
    expect(startTextileWork(n, 'spinning', 1)).toBe(n);
    expect(startTextileWork(n, 'weaving', 1)).toBe(n);
    n = advanceCamp(n, 14750);
    expect(n.textileWork?.workLeft).toBeCloseTo(0.5);
    expect(n.resources.yarn).toBe(100);
    n = advanceCamp(n, 250);
    expect(n.textileWork).toBeUndefined();
    expect(n.resources.yarn).toBe(104);
    expect(n.produced.yarn).toBe(4);
    expect(canDiscover(n, 'human.loom_weaving')).toBe(true);
    expect(
      n.settlementProgress!.revealedDiscoveries['human.loom_weaving'],
    ).toBe(true);
  });
  it('weaves exactly paid Yarn into Cloth and reveals practical uses only after real output', () => {
    const c = village();
    c.resources.cloth = 100;
    for (const id of [
      'human.tailoring',
      'human.pack_making',
      'human.loom_weights',
    ])
      c.discoveries[id] = false;
    expect(canDiscover(c, 'human.tailoring')).toBe(false);
    let n = startTextileWork(c, 'weaving', 1);
    expect(n.resources.yarn).toBe(16);
    expect(campRates(n).cloth).toBe(0);
    expect(campRates(n).yarn).toBe(0);
    n = advanceCamp(n, 20000);
    expect(n.resources.cloth).toBe(104);
    expect(n.produced.cloth).toBe(4);
    expect(canDiscover(n, 'human.tailoring')).toBe(true);
    expect(canDiscover(n, 'human.pack_making')).toBe(true);
    expect(canDiscover(n, 'human.loom_weights')).toBe(true);
    expect(advanceCamp(reload(n), 1000).resources.cloth).toBe(104);
  });
  it('pauses unpaid-labour/food shortages safely and runs independent kiln and textile crews without double-allocating people', () => {
    let c = startTextileWork(village(), 'spinning', 1);
    c = assignWorker(c, 'spinning', -2);
    expect(textileCrew(c)).toBe(0);
    expect(advanceCamp(c, 10000).textileWork).toEqual(c.textileWork);
    c = assignWorker(c, 'spinning', 2);
    c.resources.food = 0;
    c.workers.foraging = 0;
    expect(advanceCamp(c, 10000).textileWork).toEqual(c.textileWork);
    c = village();
    c = startFiring(c, 1);
    c = startTextileWork(c, 'spinning', 1);
    const n = advanceCamp(c, 10000);
    expect(n.firing!.workLeft).toBe(20);
    expect(n.textileWork!.workLeft).toBe(10);
    expect(n.workers).toEqual(c.workers);
    expect(assignWorker(n, 'weaving', 100)).toBe(n);
  });
  it('preserves frame partitions, saved inputs and deterministic events through both jobs', () => {
    let c = startFiring(village(), 1);
    c = startTextileWork(c, 'spinning', 5);
    const whole = advanceCamp(c, 120137);
    let split = reload(advanceCamp(c, 137));
    for (const ms of [13, 1001, 20000, 2999, 95987])
      split = advanceCamp(split, ms);
    expect(split).toEqual(whole);
    expect(reload(whole)).toEqual(whole);
    expect(whole.produced.yarn).toBe(20);
    expect(whole.produced.bricks).toBe(4);
  });
  it('retains completed goods when storage disappears and collects exactly once after expansion', () => {
    let c = village();
    c.resources.yarn = campCapacity(c).yarn - 4;
    c = startTextileWork(c, 'spinning', 1);
    c.resources.yarn = campCapacity(c).yarn;
    c = reload(advanceCamp(c, 15000));
    expect(c.textileWork?.workLeft).toBe(0);
    expect(textileCrew(c)).toBe(0);
    expect(startTextileWork(c, 'weaving', 1)).toBe(c);
    const before = c.resources.yarn!;
    c = buildCamp(c, 'human.storeyard').camp;
    c = advanceCamp(c, 250);
    expect(c.resources.yarn).toBe(before + 4);
    expect(c.textileWork).toBeUndefined();
    expect(advanceCamp(reload(c), 1000).resources.yarn).toBe(before + 4);
    expect(c.history!.filter((e) => e.message === 'Made 4 yarn.')).toHaveLength(
      1,
    );
  });
  it('captures production requirements so tool research improves future jobs without rewriting paid work', () => {
    for (const [kind, tech, base, faster] of [
      ['spinning', 'human.spindle_whorls', 30, 20],
      ['weaving', 'human.loom_weights', 40, 30],
    ] as const) {
      let c = startTextileWork(village(), kind, 1);
      c.discoveries[tech] = true;
      expect(c.textileWork!.workLeft).toBe(base);
      c = advanceCamp(c, (base / 2) * 1000);
      expect(c.textileWork).toBeUndefined();
      expect(textilePreview(c, kind, 1).work).toBe(faster);
      expect(startTextileWork(c, kind, 1).textileWork!.workLeft).toBe(faster);
    }
  });
  it('pays every building material atomically and makes Cloth-funded housing and repeatable hauling useful', () => {
    let c = village();
    c.resources.cloth = 4;
    const original = structuredClone(c);
    expect(canBuildCamp(c, 'human.field_shelter')).toBe(false);
    expect(buildCamp(c, 'human.field_shelter').camp).toBe(c);
    expect(c).toEqual(original);
    c.resources.cloth = 100;
    const housing = campHousing(c);
    c = buildCamp(c, 'human.field_shelter').camp;
    expect(campHousing(c)).toBe(housing + 4);
    expect(c.resources.cloth).toBe(95);
    const supply = campSupply(c);
    for (let i = 0; i < 4; i++) c = buildCamp(c, 'human.pack_workshop').camp;
    expect(c.buildings['human.pack_workshop']).toBe(4);
    expect(campSupply(c).wood).toBeCloseTo(supply.wood * 1.2);
    expect(campSupply(c).stone).toBeCloseTo(supply.stone * 1.2);
    expect(reload(c)).toEqual(c);
  });
  it('validates optional resources, assignments and captured jobs while rejecting invalid/duplicate/unauthorised starts', () => {
    const c = village(),
      job = startTextileWork(c, 'spinning', 1).textileWork!;
    for (const resource of ['fibre', 'yarn', 'cloth'])
      for (const bad of [-1, NaN, Infinity, null]) {
        expect(
          validHumanCamp({
            ...c,
            resources: { ...c.resources, [resource]: bad },
          }),
        ).toBe(false);
        expect(
          validHumanCamp({
            ...c,
            produced: { ...c.produced, [resource]: bad },
          }),
        ).toBe(false);
      }
    for (const bad of [
      null,
      [],
      { ...job, kind: 'bad' },
      { ...job, version: 2 },
      { ...job, output: 8 },
      { ...job, workLeft: 31 },
      { ...job, inputPaid: 0 },
      { ...job, batches: 2 },
    ])
      expect(validHumanCamp({ ...c, textileWork: bad })).toBe(false);
    for (const batches of [-1, 0, 2, NaN, Infinity])
      expect(startTextileWork(c, 'spinning', batches)).toBe(c);
    for (const broken of [
      { ...c, resources: { ...c.resources, fibre: 7 } },
      { ...c, workers: { ...c.workers, spinning: 0 } },
      { ...c, discoveries: { ...c.discoveries, 'human.hand_spinning': false } },
      { ...c, resources: { ...c.resources, yarn: campCapacity(c).yarn } },
    ])
      expect(startTextileWork(broken, 'spinning', 1)).toBe(broken);
    expect(startTextileWork(c, 'invalid' as TextileKind, 1)).toBe(c);
    expect(workerSlots(c, 'spinning')).toBe(2);
    expect(
      validHumanCamp({ ...c, workers: { ...c.workers, spinning: 0.5 } }),
    ).toBe(false);
    expect(campStock(createHumanCamp(), 'cloth')).toBe(0);
  });
});
