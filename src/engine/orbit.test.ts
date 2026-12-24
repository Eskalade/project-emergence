import { it, expect } from 'vitest';
import {
  createHumanCamp,
  newCampaign,
  validHumanCamp,
  type HumanCamp,
} from './campaign';
import { initialEconomyState } from './economy';
import { createCampaignSave, saveToString, loadSave } from './save';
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
import { missions, redirect, launchTerms } from './orbit';
import {
  advanceCamp,
  launch,
  campProductivity,
  tradePreview,
  campSupply,
  workshopSpeed,
} from './settlement';
function base() {
  const c = createHumanCamp();
  c.buildings['human.launch_pad'] = 1;
  Object.assign(c.resources, {
    boosters: 10,
    payloads: 10,
    electricalPower: 100,
  });
  for (const m of Object.values(missions)) c.discoveries[m.tech] = true;
  return c;
}
it('pays once, locks the pad, and preserves flight terms when adding a pad', () => {
  const c = base();
  expect(launch(c, 'moon')).toBe(c);
  const paid = launch(c, 'satellite');
  expect(paid.resources).toMatchObject({
    boosters: 9,
    payloads: 9,
    electricalPower: 88,
  });
  expect(launch(paid, 'satellite')).toBe(paid);
  paid.buildings['human.launch_pad'] = 2;
  const end = advanceCamp(reload(advanceCamp(paid, 11111)), 18888);
  expect(end.orbit?.satellite).toBe(0);
  const done = advanceCamp(end, 1);
  expect(done.orbit?.satellite).toBe(1);
  expect(done.resources.boosters).toBe(9);
  expect(launch(done, 'satellite')).toBe(done);
  expect(launchTerms(done, 'labs').seconds).toBe(36);
});
it('redirects the fleet between exclusive services and scales with tracking', () => {
  const c = base();
  c.workers.observing = 1;
  c.buildings['human.hearth'] = 1;
  c.buildings['human.tracking_array'] = 1;
  const one = advanceCamp(launch(c, 'satellite'), 30000);
  const two = advanceCamp(launch(one, 'satellite'), 30000);
  const farm = redirect(two, 'crops'),
    freight = redirect(two, 'freight');
  expect(campProductivity(farm).farming).toBeCloseTo(
    1.5 * campProductivity(c).farming,
  );
  expect(campSupply(two).knowledge).toBeGreaterThan(0);
  expect(campSupply(two).knowledge).toBeCloseTo(
    1.5 * campSupply(farm).knowledge,
  );
  expect(tradePreview(freight).seconds).toBeLessThan(tradePreview(two).seconds);
  expect(campProductivity(freight).farming).toBe(campProductivity(c).farming);
});
it('gates expeditions and awards each payoff once', () => {
  const sat = advanceCamp(launch(base(), 'satellite'), 30000);
  const lab = advanceCamp(launch(sat, 'labs'), 45000);
  expect(workshopSpeed(lab, 1, 0, 'designs')).toBe(1.5);
  expect(launch(lab, 'mars')).toBe(lab);
  const moon = advanceCamp(launch(lab, 'moon'), 60000);
  expect(launch(moon, 'moon')).toBe(moon);
  const mars = reload(advanceCamp(launch(moon, 'mars'), 90000));
  expect(launch(mars, 'mars')).toBe(mars);
  mars.buildings['human.semiconductor_fab'] = 1;
  expect(campSupply(mars).computingPower).toBe(1.5);
  mars.resources.electricalPower = 0;
  expect(campSupply(mars).computingPower).toBe(0);
  expect(launch(mars, 'labs')).toBe(mars);
});
it('rejects broken timers and impossible milestones and leaves legacy camps alone', () => {
  const c = launch(base(), 'satellite');
  c.orbit!.flight!.remaining = 121;
  expect(validHumanCamp(c)).toBe(false);
  c.orbit!.mars = 1;
  delete c.orbit!.flight;
  expect(validHumanCamp(c)).toBe(false);
  expect(reload(base()).orbit).toBeUndefined();
});
