import { openView } from './settlementTabs';
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
  createHumanCamp,
  newCampaign,
  type HumanCamp,
} from '../../src/engine/campaign';
import { discoveries } from '../../src/content/settlement';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave } from '../../src/engine/save';
import { campCapacity, campHousing } from '../../src/engine/settlement';
const key = 'emergence/economy/v1';
const cement = new Set([
  'human.insulated_kilns',
  'human.portland_cement',
  'human.iron_tools',
  'human.reinforced_concrete',
  'human.prestress_concrete',
]);
async function snapshot(page: Page) {
  return page.evaluate((k) => {
    dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(k)!);
  }, key);
}
const camp = async (page: Page): Promise<HumanCamp> =>
  (await snapshot(page)).campaign.human;
async function discover(page: Page, name: string) {
  await openView(page, 'Research');
  const button = page.getByRole('button', {
    name: new RegExp(`^Discover ${name}(?::|$)`),
  });
  await expect(button).toBeVisible();
  for (
    let i = 0;
    i < 40 && (await button.getAttribute('aria-disabled')) === 'true';
    i++
  )
    await page.clock.runFor(250);
  await expect(button).toHaveAttribute('aria-disabled', 'false');
  await button.click();
}
async function build(page: Page, name: string, id: string) {
  const before = await camp(page);
  await openView(page, 'City');
  await page
    .getByRole('button', { name: `Build ${name}`, exact: true })
    .click();
  const after = await camp(page);
  expect(after.buildings[id]).toBe((before.buildings[id] ?? 0) + 1);
  return after;
}
test('the cement ladder is reachable only through the kilns, and it scales concrete stores and reinforced housing', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  const human = createHumanCamp();
  human.housing = 10;
  human.resources = {
    food: 600,
    wood: 600,
    stone: 400,
    bricks: 40,
    knowledge: 500,
    population: 10,
  };
  human.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 2,
    'human.farm': 2,
    'human.stone_camp': 1,
  };
  human.workers = {
    foraging: 1,
    woodcutting: 1,
    stoneworking: 2,
    farming: 2,
    observing: 1,
    studying: 2,
  };
  // Masonry + pottery (the Insulated Kilns prerequisites) and the Metals chain
  // up to Iron Tools are seeded so the Cement branch is reachable through the
  // live UI, but the five Cement nodes themselves are held back so the climb is
  // exercised end to end. Housing is 10 to satisfy the population floor; three
  // Shelters add 12 above the base, so the reinforced-housing delta stays on
  // top rather than hidden by the housing floor.
  human.discoveries = Object.fromEntries(
    discoveries.filter((d) => !cement.has(d.id)).map((d) => [d.id, true]),
  );
  human.settlementProgress = {
    villageEstablished: true,
    populationPeak: 10,
    revealedDiscoveries: {},
  };
  human.tutorial.dismissed = true;
  const save = createCampaignSave(structuredClone(initialEconomyState), {
    ...newCampaign(true),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
  await page.addInitScript(
    ({ key, save }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(save));
    },
    { key, save },
  );
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Settlement', exact: true }),
  ).toBeVisible();

  // The kiln, not a Knowledge climb: with tons of knowledge and Masonry in
  // place, Portland Cement stays locked until the Insulated Kilns are researched.
  await openView(page, 'Research');
  await expect(
    page.getByRole('button', { name: 'Discover Portland Cement', exact: true }),
  ).toHaveCount(0);
  const capBeforeConcrete = campCapacity(await camp(page)).concrete;

  await discover(page, 'Insulated Kilns');
  await discover(page, 'Iron Tools');

  // Both Cement roots open the moment their kiln and metals prerequisites land.
  await expect(
    page.getByRole('button', { name: 'Discover Portland Cement', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', {
      name: 'Discover Reinforced Concrete',
      exact: true,
    }),
  ).toBeVisible();

  // Portland cement jumps concrete stores by a fixed 40 over the base the
  // seeded containers and structures already allow.
  await discover(page, 'Portland Cement');
  const capPortland = campCapacity(await camp(page)).concrete;
  expect(capPortland).toBe(capBeforeConcrete + 40);

  await discover(page, 'Reinforced Concrete');

  // A Cement Kiln and a Concrete Mixer each enlarge concrete stores by the same
  // fixed, container-scaled step.
  await build(page, 'Cement Kiln', 'human.cement_kiln');
  const capKiln = campCapacity(await camp(page)).concrete;
  await build(page, 'Concrete Mixer', 'human.concrete_mixer');
  const capMixer = campCapacity(await camp(page)).concrete;
  expect(capMixer - capKiln).toBe(capKiln - capPortland);

  // Pre-stressing multiplies every concrete store.
  await discover(page, 'Prestressed Concrete');
  expect(campCapacity(await camp(page)).concrete).toBe(capMixer * 1.5);

  // Each Rebar / Structure Yard adds two housing once reinforced concrete
  // exists, above the standing shelter capacity.
  const housingBefore = campHousing(await camp(page));
  await build(page, 'Rebar / Structure Yard', 'human.rebar_yard');
  expect(campHousing(await camp(page))).toBe(housingBefore + 2);
  await build(page, 'Rebar / Structure Yard', 'human.rebar_yard');
  expect(campHousing(await camp(page))).toBe(housingBefore + 4);

  // The whole climb survives a reload and an export/import round-trip.
  const final = await camp(page);
  await page.reload();
  expect(await camp(page)).toEqual(final);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human.discoveries['human.portland_cement']).toBe(
    true,
  );
  expect(exported.campaign.human.discoveries['human.reinforced_concrete']).toBe(
    true,
  );
  expect(exported.campaign.human.discoveries['human.prestress_concrete']).toBe(
    true,
  );
  expect(exported.campaign.human.resources.concrete).toBe(
    final.resources.concrete,
  );
  expect(exported.campaign.human.buildings['human.cement_kiln']).toBe(
    final.buildings['human.cement_kiln'],
  );
  expect(exported.campaign.human.buildings['human.rebar_yard']).toBe(
    final.buildings['human.rebar_yard'],
  );
  expect(errors).toEqual([]);
});
