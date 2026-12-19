import { describe, it, expect } from 'vitest';
import { createHumanCamp, newCampaign, type HumanCamp } from './campaign';
import { discoveries, type DiscoveryId } from '../content/settlement';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
import {
  campCapacity,
  campHousing,
  canDiscover,
  discoverCamp,
  advanceCamp,
} from './settlement';

// A village with every Cement-branch discovery on but nothing else, so the
// container multiplier stays at 1 and the branch's own numbers read cleanly.
// The container/Pottery multipliers would otherwise mask these effects.
function fullyCemented() {
  const c = createHumanCamp();
  c.housing = 0;
  c.resources = {
    food: 400,
    wood: 400,
    stone: 300,
    knowledge: 2000,
    population: 10,
  };
  c.buildings = { 'human.shelter': 3, 'human.hearth': 3 };
  const cement = new Set<DiscoveryId>([
    'human.lime_burning',
    'human.insulated_kilns',
    'human.portland_cement',
    'human.iron_tools',
    'human.hydraulic_lime',
    'human.reinforced_concrete',
    'human.prestress_concrete',
  ]);
  c.discoveries = Object.fromEntries(
    discoveries.filter((d) => cement.has(d.id)).map((d) => [d.id, true]),
  );
  c.settlementProgress = {
    villageEstablished: true,
    populationPeak: 10,
    revealedDiscoveries: {},
  };
  c.workers = {
    foraging: 2,
    farming: 2,
    woodcutting: 1,
    stoneworking: 1,
    observing: 1,
    studying: 2,
  };
  return c;
}
// A village whose prerequisites are discovered but whose targets are not, so
// reachability (canDiscover) can be toggled cleanly without already holding
// the result it is being asked about.
function withPrereqs() {
  const c = createHumanCamp();
  c.housing = 20;
  c.resources = {
    food: 400,
    wood: 400,
    stone: 300,
    knowledge: 2000,
    population: 10,
  };
  c.buildings = { 'human.shelter': 3, 'human.hearth': 3 };
  const prereqs = new Set<DiscoveryId>([
    'human.lime_burning',
    'human.insulated_kilns',
    'human.iron_tools',
  ]);
  c.discoveries = Object.fromEntries(
    discoveries.filter((d) => prereqs.has(d.id)).map((d) => [d.id, true]),
  );
  c.settlementProgress = {
    villageEstablished: true,
    populationPeak: 10,
    revealedDiscoveries: {},
  };
  c.workers = {
    foraging: 2,
    farming: 2,
    woodcutting: 1,
    stoneworking: 1,
    observing: 1,
    studying: 2,
  };
  return c;
}
// Returns a clone with the listed discoveries unset, so assertions never leak
// state into one another.
const withDiscoveriesOff = (c: HumanCamp, ...ids: DiscoveryId[]) => {
  const next = structuredClone(c);
  for (const id of ids) next.discoveries[id] = false;
  return next;
};

describe('Cement branch — hydraulic lime', () => {
  it('lifts fibre storage by a flat low-tier bonus once researched', () => {
    const c = fullyCemented();
    c.buildings['human.fibre_shed'] = 1;
    const plain = campCapacity(
      withDiscoveriesOff(
        c,
        'human.treating',
        'human.tailoring',
        'human.hydraulic_lime',
      ),
    ).fibre;
    expect(plain).toBe(60);
    expect(
      campCapacity(withDiscoveriesOff(c, 'human.treating', 'human.tailoring'))
        .fibre,
    ).toBe(90);
  });
});

