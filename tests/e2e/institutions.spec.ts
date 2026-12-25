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
import { advanceCamp, openOffice } from '../../src/engine/settlement';
for (const width of [320, 1440])
  test(
    'merchant advice, power rollback and labour trial at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 1100 });
      const c = createHumanCamp();
      c.settlementProgress = {
        populationPeak: 10,
        villageEstablished: true,
        revealedDiscoveries: {},
      };
      Object.assign(c.resources, {
        population: 10,
        wood: 70,
        food: 95,
        stone: 52,
        lumber: 24,
        knowledge: 20,
      });
      c.housing = 10;
      c.workers = { ...c.workers, observing: 1, studying: 1, farming: 2 };
      c.buildings = {
        'human.shelter': 2,
        'human.hearth': 1,
        'human.meeting_hall': 1,
        'human.wood_camp': 1,
        'human.trading_post': 1,
        'human.freight_cart': 1,
        'human.farm': 1,
        'human.power_plant': 1,
        'human.laboratory': 1,
        'human.tenement': 1,
        'human.motor_hall': 1,
        'human.cold_store': 1,
      };
      for (const id of [
        'coppicing',
        'steelmaking',
        'pack_trains',
        'electric_drives',
        'power_plant',
        'lab_power',
        'urban_wiring',
        'refrigeration',
      ])
        c.discoveries['human.' + id] = true;
      c.objective = { kind: 'stock', id: 'steel', target: 6 };
      c.grid = {
        version: 1,
        priority: ['motors', 'cooling', 'homes', 'labs'],
        auxiliary: false,
      };
      const observed = advanceCamp(openOffice(c), 180000);
      const human = {
        ...observed,
        resources: { ...c.resources, knowledge: 4 },
      };
      await start(page, human);
      const report = async (name: string) => {
        const panel = page
          .locator('.institution')
          .filter({ hasText: name })
          .first();
        await panel.locator('summary').first().click();
        return panel;
      };
      const capture = async (name: string) => {
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        const panel = page.locator('.institution[open]:visible').first();
        await panel.evaluate((e) => e.scrollIntoView({ block: 'center' }));
        await panel.screenshot({
          path: 'output/institutions/' + name + width + '.png',
        });
      };
      await openView(page, 'Trade');
      const merchant = await report('Merchant Guild');
      await expect(merchant).toContainText('Forge Valley');
      await capture('trade');
      await merchant.getByRole('button', { name: /Inspect/ }).click();
      expect((await camp(page)).caravan).toBeUndefined();
      expect((await camp(page)).resources).toEqual(human.resources);
      await openView(page, 'Industry');
      await industryArea(page, 'Power');
      const grid = await report('Energy Authority');
      await grid.getByText('Compare priorities').click();
      await expect(grid).toContainText('Prioritise');
      await capture('power');
      await grid.getByRole('button', { name: /Prioritise/ }).click();
      expect((await camp(page)).grid?.priority).not.toEqual(c.grid.priority);
      await grid.getByText('Restore previous priority').click();
      expect((await camp(page)).grid).toEqual(c.grid);
      await openView(page, 'Policies');
      const forest = await report('Forestry · competing labour');
      await forest.getByText('Test a worker shortage').click();
      await expect(forest).toContainText('forced');
      await capture('forest');
      expect((await camp(page)).forestry).toEqual(human.forestry);
    },
  );
