import { describe, it, expect } from 'vitest';
import {
  discoveries,
  type DiscoveryId,
  type CampBuildingId,
} from '../content/settlement';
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
  assignWorker,
  buildCamp,
  canBuildCamp,
  campBuildingCost,
  campCapacity,
  campHousing,
  campRates,
  campSupply,
  canDiscover,
  discoverCamp,
  discoveryAvailable,
  refreshCampProgress,
  workerSlots,
} from './settlement';
function village() {
  const camp = createHumanCamp();
  camp.resources = {
    food: 100,
    wood: 70,
    stone: 50,
    knowledge: 50,
    population: 10,
  };
  camp.housing = 12;
  camp.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.wood_camp': 1,
    'human.workshop': 2,
    'human.stone_camp': 1,
    'human.farm': 2,
    'human.granary': 1,
    'human.meeting_hall': 1,
  };
  camp.workers = {
    foraging: 1,
    farming: 2,
    woodcutting: 1,
    stoneworking: 1,
    observing: 2,
    studying: 2,
  };
  camp.discoveries = Object.fromEntries(
    discoveries.filter((d) => !d.village).map((d) => [d.id, true]),
  );
  return refreshCampProgress(camp);
}
const learn = (camp: HumanCamp, ...ids: DiscoveryId[]) =>
  ids.reduce((c, id) => {
    const next = discoverCamp(c, id);
    expect(next.success, id).toBe(true);
    return next.camp;
  }, camp);
const reload = (human: HumanCamp) =>
  loadSave(
    saveToString(
      createCampaignSave(structuredClone(initialEconomyState), {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human,
      }),
    ),
  ).campaign.human!;
