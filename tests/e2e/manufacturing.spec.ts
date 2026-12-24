import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import {
  createHumanCamp,
  newCampaign,
  type HumanCamp,
} from '../../src/engine/campaign';
import { discoveries } from '../../src/content/settlement';
import { createCampaignSave } from '../../src/engine/save';
import { initialEconomyState } from '../../src/engine/economy';
import { industryArea, openView } from './settlementTabs';
const key = 'emergence/economy/v1';
test('manufacture from raw stocks, resume a paid order, learn from parts and choose tools', async ({
  page,
}) => {
  const human = createHumanCamp();
  human.resources = {
    ...human.resources,
    population: 10,
    food: 100,
    wood: 300,
    stone: 300,
    knowledge: 300,
  };
  human.buildings = {
    'human.shelter': 3,
    'human.meeting_hall': 1,
    'human.hearth': 2,
    'human.stone_camp': 1,
    'human.workshop': 1,
    'human.farm': 1,
    'human.steam_engine': 1,
  };
  human.workers = {
    foraging: 2,
    farming: 2,
    woodcutting: 1,
    stoneworking: 1,
    studying: 1,
    observing: 1,
  };
  human.housing = 18;
  human.settlementProgress = {
    populationPeak: 10,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  human.discoveries = Object.fromEntries(
    discoveries
      .filter(
        (d) =>
          d.branch !== 'Manufacturing' &&
          d.branch !== 'Trade' &&
          d.branch !== 'Education',
      )
      .map((d) => [d.id, true]),
  );
  const save = createCampaignSave(initialEconomyState, {
    ...newCampaign(),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.addInitScript(
    ({ key, save }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(save));
    },
    { key, save },
  );
  await page.goto('/');
  const camp = async (): Promise<HumanCamp> =>
    page.evaluate((k) => {
      dispatchEvent(new Event('pagehide'));
      return JSON.parse(localStorage.getItem(k)!).campaign.human;
    }, key);
  const click = async (name: string | RegExp) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 3500 });
  const learn = async (name: string) => {
    await openView(page, 'Research');
    await click('Discover ' + name);
  };
  const build = async (name: string) => {
    await openView(page, 'City');
    await click('Build ' + name);
  };
  await learn('Ore Dressing');
  await build('Metal Works');
  await build('Char Kiln');
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await click('Prepare 4 Charcoal');
  await page.clock.runFor(31000);
  await industryArea(page, 'Workshop');
  const panel = page.getByRole('region', { name: 'Manufacturing' });
  await expect(panel).toContainText('10 Stone');
  await click(/^Make 8 Iron/);
  await page.clock.runFor(3000);
  const paid = await camp();
  expect(paid.resources.charcoal).toBe(3);
  expect(paid.manufacturing?.workLeft).toBe(9);
  const download = page.waitForEvent('download');
  await click('Export save');
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human).toEqual(paid);
  await page.reload();
  expect(await camp()).toEqual(paid);
  await openView(page, 'Industry');
  await expect(panel).toContainText('Paid 10 Stone');
  await page.clock.runFor(9000);
  expect((await camp()).resources.iron).toBe(8);
  await click(/^Make 8 Iron/);
  await learn('Frame Saws');
  await learn('Steel Refining');
  await build('Sawmill');
  await build('Steelworks');
  await page.clock.runFor(12000);
  await openView(page, 'Industry');
  await click('Steel');
  await click(/^Make 6 Steel/);
  await page.clock.runFor(18000);
  await click('Lumber');
  await click(/^Use 4 Mechanical Power/);
  await page.clock.runFor(4000);
  await learn('Machine Tools');
  await expect(
    page.getByRole('button', { name: /^Discover Precision Gauges/ }),
  ).toHaveCount(0);
  await build('Machine Shop');
  await openView(page, 'Industry');
  await click('Machine Parts');
  mkdirSync('output/r3', { recursive: true });
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await panel.screenshot({ path: 'output/r3/shop-' + width + '.png' });
  }
  await click(/^Use 8 Mechanical Power/);
  await page.clock.runFor(8000);
  expect((await camp()).produced.parts).toBe(4);
  await click(/^Research Precision Gauges/);
  await page.clock.runFor(50);
  await expect(
    page.getByRole('button', {
      name: 'Discover Precision Gauges',
      exact: true,
    }),
  ).toBeFocused();
  await click('Discover Precision Gauges');
  await openView(page, 'Industry');
  await click('Lumber');
  await click(/^Make 8 Lumber/);
  await page.clock.runFor(12000);
  await click(/^Find Tool Factory/);
  await page.clock.runFor(50);
  await expect(
    page.getByRole('button', { name: 'Build Tool Factory', exact: true }),
  ).toBeFocused();
  await click('Build Tool Factory');
  expect((await camp()).resources.parts).toBe(0);
  expect((await camp()).buildings['human.tool_factory']).toBe(1);
  await page.reload();
  expect((await camp()).produced.parts).toBe(4);

  await learn('Pack Trains');
  await openView(page, 'Industry');
  await click('Lumber');
  await click(/^Make 8 Lumber/);
  await page.clock.runFor(13000);
  await openView(page, 'Trade');
  await click(/^Find Trading Post/);
  await page.clock.runFor(50);
  await click('Build Trading Post');
  await openView(page, 'Trade');
  const route = page.getByRole('region', { name: 'Caravan' });
  await expect(route).toContainText('30s upkeep');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const before = (await camp()).resources;
  await click(/^40 Food → 4 Iron/);
  await page.reload();
  expect((await camp()).resources.food).toBeCloseTo(before.food - 40);
  await click(/^Caravan ·/);
  await page.clock.runFor(31000);
  expect((await camp()).resources.iron).toBe((before.iron ?? 0) + 4);

  const partner = page.getByLabel('Trading partner');
  await partner.selectOption('forge');
  await expect(route).toContainText('Build a Freight Cart');
  await partner.selectOption('forest');
  await click(/^24 Stone → 4 Charcoal/);
  await learn('Cartwrights');
  await learn('Road Building');
  await build('Freight Cart');
  await build('Stone Road');
  await openView(page, 'Trade');
  await expect(route).toContainText('Kiln Woods');
  await page.clock.runFor(25000);
  await partner.selectOption('forge');
  await expect(route).toContainText('39s / trip · 3 loads');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);

  await learn('Market Days');
  await build('Market');
  await learn('River Navigation');
  await openView(page, 'Industry');
  await click('Lumber');
  await click(/^Make 8 Lumber/);
  await page.clock.runFor(13000);
  await build('River Dock');
  await openView(page, 'Trade');
  const boat = page.getByRole('region', { name: 'Barge' });
  await boat.getByRole('button', { name: /^48 Stone → 8 Charcoal/ }).click();
  await partner.selectOption('forest');
  await expect(route).toContainText('Partner busy');
  await partner.selectOption('ridge');
  await route.getByRole('button', { name: /^40 Food → 4 Iron/ }).click();
  await page.reload();
  await click(/^Barge ·/);
  await page.clock.runFor(37000);
  expect((await camp()).deliveries).toMatchObject({ ridge: 2, forest: 3 });
  await expect(boat).toContainText('Trusted');
  await expect(boat).toContainText('44 Stone');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);

  mkdirSync('output/trade', { recursive: true });
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await boat.evaluate((el) =>
      el.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    await boat.screenshot({ path: 'output/trade/boat-' + width + '.png' });
  }
  await boat
    .getByRole('button', { name: /Prepay 3 trips/ })
    .click({ timeout: 3000 });
  await expect(boat).toContainText('Trip 1 of 3');
  await page.clock.runFor(37000);
  await page.reload();
  await click(/^Barge ·/);
  await expect(boat).toContainText('Trip 2 of 3');
  await page.clock.runFor(72000);
  await expect(boat).toContainText('Preferred');

  await learn('Production Planning');
  await openView(page, 'Industry');
  await click('Lumber');
  await click(/^Make 8 Lumber/);
  await click('Queue 8 Lumber');
  await click('Steel');
  await click('Queue 6 Steel');
  await click('Move order 2 to front');
  await click('Remove order 1');
  await click('Pause starts');
  await page.clock.runFor(13000);
  expect((await camp()).workshop?.queue).toHaveLength(1);
  await click('Resume starts');
  await click('Lumber');
  await panel.getByText('Auto · Lumber', { exact: true }).click();
  await panel.getByRole('spinbutton').fill('32');
  await click('Enable auto');
  mkdirSync('output/workshop', { recursive: true });
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await panel.evaluate((el) =>
      el.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    await panel.screenshot({
      path: 'output/workshop/orders-' + width + '.png',
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.reload();
  await openView(page, 'Industry');
  await page.clock.runFor(65000);
  expect((await camp()).resources.lumber).toBeGreaterThanOrEqual(32);
  await click('Stop automatic Lumber');
  expect((await camp()).workshop?.rules).toEqual([]);
});
