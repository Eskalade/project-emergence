import { test, expect } from 'vitest';
import { createHumanCamp, validHumanCamp } from './campaign';
import {
  advanceCamp,
  assignWorker,
  campCapacity,
  campSupply,
  forecastCamp,
} from './settlement';

function village() {
  const c = createHumanCamp();
  c.buildings = { 'human.shelter': 3, 'human.meeting_hall': 1 };
  c.housing = 12;
  c.settlementProgress = {
    populationPeak: 8,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  return c;
}
test(
  'held-out settlement minutes against steady net and flat population',
  { timeout: 20_000 },
  () => {
    let seed = 823751;
    const draw = (n: number) =>
      Math.floor(
        ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32) * n,
      );
    const errors: [number, number, number, number] = [0, 0, 0, 0];
    let growth = 0,
      decline = 0;
    for (let i = 0; i < 64; i++) {
      const c = village();
      c.buildings['human.shelter'] = draw(4);
      c.housing = 6 + 2 * c.buildings['human.shelter'];
      c.workers.foraging = draw(4);
      c.resources.food = [0, 4, 10, 30, 118][draw(5)]!;
      c.resources.preserved = draw(9);
      if (c.housing > 6 && c.resources.food >= 10 && campSupply(c).foodNet >= 0)
        c.arrivalProgressMs = draw(180) * 250;
      const copy = structuredClone(c);
      const f = forecastCamp(c);
      expect(c).toEqual(copy);
      const flat = Math.max(
        0,
        Math.min(
          campCapacity(c).food,
          c.resources.food + 60 * campSupply(c).foodNet,
        ),
      );
      const actual = advanceCamp(c, 60000).resources;
      growth += Number(actual.population > 6);
      decline += Number(actual.population < 6);
      errors[0] += Math.abs(f.food - actual.food);
      errors[1] += Number(f.people !== actual.population);
      errors[2] += Math.abs(flat - actual.food);
      errors[3] += Number(6 !== actual.population);
    }
    console.log('Council', errors, growth, decline);
    expect(growth * decline).toBeGreaterThan(0);
    expect(errors[0]).toBeLessThan(0.001);
    expect(errors[1]).toBe(0);
    expect(errors[2]).toBeGreaterThan(errors[0]);
    expect(errors[3]).toBeGreaterThan(errors[1]);
  },
);
test('arrival changes upkeep and food forecast, even with full storage', () => {
  const c = village();
  c.resources.food = 120;
  c.resources.population = 8;
  c.arrivalProgressMs = 44000;
  const f = forecastCamp(c);
  expect(f.arrival).toBe(1);
  expect(f.net).toBeCloseTo(-0.1);
  expect(f.food).toBeCloseTo(114.1);
  expect(advanceCamp(c, 60000).resources.food).toBeCloseTo(f.food);
});
test('rescue, disrupted call, reload, bounded history and invalid data', () => {
  const c = village();
  c.simulationSeconds = 59;
  c.workers.foraging = 1;
  c.resources.food = 5;
  expect(validHumanCamp(c)).toBe(true);
  const start = advanceCamp(c, 1000);
  expect(forecastCamp(start).shortage).toBeCloseTo(24);
  const rescue = assignWorker(start, 'foraging', 1);
  expect(forecastCamp(rescue).shortage).toBeUndefined();
  const saved = JSON.parse(JSON.stringify(advanceCamp(rescue, 19737)));
  expect(validHumanCamp(saved)).toBe(true);
  const end = advanceCamp(saved, 40263);
  expect(end).toEqual(advanceCamp(rescue, 60000));
  const call = end.council!.history[0]!;
  expect(call.food).toBe(0);
  expect(call.actualFood).toBeCloseTo(16.8);
  expect(call.actualFood).toBeCloseTo(forecastCamp(rescue).food);
  const long = advanceCamp(end, 660000);
  expect(long.council!.history).toHaveLength(10);
  expect(validHumanCamp(long)).toBe(true);
  long.council!.history[0]!.at++;
  expect(validHumanCamp(long)).toBe(false);
  end.council!.pending.food = NaN;
  expect(validHumanCamp(end)).toBe(false);
});
