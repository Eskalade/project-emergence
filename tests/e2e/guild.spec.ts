import { openView, industryArea } from './settlementTabs';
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
    'Guild rehearses bearings without spending ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 1250 });
      const c = createHumanCamp();
      c.settlementProgress = {
        populationPeak: 8,
        villageEstablished: true,
        revealedDiscoveries: {},
      };
      for (const id of [
        'production_planning',
        'ore_dressing',
        'steelmaking',
        'sawmilling',
        'machine_tools',
        'precision_turning',
        'rail_rolling',
        'papermaking',
        'printing',
      ])
        c.discoveries['human.' + id] = true;
      c.buildings = {
        'human.meeting_hall': 1,
        'human.machine_shop': 1,
        'human.steelworks': 1,
        'human.metal_works': 1,
        'human.sawmill': 1,
        'human.factory': 3,
        'human.paper_mill': 1,
        'human.printing_press': 1,
        'human.rolling_mill': 1,
      };
      Object.assign(c.resources, {
        wood: 80,
        stone: 70,
        iron: 16,
        charcoal: 30,
        steel: 3,
        lumber: 2,
        parts: 5,
        mechanicalPower: 20,
      });
      c.objective = { kind: 'stock', id: 'bearings', target: 24 };
      await start(page, c);
      await openView(page, 'Industry');
      await industryArea(page, 'Workshop');
      const panel = page.locator('.guild');
      await panel.locator('summary').first().click();
      await panel.getByText('Train Guild').click();
      await expect(panel).toContainText('Guild leads');
      await panel.getByText('Compare 24 trials', { exact: false }).click();
      await expect(panel).toContainText('Setup aware');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await panel
        .locator('summary')
        .filter({ hasText: 'Guild ·' })
        .last()
        .click();
      await expect(panel).toContainText('extra batches');
      await panel.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await panel.screenshot({ path: 'output/guild/' + width + '.png' });
      await panel.getByText(/Inspect Lumber/).click();
      await expect(
        page
          .locator('.manufacturing')
          .getByRole('button', { name: 'Lumber', exact: true }),
      ).toHaveAttribute('aria-pressed', 'true');
      expect((await camp(page)).resources).toEqual(c.resources);
      await page
        .locator('.manufacturing')
        .getByRole('button', { name: /Make 8 Lumber/ })
        .click();
      expect((await camp(page)).manufacturing?.product).toBe('lumber');
    },
  );
