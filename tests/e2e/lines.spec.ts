import { openView } from './settlementTabs';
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
import { industryArea } from './settlementTabs';
for (const width of [320, 1440])
  test(
    'split the workshop and resume both orders at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const c = createHumanCamp();
      Object.assign(c.resources, {
        population: 10,
        food: 100,
        wood: 150,
        stone: 120,
        charcoal: 4,
        lumber: 4,
        parts: 2,
      });
      c.housing = 18;
      c.buildings = {
        'human.shelter': 3,
        'human.meeting_hall': 1,
        'human.sawmill': 1,
        'human.metal_works': 1,
      };
      c.settlementProgress = {
        populationPeak: 10,
        villageEstablished: true,
        revealedDiscoveries: {},
      };
      for (const id of [
        'copper_smelting',
        'ore_dressing',
        'sawmilling',
        'production_planning',
      ])
        c.discoveries['human.' + id] = true;
      await start(page, c);
      const workshop = async () => {
        await openView(page, 'Industry');
        await industryArea(page, 'Workshop');
      };
      await workshop();
      const panel = page.locator('.manufacturing');
      await panel.getByRole('button', { name: /^Make 8 Iron/ }).click();
      await panel.getByRole('button', { name: 'Lumber', exact: true }).click();
      await panel.getByText('Find Timber Line →').click();
      await page
        .getByRole('button', { name: /^Build Timber Line/ })
        .first()
        .click();
      await workshop();
      await panel.getByRole('button', { name: /^Make 8 Lumber/ }).click();
      await page.clock.runFor(2000);
      const paid = await camp(page);
      expect(paid.parallel?.timber?.workLeft).toBeLessThan(
        paid.manufacturing!.workLeft,
      );
      await page.reload();
      await workshop();
      await expect(
        panel.getByLabel('Running lines').getByRole('button'),
      ).toHaveCount(2);
      await panel.screenshot({
        path: 'output/lines/workshop-' + width + '.png',
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.clock.runFor(12000);
      const done = await camp(page);
      expect(done.resources.iron).toBe(8);
      expect(done.resources.lumber).toBe(8);
    },
  );
