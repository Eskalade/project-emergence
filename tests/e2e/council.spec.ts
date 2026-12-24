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
  test('Preview food rescue and staff manually ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const c = createHumanCamp();
    c.buildings = { 'human.shelter': 3, 'human.meeting_hall': 1 };
    c.housing = 12;
    c.settlementProgress = {
      populationPeak: 8,
      villageEstablished: true,
      revealedDiscoveries: {},
    };
    c.resources.food = 5;
    c.workers.foraging = 1;
    c.simulationSeconds = 59;
    await start(page, c);
    const panel = page.locator('.elders');
    await expect(panel).toBeVisible();
    await page.clock.runFor(2000);
    await panel.locator('summary').click();
    await expect(panel).toContainText('Hungry in');
    await expect(panel).toContainText('Ends at 0.2 food/s');
    await panel.locator('select').selectOption('farming');
    await expect(panel).toContainText('No available');
    await panel.locator('select').selectOption('foraging');
    expect((await camp(page)).workers.foraging).toBe(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await panel.screenshot({ path: 'output/council/' + width + '.png' });
    await panel.getByText('Review workers').click();
    await page.getByRole('button', { name: /Increase Foragers/i }).click();
    expect((await camp(page)).workers.foraging).toBe(2);
    await page.reload();
    await expect(panel).toBeVisible();
    await page.clock.runFor(60000);
    await panel.locator('summary').click();
    await expect(panel).toContainText('Last call → actual');
    await panel.locator('select').selectOption('release-foraging');
    await expect(panel).toContainText('Ends at -0.2 food/s');
    expect((await camp(page)).council?.history[0]?.actualFood).toBeCloseTo(
      16.6,
      0,
    );
  });
