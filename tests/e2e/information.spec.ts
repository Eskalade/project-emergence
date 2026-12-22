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
for (const width of [320, 1440])
  test(
    'protect battery and resume robotic production at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const c = createHumanCamp();
      Object.assign(c.resources, {
        food: 70,
        population: 4,
        iron: 6,
        parts: 4,
        designs: 4,
        electricalPower: 12,
      });
      c.housing = 4;
      c.buildings = {
        'human.instrument_works': 1,
        'human.control_room': 1,
        'human.meeting_hall': 1,
      };
      c.settlementProgress = {
        populationPeak: 10,
        villageEstablished: true,
        revealedDiscoveries: {},
      };
      for (const id of [
        'production_planning',
        'relay_logic',
        'telegraphy',
        'programmable_control',
        'precision_gauges',
        'printed_circuits',
        'microprocessors',
        'computer_aided_design',
      ])
        c.discoveries['human.' + id] = true;
      await start(page, c);
      await openView(page, 'Industry');
      const panel = page.locator('.manufacturing');
      await panel.getByRole('button', { name: 'Relays', exact: true }).click();
      await panel.getByText('Auto · Relays').click();
      await panel.getByLabel('Protected stock').selectOption('electricalPower');
      await panel.getByLabel('Keep at least').fill('10');
      await panel.getByLabel('Robotic').check();
      await panel.getByText('Enable auto').click();
      await expect(
        panel.getByText('Keep 10 Electrical Power', { exact: true }),
      ).toBeVisible();
      await panel.screenshot({
        path: 'output/information/controls-' + width + '.png',
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await panel.getByLabel('Keep at least').fill('8');
      await panel.getByText('Update target').click();
      await page.clock.runFor(750);
      expect((await camp(page)).manufacturing?.robotic).toBe(true);
      await page.reload();
      await page.clock.runFor(14000);
      expect((await camp(page)).resources).toMatchObject({
        relays: 6,
        designs: 3,
        electricalPower: 8,
      });
    },
  );