describe('an expanding, remembering village', () => {
  it('allows fourth and later economic buildings, increasing prices and productive capacity without assigning workers', () => {
    for (const id of [
      'human.hearth',
      'human.workshop',
      'human.granary',
      'human.wood_camp',
    ] as CampBuildingId[]) {
      let camp = village();
      camp.buildings[id] = 3;
      camp.resources.wood = 1000;
      camp.resources.stone = 1000;
      const before = structuredClone(camp),
        price = campBuildingCost(camp, id);
      camp = buildCamp(camp, id).camp;
      expect(camp.buildings[id]).toBe(4);
      expect(camp.workers).toEqual(before.workers);
      expect(camp.resources.wood).toBe(1000 - price.wood);
      expect(campBuildingCost(camp, id).wood).toBeGreaterThan(price.wood);
      if (id === 'human.workshop')
        expect(workerSlots(camp, 'studying')).toBe(4);
      if (id === 'human.granary') expect(campCapacity(camp).food).toBe(840);
      if (id === 'human.wood_camp')
        expect(campSupply(camp).wood).toBeGreaterThan(campSupply(before).wood);
      expect(reload(camp)).toEqual(camp);
    }
  });
  it('keeps storage able to fund its own next expansion well beyond three copies', () => {
    let camp = village();
    for (let i = 0; i < 80; i++) {
      const caps = campCapacity(camp),
        cost = campBuildingCost(camp, 'human.storeyard');
      expect(cost.wood).toBeLessThanOrEqual(caps.wood);
      expect(cost.stone).toBeLessThanOrEqual(caps.stone);
      camp.resources.wood = caps.wood;
      camp.resources.stone = caps.stone;
      const result = buildCamp(camp, 'human.storeyard');
      expect(result.success).toBe(true);
      expect(campCapacity(result.camp).wood).toBeGreaterThanOrEqual(caps.wood);
      camp = result.camp;
      expect(validHumanCamp(camp)).toBe(true);
    }
    expect(camp.buildings['human.storeyard']).toBe(80);
  });
  it('requires real prerequisites and a village even when an imported reveal flag is set', () => {
    const camp = createHumanCamp();
    camp.resources.knowledge = 50;
    camp.settlementProgress = {
      revealedDiscoveries: { 'human.irrigation': true },
      populationPeak: 6,
      villageEstablished: false,
    };
    expect(discoveryAvailable(camp, 'human.irrigation')).toBe(true);
    expect(canDiscover(camp, 'human.irrigation')).toBe(false);
    expect(discoverCamp(camp, 'human.irrigation').camp).toBe(camp);
    const grown = village();
    expect(canDiscover(grown, 'human.flint_flaking')).toBe(true);
    expect(canDiscover(grown, 'human.hafted_tools')).toBe(false);
    const tools = learn(grown, 'human.flint_flaking', 'human.cordage');
    expect(canDiscover(tools, 'human.hafted_tools')).toBe(true);
  });
  it('applies strong tool/farm upgrades to actual food accounting and reversible staffed irrigation', () => {
    let camp = village();
    const original = campSupply(camp);
    camp = learn(camp, 'human.flint_flaking', 'human.seed_selection');
    expect(campSupply(camp).food).toBeCloseTo(original.food * 2);
    camp.discoveries['human.irrigation'] = true;
    const irrigated = campSupply(camp).food;
    const released = assignWorker(camp, 'stoneworking', -1);
    expect(irrigated - campSupply(released).food).toBeCloseTo(2 * 0.65);
    expect(campSupply(released).food).toBeCloseTo(original.food * 2);
    const next = advanceCamp(camp, 1000);
    expect(next.resources.food - camp.resources.food).toBeCloseTo(
      campSupply(camp).foodNet,
    );
    expect(campRates(camp).food).toBeCloseTo(campSupply(camp).foodNet);
    camp.resources.food = 0;
    camp.workers.foraging = 0;
    camp.workers.farming = 0;
    expect(campSupply(camp).fulfillment).toBe(0);
    expect(advanceCamp(camp, 1000).resources.stone).toBe(camp.resources.stone);
  });
  it('makes apprenticeship depend on a productive Study slot, and never creates Knowledge without food', () => {
    let camp = learn(
      village(),
      'human.oral_tradition',
      'human.flint_flaking',
      'human.cordage',
      'human.hafted_tools',
    );
    camp.resources.knowledge = 50;
    camp = learn(camp, 'human.apprenticeship');
    expect(campSupply(camp).knowledge).toBeCloseTo(
      2 * 0.08 * 1.5 * 2 + 2 * 0.16,
    );
    camp.buildings['human.workshop'] = 0;
    expect(campSupply(camp).knowledge).toBeCloseTo(2 * 0.08 * 1.5);
    camp.resources.food = 0;
    camp.workers.foraging = 0;
    camp.workers.farming = 0;
    expect(campSupply(camp).knowledge).toBe(0);
  });
  it('banks durable records as an observer knowledge multiplier', () => {
    let camp = village();
    camp.resources.knowledge = 100;
    camp = learn(camp, 'human.oral_tradition', 'human.tallying');
    camp.workers = { ...camp.workers, observing: 2, studying: 0 };
    const before = campSupply(camp);
    camp = learn(camp, 'human.proto_writing');
    const after = campSupply(camp);
    expect(after.knowledge).toBeCloseTo(before.knowledge * 1.25);
    expect(reload(camp)).toEqual(camp);
  });
  it('gives the phonetic alphabet a study knowledge multiplier', () => {
    let camp = village();
    camp.resources.knowledge = 200;
    camp = learn(
      camp,
      'human.oral_tradition',
      'human.tallying',
      'human.proto_writing',
    );
    camp.workers = { ...camp.workers, observing: 0, studying: 2 };
    const before = campSupply(camp);
    camp = learn(camp, 'human.alphabet');
    const after = campSupply(camp);
    expect(after.knowledge).toBeCloseTo(before.knowledge * 1.25);
  });
  it('turns paper into more stored and studied knowledge', () => {
    let camp = village();
    camp.resources.knowledge = 200;
    camp = learn(
      camp,
      'human.oral_tradition',
      'human.tallying',
      'human.proto_writing',
      'human.alphabet',
    );
    camp.workers = { ...camp.workers, observing: 0, studying: 2 };
    const studyBefore = campSupply(camp);
    const capBefore = campCapacity(camp);
    camp = learn(camp, 'human.writing_materials');
    const studyAfter = campSupply(camp);
    const capAfter = campCapacity(camp);
    expect(studyAfter.knowledge).toBeCloseTo(studyBefore.knowledge * 1.15);
    expect(capAfter.knowledge).toBe(capBefore.knowledge + 150);
  });
  it('gates the alphabet on proto-writing and paper on the alphabet', () => {
    const seeded = {
      ...village(),
      discoveries: {
        ...Object.fromEntries(
          discoveries.filter((d) => !d.village).map((d) => [d.id, true]),
        ),
        'human.tallying': true,
      },
      resources: { ...village().resources, knowledge: 200 },
    };
    expect(canDiscover(seeded, 'human.proto_writing')).toBe(true);
    expect(canDiscover(seeded, 'human.alphabet')).toBe(false);
    expect(canDiscover(seeded, 'human.writing_materials')).toBe(false);
  });
  it('retrofits existing storage and housing without losing imported stocks or increasing current population', () => {
    let camp = learn(
      village(),
      'human.clay_preparation',
      'human.controlled_firing',
    );
    const before = campCapacity(camp);
    camp.resources.knowledge = 50;
    camp = learn(camp, 'human.pottery');
    expect(campCapacity(camp).wood).toBe(before.wood * 2);
    expect(campCapacity(camp).food).toBe(480);
    expect(campSupply(camp).knowledge).toBeCloseTo(2 * 0.08 + 2 * 0.16 * 1.25);
    camp.discoveries['human.timber_joinery'] = true;
    expect(campHousing(camp)).toBe(18);
    expect(camp.resources.population).toBe(10);
    camp.resources.wood = 10000;
    expect(advanceCamp(camp, 1000).resources.wood).toBe(10000);
    const old = village();
    const raw = JSON.stringify(old);
    expect(reload(old)).toEqual(old);
    expect(JSON.stringify(old)).toBe(raw);
    expect(old.discoveryRecord).toBeUndefined();
  });
  it('records actual productive jobs once, keeps history through log rollover, and rejects malformed memories', () => {
    let camp = village();
    camp.simulationSeconds = 500;
    camp = learn(camp, 'human.flint_flaking');
    const memory = structuredClone(camp.discoveryRecord);
    expect(memory!['human.flint_flaking']).toEqual({
      time: 500,
      population: 10,
      jobs: camp.workers,
    });
    expect(discoverCamp(camp, 'human.flint_flaking').camp).toBe(camp);
    camp.workers.observing = 0;
    camp.history = [];
    expect(reload(camp).discoveryRecord).toEqual(memory);
    for (const bad of [
      null,
      [],
      { 'human.flint_flaking': { time: 501, population: 10, jobs: {} } },
      {
        'human.flint_flaking': {
          time: 1,
          population: 1,
          jobs: { foraging: 2 },
        },
      },
      { unknown: { time: 1, population: 1, jobs: {} } },
    ]) {
      expect(validHumanCamp({ ...camp, discoveryRecord: bad })).toBe(false);
    }
  });
  it('finances every connected technology through real active production and persists its exact payment and memory', () => {
    let camp = village();
    // Discover every connected technology in prerequisite order. Re-scanning
    // until a full pass makes no progress lets cross-branch interlocks (a Food
    // node gated on a later Metals node) resolve as knowledge accumulates,
    // rather than assuming the discovery array is already dependency-ordered.
    const candidates = discoveries.filter(
      (d) => d.village && d.branch !== 'Construction',
    );
    let progress = true;
    while (progress) {
      progress = false;
      for (const d of candidates) {
        if (camp.discoveries[d.id]) continue;
        if (d.branch === 'Experience' && !discoveryAvailable(camp, d.id))
          continue;
        // Do not bank Knowledge for hidden research requiring an unbuilt institution.
        if (d.institution && !camp.buildings[d.institution]) continue;
        while (
          !canDiscover(camp, d.id) &&
          camp.resources.knowledge < d.knowledge
        ) {
          expect(camp.resources.knowledge).toBeLessThan(d.knowledge);
          camp = advanceCamp(camp, 1000);
        }
        if (canDiscover(camp, d.id)) {
          const before = camp.resources.knowledge;
          camp = learn(camp, d.id);
          expect(camp.resources.knowledge).toBe(before - d.knowledge);
          expect(reload(camp)).toEqual(camp);
          progress = true;
        }
      }
    }
    expect(Object.keys(camp.discoveryRecord!)).toHaveLength(60);
    expect(camp.chronicle?.records.surplus).toBe(60);
    expect(camp.discoveryRecord?.['human.specialisation']).toBeDefined();
    expect(camp.simulationSeconds).toBeLessThan(1500);
    camp = buildCamp(camp, 'human.archive').camp;
    expect(campCapacity(camp).knowledge).toBe(600);
    const cost = campBuildingCost(camp, 'human.shelter');
    expect(cost.wood).toBe(Math.ceil(12 * 1.15 ** 3 * 0.8));
    camp.buildings['human.hearth'] = Number.MAX_SAFE_INTEGER;
    expect(canBuildCamp(camp, 'human.hearth')).toBe(false);
    expect(campBuildingCost(camp, 'human.hearth').stone).toBe(0);
  });
});
