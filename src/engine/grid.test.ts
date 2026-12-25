import { schedule, prioritise } from './authority';
import { random } from './guild';
import { it, expect } from 'vitest';
import {
  createHumanCamp,
  newCampaign,
  validHumanCamp,
  type HumanCamp,
} from './campaign';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
import {
  advanceCamp,
  campSupply,
  campRates,
  startManufacturing,
  tradePreview,
  sendCaravan,
  workshopSpeed,
  setStockRule,
  campHousing,
} from './settlement';
import { switchGrid, circuits } from './grid';
function city() {
  const c = createHumanCamp();
  c.resources = {
    food: 90,
    wood: 80,
    stone: 100,
    population: 10,
    knowledge: 0,
    briquettes: 8,
    bearings: 2,
    parts: 2,
    iron: 2,
  };
  c.workers = { ...c.workers, observing: 1, studying: 1, farming: 2 };
  c.housing = 10;
  c.buildings = {
    'human.hearth': 1,
    'human.farm': 1,
    'human.power_plant': 1,
    'human.factory': 1,
    'human.aux_generator': 1,
    'human.cold_store': 1,
    'human.tenement': 1,
    'human.assembly_line': 1,
    'human.motor_hall': 1,
    'human.laboratory': 1,
    'human.meeting_hall': 1,
  };
  c.settlementProgress = {
    populationPeak: 10,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  for (const id of [
    'electric_drives',
    'power_plant',
    'lab_power',
    'factory_system',
    'mass_production',
    'refrigeration',
    'urban_wiring',
    'production_planning',
  ])
    c.discoveries['human.' + id] = true;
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
it('keeps Fab power stable after an empty battery recovers under heavy demand', () => {
  let c = city();
  c.buildings['human.semiconductor_fab'] = 1;
  for (const id of circuits) c = switchGrid(c, id);
  c = advanceCamp(c, 250);
  for (let i = 0; i < 40; i++) {
    expect(campSupply(c).computingPower).toBeCloseTo(1);
    c = advanceCamp(c, 250);
  }
});
it('sheds lower priorities and automatically restores service without destroying housing', () => {
  const old = reload(city());
  expect(old.grid).toBeUndefined();
  const base = campSupply(old);
  let c = old;
  for (const id of circuits) c = switchGrid(c, id);
  expect(campSupply(c).grid.sent).toEqual({
    cooling: 0.5,
    homes: 0.25,
    motors: 0.25,
    industry: 0,
    labs: 0,
  });
  expect(campSupply(c).demand).toBeCloseTo(base.demand - 0.2);
  expect(campSupply(c).mechanicalPower).toBeCloseTo(0.5);
  expect(campSupply(c).knowledge).toBeGreaterThan(base.knowledge);
  c = switchGrid(c, 'labs', true);
  expect(campSupply(c).labKnowledge).toBeCloseTo(base.labKnowledge + 0.5);
  expect(campSupply(c).mechanicalPower).toBe(0);
  c = reload(switchGrid(c, 'auxiliary'));
  expect(campSupply(c).grid.short).toBe(0);
  expect(campRates(c).briquettes).toBeCloseTo(-0.2);
  const resumed = advanceCamp(reload(advanceCamp(c, 1333)), 3667);
  expect(resumed).toEqual(advanceCamp(c, 5000));
  expect(resumed.resources.briquettes).toBeCloseTo(7);
  expect(resumed.resources.electricalPower).toBeCloseTo(6.25);
  expect(campHousing(resumed)).toBe(campHousing(old));
  for (const priority of [['labs', 'labs'], ['unknown'], null])
    expect(validHumanCamp({ ...c, grid: { ...c.grid, priority } })).toBe(false);
});
it('throttles a full battery and only burns a fractional last charge once', () => {
  let c = switchGrid(city(), 'auxiliary');
  c.resources.electricalPower = 100;
  expect(advanceCamp(c, 1000).resources.briquettes).toBe(8);
  c.resources.electricalPower = 0;
  c.buildings['human.power_plant'] = 0;
  c.resources.briquettes = 0.01;
  c = advanceCamp(c, 1000);
  expect(c.resources.electricalPower).toBeCloseTo(0.1);
  expect(c.resources.briquettes).toBeCloseTo(0);
});
it('feeds an automatic motor order, then cuts line demand and protects the inputs', () => {
  let c = switchGrid(city(), 'industry');
  c = setStockRule(c, { product: 'motors', target: 3, reserve: false });
  c = advanceCamp(c, 250);
  expect(c.manufacturing?.product).toBe('motors');
  expect(c.resources.parts).toBe(0);
  expect(campSupply(c).grid.draw).toBe(1);
  expect(workshopSpeed(c, 5)).toBe(2.5);
  expect(advanceCamp(c, 11750).resources.motors).toBeUndefined();
  c = advanceCamp(reload(c), 12000);
  expect(c.resources.motors).toBe(3);
  expect(campSupply(c).grid.draw).toBe(0);
  expect(advanceCamp(c, 30000).resources.motors).toBe(3);
});
it('lets a watermill double sawing while unpowered jobs still finish', () => {
  const c = city();
  c.buildings['human.sawmill'] = 1;
  c.discoveries['human.sawmilling'] = true;
  c.discoveries['human.mechanical_saws'] = true;
  c.chronicle = {
    version: 1,
    clocks: {},
    records: { river: 0 },
    river: { use: 'mill', time: 0 },
  };
  expect(
    advanceCamp(startManufacturing(c, 'lumber', 1, false), 6000).resources
      .lumber,
  ).toBe(8);
});
it('charges express fuel once, locks in prepaid times and leaves barge orders alone', () => {
  const c = city();
  c.buildings['human.trading_post'] = 1;
  c.buildings['human.market'] = 1;
  c.buildings['human.river_dock'] = 1;
  c.deliveries = { forest: 3 };
  for (const id of [
    'pack_trains',
    'fuel_pressing',
    'river_navigation',
    'railways',
  ])
    c.discoveries['human.' + id] = true;
  const barge = tradePreview(c, 2, 'forest', 'barge');
  const regular = sendCaravan(c, 1, 'forest');
  expect(sendCaravan(c, 1, 'forest', 'caravan', 1, true)).toBe(c);
  c.buildings['human.rail_station'] = 1;
  expect(regular.caravan!.remainingMs).toBe(24000);
  expect(tradePreview(c, 2, 'forest', 'barge')).toEqual(barge);
  expect(sendCaravan(c, 2, 'forest', 'barge', 1, true)).toBe(c);
  expect(tradePreview(c, 1, 'forest').seconds).toBe(12);
  const train = reload(sendCaravan(c, 1, 'forest', 'caravan', 3, true));
  expect(train.resources.briquettes).toBe(2);
  expect(train.caravan).toMatchObject({ tripMs: 6000, tripsLeft: 3 });
  const done = advanceCamp(train, 18000);
  expect(done.resources.charcoal).toBe(12);
  expect(done.resources.briquettes).toBe(2);
  expect(done.caravan).toBeUndefined();
  c.resources.briquettes = 5;
  expect(sendCaravan(c, 1, 'forest', 'caravan', 3, true)).toBe(c);
});
it('idles motors when mechanical storage fills and resumes after a paid order', () => {
  let c = switchGrid(city(), 'motors');
  c.resources.mechanicalPower = 100;
  expect(campSupply(c).grid.draw).toBe(0);
  c = startManufacturing(c, 'motors', 1, true);
  expect(c.resources.mechanicalPower).toBe(92);
  expect(campSupply(c).grid.draw).toBe(0.5);
  c = advanceCamp(c, 8000);
  expect(c.resources.mechanicalPower).toBe(100);
  expect(campSupply(c).grid.draw).toBe(0);
});
it('compares ten minutes of factory and research priority with the same lumber target', () => {
  function session(labs: boolean) {
    let c = city();
    c.buildings['human.sawmill'] = 1;
    c.buildings['human.wood_camp'] = 3;
    c.workers.woodcutting = 3;
    c.discoveries['human.sawmilling'] = true;
    c = switchGrid(switchGrid(c, 'industry'), 'labs', labs);
    c = setStockRule(c, { product: 'lumber', target: 8, reserve: false });
    let lumber = 0,
      knowledge = 0;
    for (let i = 0; i < 600; i++) {
      c = advanceCamp(c, 1000);
      lumber += c.resources.lumber ?? 0;
      knowledge += c.resources.knowledge;
      c.resources.lumber = 0;
      c.resources.knowledge = 0;
    }
    return { lumber, knowledge };
  }
  const production = session(false),
    research = session(true);
  console.log({ production, research });
  expect(production.lumber).toBeGreaterThan(research.lumber);
  expect(research.knowledge).toBeGreaterThan(production.knowledge);
});

it(
  'checks constrained priorities against real grid outcomes',
  { timeout: 30000 },
  () => {
    let moved = 0,
      gain = 0,
      blocked = 0;
    for (let i = 0; i < 32; i++) {
      const draw = random((943200 + i) * 7919);
      let c = city();
      c.grid = {
        version: 1,
        priority: ['motors', 'cooling', 'industry', 'homes', 'labs'],
        auxiliary: draw() < 0.35,
      };
      c.resources.electricalPower = draw() * 8;
      c.resources.briquettes = draw() * 3;
      if (draw() < 0.35) c.buildings['human.semiconductor_fab'] = 1;
      if (draw() < 0.6) c = startManufacturing(c, 'motors', 1, false);
      const before = structuredClone(c);
      const result = schedule(c, 'knowledge');
      expect(c).toEqual(before);
      blocked += result.alternatives.filter(
        (a) =>
          a.reason === 'Food risk' ||
          a.reason === 'Fab loss' ||
          a.reason === 'Extra fuel',
      ).length;
      const best = result.best;
      const trial = best ? prioritise(c, 'knowledge', best.id) : c;
      const expected = best?.result ?? result.current;
      const live = advanceCamp(trial, 30000);
      expect(live.resources.knowledge).toBeCloseTo(expected.knowledge);
      expect(live.resources.electricalPower).toBeCloseTo(expected.battery);
      expect(live.resources.food).toBeCloseTo(expected.food);
      expect(live.resources.briquettes).toBeCloseTo(
        c.resources.briquettes! - expected.burn,
      );
      expect(expected.food).toBeGreaterThanOrEqual(result.current.food - 1e-8);
      expect(expected.fab).toBeGreaterThanOrEqual(result.current.fab - 1e-8);
      expect(expected.burn).toBeLessThanOrEqual(result.current.burn + 1e-8);
      if (best) {
        moved++;
        gain += best.result.knowledge - result.current.knowledge;
      }
    }
    console.log('Power', { moved, gain, blocked });
    expect(moved).toBe(30);
    expect(blocked).toBeGreaterThan(0);
    expect(gain).toBeGreaterThan(0);
  },
);

it('requires a matching priority preview and protects food across all objectives', () => {
  let c = city();
  for (const id of ['motors', 'cooling', 'labs', 'industry', 'homes'] as const)
    c = switchGrid(c, id);
  const offer = schedule(c, 'knowledge').best!;
  expect(offer.id).toBe('labs');
  expect(prioritise(c, 'knowledge', offer.id, ['labs'])).toBe(c);
  for (const focus of ['food', 'mechanical', 'work'] as const) {
    const { current, best } = schedule(c, focus);
    if (best) {
      expect(best.result[focus]).toBeGreaterThan(current[focus]);
      expect(
        best.result.trace.every(
          (v, i) =>
            v.food + 1e-8 >= current.trace[i]!.food &&
            v.fab + 1e-8 >= current.trace[i]!.fab,
        ),
      ).toBe(true);
    }
  }
  const busy = city();
  busy.grid = {
    version: 1,
    priority: ['motors', 'industry'],
    auxiliary: false,
  };
  Object.assign(busy.resources, { parts: 10, bearings: 10, iron: 10 });
  const paid = startManufacturing(busy, 'motors', 5, false);
  const report = schedule(paid, 'work');
  expect(report.best?.id).toBe('industry');
  const faster = advanceCamp(prioritise(paid, 'work', 'industry'), 30000);
  expect(faster.resources.motors).toBe(15);
  expect(advanceCamp(paid, 30000).manufacturing).toBeDefined();
});
