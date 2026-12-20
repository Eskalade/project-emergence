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
const key = 'emergence/economy/v1';
async function start(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  const human = createHumanCamp();
  human.housing = 18;
  human.resources = {
    food: 200,
    wood: 400,
    stone: 400,
    bricks: 50,
    knowledge: 200,
    population: 10,
  };
  human.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 2,
    'human.stone_camp': 1,
  };
  human.workers = {
    foraging: 2,
    woodcutting: 0,
    stoneworking: 0,
    farming: 0,
    observing: 1,
    studying: 0,
  };
  // Everything but the two ladder discoveries under test, so Masonry and
  // shared measures are known (Mortar's prerequisites) and Arches needs only
  // Mortar — no need to run the whole brick-firing chain through the UI.
  human.discoveries = Object.fromEntries(
    discoveries
      .filter((d) => d.id !== 'human.mortar' && d.id !== 'human.arches')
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
}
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
async function build(page: Page, name: string) {
  const before = await camp(page);
  await openView(page, 'City');
  await page
    .getByRole('button', { name: `Build ${name}`, exact: true })
    .click();
  const after = await camp(page);
  const id =
    name === 'Stone Stores' ? 'human.stone_store' : 'human.rubble_house';
  expect(after.buildings[id]).toBe((before.buildings[id] ?? 0) + 1);
  return before;
}
test('the construction ladder — mortar builds stone houses and arches upgrade them', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page);

  await discover(page, 'Mortar');
  let h = await camp(page);
  expect(h.discoveries['human.mortar']).toBe(true);
  expect(h.resources.knowledge).toBe(200 - 34);

  // Stone Stores trade local Stone and Wood for Bricks; the 50 Bricks stay put.
  const bricksBefore = h.resources.bricks ?? 0;
  const beforeStore = await build(page, 'Stone Stores');
  h = await camp(page);
  expect(h.resources.bricks ?? 0).toBe(bricksBefore);
  expect(h.resources.wood).toBeLessThan(beforeStore.resources.wood);
  expect(h.resources.stone).toBeLessThan(beforeStore.resources.stone);

  // Rubble Houses add housing from local stone and wood, before Arches exist.
  const housingBefore = h.housing;
  await build(page, 'Rubble House');
  expect((await camp(page)).housing).toBe(housingBefore + 4);

  // Discover the arches upgrade, then a second house houses more.
  await discover(page, 'Structural Arches');
  expect((await camp(page)).discoveries['human.arches']).toBe(true);
  const beforeSecond = (await camp(page)).housing;
  await build(page, 'Rubble House');
  expect((await camp(page)).housing).toBe(beforeSecond + 6);

  // The stone buildings and their upgrades survive a full reload and export.
  const rebuilt = await camp(page);
  await page.reload();
  expect(await camp(page)).toEqual(rebuilt);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human.buildings['human.stone_store']).toBe(1);
  expect(exported.campaign.human.buildings['human.rubble_house']).toBe(2);
  expect(errors).toEqual([]);
});
