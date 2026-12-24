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
test('allocate scarce power, recover on pressed fuel and keep priorities through reload', async ({
  page,
}) => {
  const c = createHumanCamp();
  c.resources = {
    food: 90,
    wood: 80,
    stone: 40,
    population: 10,
    knowledge: 30,
    briquettes: 8,
    bearings: 2,
    parts: 2,
    iron: 2,
  };
  c.workers = { ...c.workers, observing: 1, studying: 1, farming: 2 };
  c.housing = 10;
  c.buildings = {
    'human.hearth': 1,
    'human.farm': 1,
    'human.power_plant': 1,
    'human.factory': 1,
    'human.aux_generator': 1,
    'human.cold_store': 1,
    'human.tenement': 1,
    'human.assembly_line': 1,
    'human.motor_hall': 1,
    'human.laboratory': 1,
    'human.meeting_hall': 1,
    'human.rail_station': 1,
    'human.trading_post': 1,
  };
  c.settlementProgress = {
    populationPeak: 10,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  for (const id of [
    'electric_drives',
    'railways',
    'pack_trains',
    'fuel_pressing',
    'power_plant',
    'lab_power',
    'factory_system',
    'mass_production',
    'refrigeration',
    'urban_wiring',
  ])
    c.discoveries['human.' + id] = true;
  await start(page, c);
  await openView(page, 'Industry');
  const grid = page.getByRole('region', { name: 'Grid dispatch' });
  const button = (name: string) =>
    grid.getByRole('button', { name, exact: true });
  for (const name of [
    'Industry',
    'Homes',
    'Motors',
    'Refrigeration',
    'Laboratories',
  ])
    await button(name).click();
  await expect(grid).toContainText('Brownout');
  await button('Prioritise Refrigeration').click();
  await expect(button('1. Refrigeration')).toBeVisible();
  await page
    .getByRole('region', { name: 'Manufacturing' })
    .getByRole('button', { name: 'Motors', exact: true })
    .click();
  await page.getByRole('button', { name: /^Make 3 Motors/ }).click();
  await page.clock.runFor(1000);
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.runFor(50);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await grid.screenshot({
      path: 'output/industry/dispatch-' + width + '.png',
    });
  }
  await openView(page, 'Trade');
  const trade = page.getByRole('region', { name: 'Caravan' });
  await trade.getByLabel('Trading partner').selectOption('forest');
  await trade.getByRole('checkbox', { name: /Express/ }).check();
  await expect(trade).toContainText('6s / trip');
  await trade
    .getByRole('button', { name: /2 Briquettes/ })
    .first()
    .click();
  expect((await camp(page)).resources.briquettes).toBe(6);
  await openView(page, 'Industry');
  await button('Backup off').click();
  await expect(grid).toContainText('Stable');
  await page.clock.runFor(13000);
  const after = await camp(page);
  expect(after.resources.motors).toBe(3);
  expect(after.resources.briquettes).toBeLessThan(6);
  expect(after.resources.charcoal).toBe(4);
  await page.reload();
  await openView(page, 'Industry');
  await expect(button('1. Refrigeration')).toBeVisible();
  await expect(button('Backup on')).toBeVisible();
});
