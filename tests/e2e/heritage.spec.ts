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
import { advanceCamp, sendCaravan } from '../../src/engine/settlement';
for (const width of [320, 1440])
  test(
    'River League earns and spends one lesson ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      let c = createHumanCamp();
      c.buildings = {
        'human.trading_post': 2,
        'human.market': 1,
        'human.river_dock': 1,
        'human.freight_cart': 1,
        'human.steelworks': 1,
        'human.meeting_hall': 1,
        'human.hearth': 1,
      };
      c.settlementProgress = {
        populationPeak: 6,
        villageEstablished: true,
        revealedDiscoveries: {},
      };
      for (const id of [
        'pack_trains',
        'market_days',
        'river_navigation',
        'steelmaking',
        'shared_measures',
        'oral_tradition',
        'apprenticeship',
        'written_records',
      ])
        c.discoveries['human.' + id] = true;
      c.produced.parts = 8;
      for (const partner of ['ridge', 'forest', 'forge'] as const) {
        Object.assign(c.resources, { food: 120, lumber: 30, stone: 60 });
        c = sendCaravan(c, 2, partner, 'barge');
        expect(c.barge).toBeDefined();
        c = advanceCamp(
          c,
          c.barge!.remainingMs - (partner === 'forge' ? 1000 : 0),
        );
      }
      await start(page, c);
      const summary = page.locator('.chronicle > summary');
      await expect(summary).toContainText('River League');
      await summary.click();
      const panel = page.locator('.heritage');
      await panel.locator(':scope > summary').click();
      await expect(panel).toContainText('1/12');
      await page.clock.runFor(2000);
      await expect(panel).toContainText('2/12');
      await panel.getByRole('button', { name: /Follow Foundry/ }).click();
      await expect(summary).toContainText('human crews');
      await panel.screenshot({ path: 'output/heritage/' + width + '.png' });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      const t = page.getByRole('region', { name: 'Settlement traditions' });
      await t.getByRole('button', { name: /Teaching circles/ }).click();
      await t.getByRole('checkbox').check();
      const before = await camp(page);
      await t.getByRole('button', { name: /Closed furnaces/ }).click();
      expect((await camp(page)).resources.knowledge).toBe(
        before.resources.knowledge,
      );
      await page.reload();
      await expect(summary).toContainText('Closed furnaces');
      expect((await camp(page)).heritage).toMatchObject({
        spent: 1,
        pinned: 'industrial',
      });
    },
  );
for (const width of [320, 1440])
  test(
    'apply experience and remember the shared wait ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      let c = createHumanCamp();
      c.settlementProgress = {
        populationPeak: 6,
        villageEstablished: true,
        revealedDiscoveries: {},
      };
      c.buildings = {
        'human.trading_post': 2,
        'human.market': 1,
        'human.river_dock': 1,
        'human.meeting_hall': 1,
      };
      for (const id of [
        'pack_trains',
        'market_days',
        'river_navigation',
        'written_records',
      ])
        c.discoveries['human.' + id] = true;
      Object.assign(c.resources, { food: 120, stone: 100 });
      c = advanceCamp(sendCaravan(c, 2, 'forest', 'barge'), 36000);
      c.resources.stone = 100;
      await start(page, sendCaravan(c, 2, 'forest', 'barge'));
      const summary = page.locator('.chronicle > summary');
      await expect(summary).toContainText('Council ready');
      await summary.click();
      const panel = page.getByRole('region', { name: 'Council decisions' });
      await panel.screenshot({ path: 'output/counsel/' + width + '.png' });
      if (width === 320) {
        await panel.getByRole('button', { name: /Use & repeat/ }).click();
        await expect(
          panel.getByRole('button', { name: 'Stop repeating' }),
        ).toBeVisible();
        await expect(summary).toContainText('×1');
      } else await panel.getByRole('button', { name: /River pilots/ }).click();
      await expect(panel).toContainText('Next decision');
      const saved = await camp(page);
      expect(saved.barge?.remainingMs).toBe(20000);
      expect(saved.heritage?.decision?.gain).toBe(16);
      await page.reload();
      await expect(summary).toContainText('Council 90s');
      await page.clock.runFor(2000);
      await expect(summary).toContainText('Council 88s');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    },
  );
