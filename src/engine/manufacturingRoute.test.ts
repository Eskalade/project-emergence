import { signature } from './heritage';
import { observations } from './memory';
import { adopt, earned } from './traditions';
import { commission, networkIds, surveyIds } from './projects';
import { objectivePlan } from './objectivePlan';
import { it, expect } from 'vitest';
import { initialEconomyState } from './economy';
import {
  newCampaign,
  enterHuman,
  validHumanCamp,
  type HumanCamp,
} from './campaign';
import { advanceChapter, campaignPurchase } from './origins';
import { structures } from '../content/structures';
import {
  discoveries,
  type CampBuildingId,
  type DiscoveryId,
  type CampJob,
} from '../content/settlement';
import {
  advanceCamp,
  queueOrder,
  economicSample,
  launch,
  sendCaravan,
  tradePreview,
  assignWorker,
  buildCamp,
  discoverCamp,
  startFiring,
  startCharcoal,
  startLime,
  mixConcrete,
  startManufacturing,
  freeWorkers,
  campSupply,
  setStockRule,
  education,
} from './settlement';
import type { Product } from '../content/manufacturing';

// Twelve campaign routes share this test. Allow for slower CI hardware.
const routeBudget = { timeout: 20_000 };
it('compares twelve unseeded cell-to-Mars routes', routeBudget, () => {
  const campaign = newCampaign();
  let state = structuredClone(initialEconomyState);
  for (const [id, ms] of [
    ['membrane', 0],
    ['ribosome', 6500],
    ['colony', 65000],
  ] as const) {
    state = advanceChapter(state, campaign, ms);
    const purchase = campaignPurchase(
      state,
      campaign,
      structures.find((s) => s.id === id)!,
    );
    expect(purchase.success).toBe(true);
    state = purchase.newState;
  }
  let c = enterHuman(campaign, state).human!;
  const act = (name: string, attempt: (c: HumanCamp) => HumanCamp) => {
    for (let i = 0; i < 240; i++) {
      const next = attempt(c);
      if (next !== c) {
        c = next;
        expect(validHumanCamp(c)).toBe(true);
        return;
      }
      c = advanceCamp(c, 1000);
    }
    throw Error(
      'Stalled at ' +
        name +
        JSON.stringify([
          c.resources,
          c.workers,
          c.buildings,
          c.simulationSeconds,
          c.manufacturing,
        ]),
    );
  };
  const build = (id: CampBuildingId) => act(id, (c) => buildCamp(c, id).camp);
  const staff = (job: CampJob, delta = 1) =>
    act(job, (c) => assignWorker(c, job, delta));
  const learn = (id: DiscoveryId) => {
    if (c.discoveries[id]) return;
    for (const req of discoveries.find((d) => d.id === id)!.requires ?? [])
      learn(req);
    act(id, (c) => discoverCamp(c, id).camp);
  };
  const make = (product: Product, powered = false) => {
    act(product, (c) => startManufacturing(c, product, 1, powered));
    for (let i = 0; c.manufacturing && i < 30; i++) c = advanceCamp(c, 1000);
    expect(c.manufacturing).toBeUndefined();
  };
  staff('woodcutting', 3);
  build('human.shelter');
  build('human.wood_camp');
  build('human.hearth');
  staff('woodcutting', -1);
  staff('observing');
  learn('human.stoneworking');
  build('human.stone_camp');
  staff('stoneworking', 2);
  learn('human.toolmaking');
  build('human.workshop');
  staff('woodcutting', -1);
  staff('studying');
  learn('human.cultivation');
  build('human.farm');
  staff('foraging', -1);
  staff('farming');
  learn('human.cooperation');
  build('human.meeting_hall');
  expect(c.settlementProgress?.villageEstablished).toBe(true);
  const village = c.simulationSeconds;
  learn('human.seed_selection');
  learn('human.apprenticeship');
  build('human.shelter');
  build('human.hearth');
  staff('observing');
  learn('human.timber_joinery');
  learn('human.brick_firing');
  build('human.kiln');
  act('first firing', (c) => startFiring(c, 1));
  learn('human.written_records');
  learn('human.insulated_kilns');
  staff('farming');
  build('human.workshop');
  staff('studying');
  learn('human.ore_dressing');
  build('human.metal_works');
  build('human.char_kiln');
  act('charcoal', (c) => startCharcoal(c, 5));
  learn('human.sawmilling');
  learn('human.steelmaking');
  expect(freeWorkers(c)).toBeGreaterThan(0);
  make('iron');
  build('human.sawmill');
  build('human.steelworks');
  make('lumber');
  build('human.row_houses');
  make('iron');
  make('steel');
  learn('human.machine_tools');
  make('lumber');
  build('human.machine_shop');
  make('parts');
  const firstParts = c.simulationSeconds;
  learn('human.precision_gauges');
  const gauges = c.simulationSeconds;
  learn('human.steam_engine');
  build('human.steam_engine');
  make('lumber', true);
  build('human.tool_factory');
  make('iron');
  make('steel');
  make('lumber', true);
  make('parts', true);
  build('human.instrument_works');
  staff('studying');
  const works = c.simulationSeconds;
  build('human.kiln');
  act('bricks', (c) => startFiring(c, 5));
  learn('human.lime_burning');
  learn('human.power_plant');
  build('human.lime_kiln');
  build('human.cement_kiln');
  build('human.concrete_mixer');
  act('lime', (c) => startLime(c, 5));
  act('bricks', (c) => startFiring(c, 5));
  build('human.power_plant');
  learn('human.transistor');
  act('concrete', mixConcrete);
  act('concrete', mixConcrete);
  act('bricks', (c) => startFiring(c, 5));
  build('human.semiconductor_fab');
  c = advanceCamp(c, 2000);
  expect(campSupply(c).computingPower).toBeGreaterThan(0);
  expect(c.produced.parts).toBe(8);
  expect(c.simulationSeconds + 71.5).toBeLessThan(3600);
  console.log({
    village,
    firstParts,
    gauges,
    works,
    fab: c.simulationSeconds,
  });

  const fab = c.simulationSeconds;
  staff('woodcutting', 2);
  learn('human.scribe_training');
  act('library bricks', (c) => startFiring(c, 5));
  build('human.library');
  learn('human.papermaking');
  build('human.paper_mill');
  make('paper', true);
  build('human.school');
  learn('human.printing');
  build('human.printing_press');
  learn('human.production_planning');
  const plan = (product: Product, target: number) => {
    c = setStockRule(c, { product, target, reserve: false });
    expect(c.workshop?.rules.some((r) => r.product === product)).toBe(true);
  };
  plan('paper', 12);
  plan('books', 8);
  learn('human.higher_learning');
  build('human.university');
  const university = c.simulationSeconds;
  staff('studying');
  learn('human.medicine');
  build('human.clinic');
  learn('human.natural_science');
  learn('human.engineering');
  learn('human.organisation');
  learn('human.mathematics');
  learn('human.peer_review');
  build('human.society');
  learn('human.experimentation');
  if ((c.resources.charcoal ?? 0) < 4) act('fuel', (c) => startCharcoal(c, 5));
  plan('iron', 8);
  plan('lumber', 8);
  plan('steel', 6);
  plan('parts', 4);
  plan('instruments', 4);
  build('human.laboratory');
  learn('human.modelling');
  expect(education(c)).toMatchObject({
    pairs: 1,
    societies: 1,
    studyBonus: 35,
    labs: 1,
  });
  expect(campSupply(c).labKnowledge).toBeCloseTo(0.6);
  expect(validHumanCamp(c)).toBe(true);
  console.log({ fab, university, modelling: c.simulationSeconds });

  const modelling = c.simulationSeconds;
  learn('human.cartwrights');
  build('human.trading_post');
  build('human.freight_cart');
  act('kiln shipment', (c) => sendCaravan(c, 3, 'forest'));
  act('fuel', (c) => startCharcoal(c, 5));
  learn('human.mechanical_saws');
  learn('human.precision_turning');
  plan('bearings', 6);
  learn('human.fuel_pressing');
  build('human.fuel_press');
  build('human.aux_generator');
  plan('briquettes', 8);
  learn('human.factory_system');
  build('human.factory');
  const factory = c.simulationSeconds;
  learn('human.electric_drives');
  plan('motors', 3);
  build('human.motor_hall');
  learn('human.refrigeration');
  build('human.cold_store');
  learn('human.rail_rolling');
  build('human.rolling_mill');
  plan('rails', 8);
  learn('human.railways');
  const road = tradePreview(c, 1, 'forest');
  build('human.rail_station');
  expect(tradePreview(c, 1, 'forest').seconds).toBeLessThan(road.seconds);
  act('rail freight', (c) => sendCaravan(c, 5, 'forest', 'caravan', 1, true));
  const station = c.simulationSeconds;
  learn('human.mass_production');
  build('human.assembly_line');
  learn('human.lab_power');
  learn('human.urban_wiring');
  if ((c.resources.concrete ?? 0) < 4) act('concrete', mixConcrete);
  build('human.tenement');
  expect(c.simulationSeconds - modelling).toBeLessThan(600);
  expect(c.deliveries?.forest).toBe(8);
  console.log({ modelling, factory, station, city: c.simulationSeconds });
  expect(validHumanCamp(c)).toBe(true);

  const city = c.simulationSeconds;
  learn('human.telegraphy');
  plan('relays', 6);
  build('human.telegraph_office');
  learn('human.printed_circuits');
  build('human.electronics_works');
  plan('circuits', 6);
  learn('human.stored_program');
  build('human.computer_centre');
  learn('human.microprocessors');
  plan('processors', 4);
  learn('human.parallel_computing');
  build('human.server_rack');
  learn('human.computer_aided_design');
  build('human.design_studio');
  plan('designs', 4);
  learn('human.programmable_control');
  build('human.control_room');
  learn('human.digital_archiving');
  build('human.data_archive');
  learn('human.numerical_control');
  const information = c.simulationSeconds - city;
  expect(information).toBeLessThan(600);
  c = setStockRule(c, {
    product: 'parts',
    target: (c.resources.parts ?? 0) + 4,
    reserve: false,
    robotic: true,
    guard: { resource: 'electricalPower', minimum: 5 },
  });
  for (let i = 0; i < 120 && !c.manufacturing?.robotic; i++)
    c = advanceCamp(c, 1000);
  console.log({
    information,
    robotWait: c.simulationSeconds - city - information,
    parts: c.resources.parts,
    designs: c.resources.designs,
    power: c.resources.electricalPower,
  });
  expect(c.manufacturing?.robotic).toBe(true);
  expect(c.simulationSeconds - city - information).toBeLessThan(15);
  const parts = c.resources.parts ?? 0;
  c = advanceCamp(c, 13000);
  expect(c.resources.parts).toBeGreaterThan(parts);
  expect(validHumanCamp(c)).toBe(true);

  const titles = new Set<string>();
  const checkpoint = c;
  const times: number[] = [];
  for (const specialist of [
    'shared',
    'precision',
    'timber',
    'metallurgy',
    'education',
    'electronics',
    'aerospace',
    'all',
    'projects',
    'inFlight',
    'foundry',
    'tables',
    'interruption',
  ] as const) {
    c = structuredClone(checkpoint);
    if (specialist === 'interruption')
      c = setStockRule(c, { product: 'circuits', target: 0, reserve: false });
    const tradition =
      specialist === 'tables' || specialist === 'foundry' ? specialist : null;
    if (tradition) {
      expect(earned(c, tradition)).toBe(true);
      c = adopt(c, tradition);
    }
    const staged = !!tradition || specialist === 'inFlight';
    const projects = specialist === 'projects' || staged;
    const start = c.simulationSeconds;
    for (const s of [
      'timber',
      'metallurgy',
      'precision',
      'education',
      'electronics',
    ] as const)
      if (projects || specialist === 'all' || specialist === s)
        build(`human.${s}_line`);
    const invest = (step: number) => {
      for (const id of networkIds)
        act(id + step, (c) => commission(c, { kind: 'works', id, step }));
      if (step === 2)
        act('spares', (c) =>
          commission(c, { kind: 'works', id: 'freight', step: 3 }),
        );
    };
    if (specialist === 'projects') for (const step of [0, 1, 2]) invest(step);
    learn('human.rocketry');
    build('human.rocket_works');
    plan('boosters', 4);
    learn('human.avionics');
    if (projects || specialist === 'all' || specialist === 'aerospace')
      build('human.aerospace_line');
    build('human.integration_lab');
    plan('payloads', 4);
    learn('human.orbital_flight');
    if ((c.resources.concrete ?? 0) < 2) act('concrete', mixConcrete);
    build('human.launch_pad');
    const fly = (id: Parameters<typeof launch>[1]) => {
      act(id, (c) => launch(c, id));
      if (projects && id !== 'mars') {
        const next = commission(c, { kind: 'flight', id: 'navigate' });
        expect(next.orbit?.flight?.task).toBe('navigate');
        expect(next.resources.designs ?? 0).toBe(
          (c.resources.designs ?? 0) - (tradition === 'tables' ? 0 : 1),
        );
        c = next;
      }
      console.log(id, c.simulationSeconds - start);
    };
    fly('satellite');
    if (projects && specialist !== 'foundry')
      act('reserve fuel', (c) => startCharcoal(c, 5));
    if (staged) invest(0);
    learn('human.telemetry');
    c.objective = { kind: 'build', id: 'human.tracking_array', target: 1 };
    expect(objectivePlan(c)?.done).toBe(false);
    if (specialist === 'interruption') {
      c = advanceCamp(c, 60000);
      const stalled = c;
      const observation = observations(
        c.memory!.samples,
        economicSample(c),
      ).find(
        (r) =>
          typeof r.signal !== 'string' &&
          r.signal.product === 'circuits' &&
          r.signal.block === 'goal',
      );
      expect(observation).toMatchObject({ hits: 6, current: true });
      expect(economicSample(c).gaps.circuits).toBe(2);
      plan('circuits', 6);
      build('human.tracking_array');
      const automatic = c.simulationSeconds - stalled.simulationSeconds;
      c = queueOrder(stalled, {
        product: 'circuits',
        batches: 1,
        powered: false,
      });
      expect(c.workshop?.queue[0]?.product).toBe('circuits');
      build('human.tracking_array');
      const manual = c.simulationSeconds - stalled.simulationSeconds;
      expect(manual).toBeLessThan(automatic);
      expect(objectivePlan(c)?.done).toBe(true);
      console.log('Tracking Array recovery', { manual, automatic });
      continue;
    }
    build('human.tracking_array');
    expect(objectivePlan(c)?.done).toBe(true);
    fly('satellite');
    if (staged) invest(1);
    learn('human.docking');
    fly('labs');
    if (staged) invest(2);
    learn('human.deep_space');
    c.objective = { kind: 'launch', id: 'mars', target: 1 };
    expect(objectivePlan(c)?.done).toBe(false);
    fly('moon');
    fly('mars');
    expect(objectivePlan(c)?.reason).toContain('In flight');
    if (projects) {
      for (const id of surveyIds) {
        c = advanceCamp(
          c,
          id === 'ice' ? 15000 : id === 'basalt' ? 15000 : 30000,
        );
        act(id, (c) => commission(c, { kind: 'survey', id }));
        expect(c.orbit?.flight?.remaining).toBeGreaterThan(0);
      }
      expect(c.orbit?.flight?.id).toBe('mars');
      c = advanceCamp(c, c.orbit!.flight!.remaining * 250);
    } else c = advanceCamp(c, 90000);
    if (tradition) {
      console.log(
        'remaining',
        tradition,
        c.resources.charcoal,
        c.resources.designs,
      );
      expect(earned(c, 'survey')).toBe(true);
      c = adopt(c, 'survey');
      expect(c.tradition).toBe('survey');
    } else times.push(c.simulationSeconds - start);
    const calls = c.council!.history;
    expect(calls).toHaveLength(10);
    console.log(
      'Miss',
      specialist,
      calls.reduce((n, v) => n + Math.abs(v.food - v.actualFood), 0),
      calls.filter((v) => v.people !== v.actualPeople).length,
    );
    console.log('Mars', specialist, c.simulationSeconds - start);
    expect(c.simulationSeconds - start).toBeLessThan(750);
    expect(objectivePlan(c)?.done).toBe(true);
    expect(c.orbit?.mars).toBe(1);
    expect(c.heritage?.deeds.orbital).toHaveLength(4);
    titles.add(signature(c.heritage));
    expect(c.heritage?.deeds.industrial).toHaveLength(6);
    expect(c.heritage?.deeds.scholarly).toHaveLength(10);
    expect(c.heritage?.deeds.automated).toHaveLength(1);
    expect(c.memory?.samples).toHaveLength(60);
    expect(c.memory?.samples.some((s) => s.goal?.id === 'mars')).toBe(true);
    expect(c.memory?.deliveries.some((d) => d.product === 'boosters')).toBe(
      true,
    );
    if (specialist === 'inFlight')
      console.log(
        'Memory bytes',
        JSON.stringify(c.memory).length,
        'deliveries',
        c.memory?.deliveries.length,
      );
    expect(validHumanCamp(c)).toBe(true);
  }
  expect(titles.size).toBe(8);
  expect(times.at(-1)).toBeLessThan(times.at(-2)!);
  expect(times.at(-1)).toBeLessThan(times.at(-3)! + 60);
  expect(times.slice(1, -3).every((seconds) => seconds < times[0]!)).toBe(true);
  expect(times.at(-3)).toBeLessThan(Math.min(...times.slice(0, -3)));
});
