import { test, expect, type Page } from '@playwright/test';
import {
  createHumanCamp,
  newCampaign,
  type HumanCamp,
} from '../../src/engine/campaign';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave } from '../../src/engine/save';
const key = 'emergence/economy/v1';
async function snapshot(page: Page) {
  return page.evaluate((key) => {
    dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(key)!);
  }, key);
}
const camp = async (page: Page): Promise<HumanCamp> =>
  (await snapshot(page)).campaign.human;
async function start(page: Page, human: HumanCamp) {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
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
}
for (const width of [320, 1440])
  test(
    'trace Steel shortage to the kiln, restart and reload at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const c = createHumanCamp();
      c.buildings = {
        'human.shelter': 3,
        'human.meeting_hall': 1,
        'human.workshop': 1,
        'human.steelworks': 1,
        'human.char_kiln': 1,
      };
      c.settlementProgress = {
        populationPeak: 8,
        villageEstablished: true,
        revealedDiscoveries: {},
      };
      for (const id of ['production_planning', 'steelmaking', 'charcoal'])
        c.discoveries['human.' + id] = true;
      c.workers.studying = 1;
      c.resources.iron = 8;
      c.resources.wood = 50;
      c.housing = 12;
      c.workshop = {
        version: 1,
        paused: false,
        queue: [],
        rules: [{ product: 'steel', target: 6, reserve: false }],
      };
      c.objective = { kind: 'stock', id: 'steel', target: 6 };
      await start(page, c);
      const panel = page.locator('.economy-memory');
      const summary = panel.locator(':scope > summary');
      await expect(summary).toBeVisible();
      await page.clock.runFor(22000);
      await expect(summary).toContainText('Steel · needs Charcoal');
      await summary.click();
      await panel.getByLabel('History resource').selectOption('steel');
      await expect(panel).toContainText('Goal short 6');
      await expect(panel).toContainText('2/2 samples');
      await panel.getByRole('button', { name: 'Compare from now' }).click();
      await panel.screenshot({
        path: 'output/memory/stalled-' + width + '.png',
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await panel.getByRole('button', { name: /Char Kiln/ }).click();
      await page.clock.runFor(100);
      await expect(page.locator('#job-Charcoal')).toBeFocused();
      await page.getByRole('button', { name: /Prepare 4 Charcoal/ }).click();
      await page.clock.runFor(51000);
      await summary.click();
      await expect(panel).toContainText('Steel +6');
      await page.reload();
      await expect(summary).toBeVisible();
      await summary.click();
      await expect(
        panel.getByRole('button', { name: 'Compare from now' }),
      ).toBeVisible();
      await panel.getByLabel('History resource').selectOption('steel');
      await panel.getByText(/Cleared ·/).click();
      await expect(panel).toContainText('last seen');
      await panel.getByText(/Recent deliveries/).click();
      await expect(panel).toContainText('6 Steel · 18s');
      const done = await camp(page);
      expect(done.resources.steel).toBe(6);
      expect(done.memory?.samples.length).toBeGreaterThanOrEqual(7);
      await panel.screenshot({
        path: 'output/memory/recovered-' + width + '.png',
      });
    },
  );
test('compare an actual staffing change from the food warning', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const c = createHumanCamp();
  c.settlementProgress = {
    populationPeak: 8,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  c.buildings = { 'human.meeting_hall': 1, 'human.shelter': 2 };
  c.workers.foraging = 1;
  await start(page, c);
  const panel = page.locator('.economy-memory');
  const summary = panel.locator(':scope > summary');
  await expect(summary).toContainText('Food deficit');
  await page.clock.runFor(21000);
  await summary.click();
  await panel.getByRole('button', { name: 'Compare from now' }).click();
  await panel.getByRole('button', { name: /Staffing/ }).click();
  await page.getByRole('button', { name: 'Increase Foragers' }).click();
  await page.clock.runFor(10000);
  await summary.click();
  await expect(panel).toContainText('Foragers +1');
  await expect(panel).toContainText('Food balance +0.4/s');
  await expect(summary).not.toContainText('Food deficit');
  await panel.screenshot({ path: 'output/memory/staffing-360.png' });
});
test('a recurring goal gap leads to a player-queued circuit batch', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const c = createHumanCamp();
  c.settlementProgress = {
    populationPeak: 8,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  c.buildings = { 'human.meeting_hall': 1, 'human.electronics_works': 1 };
  Object.assign(c.resources, {
    wood: 50,
    processors: 1,
    relays: 6,
    instruments: 1,
  });
  for (const id of [
    'telemetry',
    'printed_circuits',
    'production_planning',
    'telegraphy',
  ])
    c.discoveries['human.' + id] = true;
  c.objective = { kind: 'build', id: 'human.tracking_array', target: 1 };
  await start(page, c);
  const memory = page.locator('.economy-memory');
  const summary = memory.locator(':scope > summary');
  await expect(summary).toBeVisible();
  await page.clock.runFor(61000);
  await expect(summary).toContainText('Circuits');
  await summary.click();
  await expect(memory).toContainText('Short 2 · Queue a batch for priority');
  await memory.getByLabel('History resource').selectOption('circuits');
  await memory.screenshot({ path: 'output/memory/circuits-360.png' });
  await memory.getByRole('button', { name: /Workshop/ }).click();
  await page.clock.runFor(100);
  expect((await camp(page)).resources.instruments).toBe(1);
  await page
    .getByRole('button', { name: 'Queue 6 Circuits', exact: true })
    .click();
  await page.clock.runFor(19000);
  expect((await camp(page)).resources.circuits).toBe(6);
  await expect(summary).not.toContainText('Circuits');
});
