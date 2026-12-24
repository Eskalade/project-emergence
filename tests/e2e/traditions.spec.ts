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
    'earn, switch and answer a fuel shortage at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const c = createHumanCamp();
      c.buildings = {
        'human.meeting_hall': 1,
        'human.hearth': 1,
        'human.steelworks': 1,
        'human.char_kiln': 1,
      };
      c.settlementProgress = {
        populationPeak: 6,
        villageEstablished: true,
        revealedDiscoveries: {},
      };
      for (const id of [
        'shared_measures',
        'steelmaking',
        'apprenticeship',
        'oral_tradition',
        'pottery',
        'written_records',
      ])
        c.discoveries['human.' + id] = true;
      c.resources.knowledge = 20;
      c.resources.lumber = 4;
      c.produced.parts = 8;
      c.worldEvents = {
        version: 1,
        sequence: 0,
        untilMs: 250,
        rng: 42,
        last: null,
        resolved: {},
        pending: null,
      };
      await start(page, c);

      const summary = page.locator('.chronicle > summary');
      await expect(summary).toContainText('Choose tradition');
      await page.clock.runFor(2000);
      await expect(
        page.getByRole('region', { name: 'Settlement opportunity' }),
      ).toContainText('Cold furnaces');
      await summary.click();
      const panel = page.getByRole('region', { name: 'Settlement traditions' });
      await panel.getByRole('button', { name: /Teaching circles/ }).click();
      await panel.getByRole('button', { name: /Closed furnaces/ }).click();
      await expect(
        panel.getByRole('button', { name: /Closed furnaces/ }),
      ).toHaveAttribute('aria-pressed', 'true');
      await panel.screenshot({
        path: 'output/traditions/choices-' + width + '.png',
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.reload();
      const saved = await camp(page);
      expect(saved.tradition).toBe('foundry');
      expect(saved.resources.knowledge).toBe(8);
      const event = page.getByRole('region', {
        name: 'Settlement opportunity',
      });
      await expect(event).toContainText('Cold furnaces');
      await event.getByRole('button', { name: 'Burn offcuts' }).click();
      await expect(event).toHaveCount(0);
      const done = await camp(page);
      expect(done.resources.lumber).toBe(2);
      expect(done.resources.charcoal).toBe(4);
    },
  );