describe('Cement branch — concrete capacity ladder', () => {
  it('jumps concrete stores on Portland cement and grows per Cement Kiln and Concrete Mixer', () => {
    // Pre-stressing multiplies every figure, so drop it here to read the
    // additive ladder on its own.
    const ladder = withDiscoveriesOff(
      fullyCemented(),
      'human.prestress_concrete',
    );
    expect(
      campCapacity(withDiscoveriesOff(ladder, 'human.portland_cement'))
        .concrete,
    ).toBe(40);
    expect(campCapacity(ladder).concrete).toBe(80);
    const kiln = {
      ...ladder,
      buildings: { ...ladder.buildings, 'human.cement_kiln': 1 },
    };
    expect(campCapacity(kiln).concrete).toBe(110);
    const mixer = {
      ...kiln,
      buildings: { ...kiln.buildings, 'human.concrete_mixer': 1 },
    };
    expect(campCapacity(mixer).concrete).toBe(140);
  });
  it('pre-stressing multiplies every concrete store', () => {
    const c = fullyCemented();
    c.buildings['human.cement_kiln'] = 1;
    c.buildings['human.concrete_mixer'] = 1;
    const without = withDiscoveriesOff(c, 'human.prestress_concrete');
    expect(campCapacity(without).concrete).toBe(140);
    expect(campCapacity(c).concrete).toBe(210);
  });
});

describe('Cement branch — reinforced housing', () => {
  it('each Rebar and Structure Yard adds two housing once reinforced concrete exists', () => {
    const yard = fullyCemented();
    yard.buildings['human.brick_house'] = 1;
    yard.buildings['human.rebar_yard'] = 1;
    // The +2 is gated entirely on the reinforced-concrete discovery.
    expect(
      campHousing(withDiscoveriesOff(yard, 'human.reinforced_concrete')) + 2,
    ).toBe(campHousing(yard));
  });
});

describe('Cement branch — interlocked reachability', () => {
  it('gates Portland cement on Insulated Kilns, not a pure Knowledge climb', () => {
    const c = withPrereqs();
    expect(campCapacity(c).knowledge).toBeGreaterThan(0);
    expect(
      canDiscover(
        withDiscoveriesOff(c, 'human.insulated_kilns'),
        'human.portland_cement',
      ),
    ).toBe(false);
    expect(canDiscover(c, 'human.portland_cement')).toBe(true);
  });
  it('gates reinforced concrete on iron, and pre-stress on reinforced concrete', () => {
    const c = withPrereqs();
    expect(
      canDiscover(
        withDiscoveriesOff(c, 'human.iron_tools'),
        'human.reinforced_concrete',
      ),
    ).toBe(false);
    expect(canDiscover(c, 'human.reinforced_concrete')).toBe(true);
    const reinforced = discoverCamp(c, 'human.reinforced_concrete');
    expect(reinforced.success).toBe(true);
    expect(
      canDiscover(
        withDiscoveriesOff(reinforced.camp, 'human.reinforced_concrete'),
        'human.prestress_concrete',
      ),
    ).toBe(false);
    expect(canDiscover(reinforced.camp, 'human.prestress_concrete')).toBe(true);
  });
  it('discovers the full interlocked ladder through real play', () => {
    const c = withPrereqs();
    const withKiln = discoverCamp(c, 'human.portland_cement');
    expect(withKiln.success).toBe(true);
    const withReinforced = discoverCamp(
      withKiln.camp,
      'human.reinforced_concrete',
    );
    expect(withReinforced.success).toBe(true);
    const preStressed = discoverCamp(
      withReinforced.camp,
      'human.prestress_concrete',
    );
    expect(preStressed.success).toBe(true);
  });
});

describe('Cement branch — concrete persists through a save round-trip', () => {
  it('banks and restores concrete stock unchanged', () => {
    const c = fullyCemented();
    c.resources.concrete = 120;
    const stepped = advanceCamp(c, 1000);
    expect(stepped.resources.concrete).toBe(120);
    const json = saveToString(
      createCampaignSave(structuredClone(initialEconomyState), {
        ...newCampaign(true),
        activeChapter: 'human',
        originsComplete: true,
        human: stepped,
      }),
    );
    expect(loadSave(json).campaign.human!.resources.concrete).toBe(120);
  });
});
