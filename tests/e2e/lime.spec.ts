import { industryArea, openView } from './settlementTabs';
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
  await page
    .locator('.camp-discoveries')
    .getByRole('button', { name: `Discover ${name}`, exact: true })
    .click();
}
async function build(page: Page, name: string, id: string) {
  const before = await camp(page);
  await openView(page, 'City');
  await page
    .getByRole('button', { name: `Build ${name}`, exact: true })
    .click();
  const after = await camp(page);
  expect(after.buildings[id]).toBe((before.buildings[id] ?? 0) + 1);
  return before;
}
async function until(page: Page, predicate: (c: HumanCamp) => boolean) {
  for (let i = 0; i < 240; i++) {
    if (predicate(await camp(page))) return;
    await page.clock.runFor(1000);
  }
  throw new Error(`stalled ${JSON.stringify(await camp(page))}`);
}
test('the lime and plaster ladder — a lime kiln burns stone, plaster boosts storage, limecrete strengthens brick', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  const human = createHumanCamp();
  human.housing = 18;
  human.resources = {
    food: 400,
    wood: 400,
    stone: 200,
    knowledge: 300,
    population: 10,
    bricks: 50,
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
    woodcutting: 0,
    stoneworking: 2,
    farming: 1,
    observing: 1,
    studying: 3,
  };
  // Everything but the three lime-under-ladder discoveries (and bonded brickwork,
  // so a Brick House starts at its base 6 housing), so Masonry — the prerequisite
  // for the Lime Kiln, Granary, Archive and Brick House — already exists. The
  // architecture spine is held off too so the Brick House probe stays at base six.
  human.discoveries = Object.fromEntries(
    discoveries
      .filter(
        (d) =>
          d.id !== 'human.lime_burning' &&
          d.id !== 'human.plasterwork' &&
          d.id !== 'human.limecrete' &&
          d.id !== 'human.bonded_brickwork' &&
          d.id !== 'human.timber_trusses' &&
          d.id !== 'human.vault' &&
          d.id !== 'human.dome' &&
          d.id !== 'human.flying_buttress' &&
          d.id !== 'human.ribbed_vault',
      )
      .map((d) => [d.id, true]),
  );
  human.settlementProgress = {
    revealedDiscoveries: {},
    villageEstablished: true,
    populationPeak: 10,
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
  expect(await camp(page)).toEqual(human);
  // Discover Lime Burning → the Lime burning section and its Kiln appear.
  await discover(page, 'Lime Burning');
  const burning = await camp(page);
  expect(burning.discoveries['human.lime_burning']).toBe(true);
  expect(burning.resources.knowledge).toBe(300 - 14);
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await expect(
    page.getByRole('region', { name: 'Lime burning' }),
  ).toBeVisible();
  // Build a Lime Kiln from local stone and wood.
  await build(page, 'Lime Kiln', 'human.lime_kiln');
  // Start a batch of 20 Lime; the Kiln charges the Stone and the crew begins.
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await page.getByLabel('Lime batch', { exact: true }).selectOption('5');
  const before = await camp(page);
  await page
    .getByRole('button', { name: 'Prepare 20 Lime', exact: true })
    .click();
  const started = await camp(page);
  expect(started.resources.stone).toBe(before.resources.stone - 30);
  expect(started.lime?.output).toBe(20);
  expect(started.lime?.workLeft).toBe(150);
  await expect(
    page.getByRole('region', { name: 'Lime burning' }),
  ).toContainText('Study tending');
  // The running batch survives a reload, then advances to a banked batch.
  await page.reload();
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await expect(
    page.getByRole('region', { name: 'Lime burning' }),
  ).toContainText('Study tending');
  await until(page, (c) => !c.lime && (c.resources.lime ?? 0) >= 20);
  expect((await camp(page)).resources.lime).toBe(20);
  await expect(
    page.getByRole('region', { name: 'Lime burning' }),
  ).not.toContainText('Study tending');
  await expect(
    page.getByRole('region', { name: 'Lime burning' }),
  ).toContainText('Prepare 4 Lime');
  // Build storage before the plaster upgrade so its bonus is measurable.
  await build(page, 'Granary', 'human.granary');
  await build(page, 'Archive', 'human.archive');
  const capBefore = campCapacity(await camp(page));
  // Plasterwork makes lime-washed Granaries hold +180 Food and Archives +100 Knowledge.
  await discover(page, 'Plasterwork');
  expect((await camp(page)).discoveries['human.plasterwork']).toBe(true);
  const capAfter = campCapacity(await camp(page));
  expect(capAfter.food).toBe(capBefore.food + 180);
  expect(capAfter.knowledge).toBe(capBefore.knowledge + 100);
  // A Brick House starts at +6; discovering Limecrete strengthens the standing
  // house before the second one is raised.
  const housingBefore = campHousing(await camp(page));
  await build(page, 'Brick House', 'human.brick_house');
  expect(campHousing(await camp(page))).toBe(housingBefore + 6);
  await discover(page, 'Limecrete');
  expect((await camp(page)).discoveries['human.limecrete']).toBe(true);
  expect(campHousing(await camp(page))).toBe(housingBefore + 6 + 2);
  // A second house added after Limecrete gains the full +8 (+6 base, +2 limecrete).
  await build(page, 'Brick House', 'human.brick_house');
  expect(campHousing(await camp(page))).toBe(housingBefore + 6 + 2 + 8);
  // The lime batch, plastered storage and limecrete house survive reload + export.
  const final = await camp(page);
  await page.reload();
  expect(await camp(page)).toEqual(final);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human.resources.lime).toBe(20);
  expect(exported.campaign.human.buildings['human.lime_kiln']).toBe(1);
  expect(exported.campaign.human.discoveries['human.lime_burning']).toBe(true);
  expect(exported.campaign.human.discoveries['human.limecrete']).toBe(true);
  expect(errors).toEqual([]);
});
