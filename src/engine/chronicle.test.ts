import { expect, it } from 'vitest';
import {
  createHumanCamp,
  validHumanCamp,
  newCampaign,
  type HumanCamp,
} from './campaign';
import { initialEconomyState } from './economy';
import { loadSave, saveToString, createCampaignSave } from './save';
import {
  advanceCamp,
  campCapacity,
  campSupply,
  campProductivity,
  discoveryAvailable,
  discoverCamp,
  startCoppice,
  startPreserve,
  startManufacturing,
} from './settlement';
import { chooseRiver } from './chronicle';
function village() {
  const c = createHumanCamp();
  c.housing = 8;
  c.resources = { food: 90, population: 8, knowledge: 50, wood: 30, stone: 0 };
  c.workers = { ...c.workers, foraging: 0, woodcutting: 0, farming: 2 };
  c.buildings = { 'human.farm': 1, 'human.hearth': 2, 'human.shelter': 3 };
  c.settlementProgress = {
    villageEstablished: true,
    populationPeak: 8,
    revealedDiscoveries: {},
  };
  return c;
}
const tick = (c: HumanCamp, s: number) => advanceCamp(c, s * 1000);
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
it('separates sustained deficits with a real recovery and remembers after reload', () => {
  let c = reload(village());
  const id = 'human.reserve_planning';
  expect(discoveryAvailable(c, id)).toBe(false);
  c.workers.farming = 0;
  c = tick(c, 40);
  expect(c.chronicle?.records.firstLean).toBe(10);
  c.workers.farming = 2;
  c = tick(c, 9);
  c.workers.farming = 0;
  c = tick(c, 11);
  expect(discoveryAvailable(c, id)).toBe(false);
  c.workers.farming = 2;
  c = tick(c, 10);
  c.workers.farming = 0;
  c = reload(tick(c, 9.75));
  expect(discoveryAvailable(c, id)).toBe(false);
  c = tick(c, 0.25);
  expect(c.chronicle?.records.lean).toBe(80);
  const learned = discoverCamp(c, id).camp;
  expect(learned.resources.knowledge).toBe(c.resources.knowledge - 14);
  expect(campCapacity(learned).food).toBe(campCapacity(c).food + 30);
  expect(reload({ ...learned, history: [] }).chronicle).toEqual(c.chronicle);
});
it('rewards paid preparation and recovered woodland without needing a shortage', () => {
  let c = village();
  c.buildings['human.drying_rack'] = 1;
  c.buildings['human.wood_camp'] = 1;
  c.discoveries['human.drying'] = true;
  c.discoveries['human.coppicing'] = true;
  c = tick(startPreserve(c, 1), 10);
  expect(c.chronicle?.records.prepared).toBeDefined();
  const planned = discoverCamp(c, 'human.reserve_planning').camp;
  expect(campCapacity(planned).preserved).toBe(campCapacity(c).preserved + 10);
  c = tick(startCoppice(c, 1), 50);
  expect(c.chronicle?.records.regrowth).toBeDefined();
  const rotated = discoverCamp(c, 'human.rotational_forestry').camp;
  expect(campCapacity(rotated).wood).toBe(campCapacity(c).wood + 20);
  expect(
    campProductivity(tick(startCoppice(rotated, 1), 13)).woodcutting,
  ).toBeCloseTo(campProductivity(c).woodcutting * 0.75);
});
it('compares ten minutes of farming and woodland work with a trading village', () => {
  const c = village();
  c.buildings['human.wood_camp'] = 2;
  c.workers.woodcutting = 2;
  const farms = tick(c, 600);
  expect(farms.chronicle?.records).toEqual({
    surplus: 60,
    stewardship: 60,
    river: 180,
  });
  expect(tick(reload(tick(c, 59.75)), 540.25).chronicle).toEqual(
    farms.chronicle,
  );
  const specialist = discoverCamp(farms, 'human.specialisation').camp;
  expect(campProductivity(specialist)).toEqual(campProductivity(farms));
  specialist.workers = { ...specialist.workers, woodcutting: 3 };
  expect(campProductivity(specialist).woodcutting).toBeCloseTo(
    campProductivity(farms).woodcutting * 1.15,
  );
  const trade = village();
  trade.workers.farming = 0;
  trade.workers.foraging = 4;
  trade.deliveries = { ridge: 2, forest: 1, forge: 1 };
  expect(tick(trade, 600).chronicle?.records).toEqual({
    partners: 0.25,
    trade: 0.25,
    river: 180,
  });
});
it('records generation, haze, a reliable grid and the outage alternative', () => {
  const c = village();
  c.buildings['human.power_plant'] = 1;
  c.buildings['human.semiconductor_fab'] = 1;
  const live = tick(c, 121);
  expect(live.chronicle?.records).toMatchObject({
    generation: 60,
    smoke: 120,
    grid: 120.25,
  });
  const storage = discoverCamp(live, 'human.grid_storage').camp;
  expect(campCapacity(storage).electricalPower).toBe(200);
  expect(storage.resources.electricalPower).toBe(
    live.resources.electricalPower,
  );
  c.resources.wood = 0;
  expect(tick(c, 10).chronicle?.records.outage).toBe(10);
});
it('allows one river use, with an optional paid replacement', () => {
  const c = village();
  expect(chooseRiver(c, 'mill')).toBe(c);
  const ready = tick(c, 180);
  const farm = chooseRiver(ready, 'farms');
  expect(campSupply(farm).food).toBeCloseTo(campSupply(ready).food * 1.15);
  const mill = reload(chooseRiver(farm, 'mill'));
  expect(campSupply(mill).food).toBe(campSupply(ready).food);
  expect(tick(mill, 4).resources.mechanicalPower).toBe(1);
  expect(mill.resources.knowledge).toBe(ready.resources.knowledge - 30);
  expect(chooseRiver(mill, 'marsh')).toBe(mill);
  expect(campProductivity(chooseRiver(ready, 'marsh')).foraging).toBeCloseTo(
    campProductivity(c).foraging + 0.2,
  );
});
it('rejects unknown, future or overfilled memory and leaves early camps alone', () => {
  expect(tick(createHumanCamp(), 200).chronicle).toBeUndefined();
  const c = tick(village(), 1);
  for (const patch of [
    { records: { unknown: 1 } },
    { records: { river: 2 } },
    { clocks: { lean: 11 } },
    { river: { use: 'mill', time: 1 } },
  ])
    expect(
      validHumanCamp({ ...c, chronicle: { ...c.chronicle, ...patch } }),
    ).toBe(false);
});
it('limits each ambient windfall to villages with the matching facility', () => {
  for (const [building, stock, count] of [
    ['human.drying_rack', 'preserved', 5],
    ['human.metal_works', 'iron', 3],
    ['human.sawmill', 'lumber', 3],
    ['human.trading_post', 'iron', 2],
  ] as const) {
    const c = village();
    c.buildings = { [building]: 1 };
    c.worldEvents = {
      version: 1,
      rng: 12,
      sequence: 0,
      pending: null,
      resolved: {},
      untilMs: 250,
      last: null,
    };
    expect(
      tick(
        {
          ...c,
          settlementProgress: {
            ...c.settlementProgress!,
            villageEstablished: false,
          },
        },
        0.25,
      ).resources[stock] ?? 0,
    ).toBe(0);
    expect(tick(c, 0.25).resources[stock]).toBe(count);
    c.resources[stock] = campCapacity(c)[stock] - 1;
    expect(tick(c, 0.25).resources[stock]).toBe(campCapacity(c)[stock]);
  }
});

it('remembers the first local book delivery to a library only once', () => {
  const c = village();
  c.buildings['human.printing_press'] = 1;
  c.buildings['human.library'] = 1;
  c.discoveries['human.printing'] = true;
  c.resources.paper = 12;
  const first = startManufacturing(c, 'books', 1, false);
  expect(tick(first, 1).chronicle?.records.library).toBeUndefined();
  const delivered = tick(first, 25);
  expect(delivered.chronicle?.records.library).toBeDefined();
  const next = tick(startManufacturing(delivered, 'books', 1, false), 25);
  expect(next.resources.books).toBe(8);
  expect(next.chronicle?.records.library).toBe(
    delivered.chronicle?.records.library,
  );
});
