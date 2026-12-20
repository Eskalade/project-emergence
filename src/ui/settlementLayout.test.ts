import { it, expect } from 'vitest';
import { campBuildings } from '../content/settlement';
import { createHumanCamp } from '../engine/campaign';
import { campCapacity } from '../engine/settlement';
import { districts, stockGroups, settlementStage } from './settlementLayout';

it('lists every structure and stock in exactly one group', () => {
  expect(Object.values(districts).flat().sort()).toEqual(
    campBuildings.map((b) => b.id).sort(),
  );
  expect(Object.values(stockGroups).flat().sort()).toEqual(
    Object.keys(campCapacity(createHumanCamp())).sort(),
  );
});
it('derives stages from milestones even when power and food run out', () => {
  const c = createHumanCamp();
  expect(settlementStage(c)).toBe('Human camp');
  c.settlementProgress = {
    villageEstablished: true,
    populationPeak: 10,
    revealedDiscoveries: {},
  };
  expect(settlementStage(c)).toBe('Village');
  for (const [id, stage] of [
    ['human.kiln', 'Town'],
    ['human.library', 'City'],
    ['human.steam_engine', 'Industrial City'],
    ['human.semiconductor_fab', 'Modern City'],
  ] as const) {
    c.buildings[id] = 1;
    c.resources.food = 0;
    c.resources.wood = 0;
    expect(settlementStage(c)).toBe(stage);
  }
});
