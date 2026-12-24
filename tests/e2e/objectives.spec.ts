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
  test('recover a stalled Tracking Array at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const c = createHumanCamp();
    Object.assign(c.resources, {
      wood: 50,
      processors: 1,
      relays: 6,
      instruments: 1,
    });
    c.buildings = { 'human.meeting_hall': 1, 'human.electronics_works': 1 };
    c.settlementProgress = {
      populationPeak: 10,
      villageEstablished: true,
      revealedDiscoveries: {},
    };
    for (const id of [
      'telemetry',
      'printed_circuits',
      'production_planning',
      'telegraphy',
    ])
      c.discoveries['human.' + id] = true;
    await start(page, c);
    const panel = page.getByRole('region', { name: 'Objective', exact: true });
    await panel.getByText('Choose goal').click();
    await panel
      .getByLabel('Settlement goal')
      .selectOption({ label: 'Tracking Array' });
    await panel.getByText('Track goal').click();
    await expect(panel).toContainText('Short 2 Circuits · Auto off');
    await panel.locator('summary').click();
    await expect(panel).toContainText('Relays · 6/6');
    await panel.screenshot({
      path: 'output/objectives/tracking-' + width + '.png',
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await panel.getByText(/Short 2 Circuits/).click();
    const shop = page.locator('.manufacturing');
    await expect(
      shop.getByRole('button', { name: 'Circuits', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect((await camp(page)).resources.instruments).toBe(1);
    await shop.getByRole('button', { name: /Make 6 Circuits/ }).click();
    await expect(panel).toContainText('awaiting output');
    await page.reload();
    await page.clock.runFor(20000);
    await panel.getByText('Ready · View').click();
    await page.clock.runFor(50);
    await expect(
      page.locator('[data-structure-id="human.tracking_array"]'),
    ).toBeFocused();
    expect((await camp(page)).resources.circuits).toBe(6);
    await page.locator('[data-structure-id="human.tracking_array"]').click();
    await expect(panel).toContainText('Complete');
    await panel.getByText('Change goal').click();
    await panel.getByLabel('Settlement goal').selectOption('stock-circuits');
    await panel.getByLabel('Hold').fill('9');
    await panel.getByText('Track goal').click();
    await expect(panel).toContainText('Short 5 Circuits');
    await panel.getByText('Clear goal').click();
    expect((await camp(page)).objective).toBeUndefined();
    await openView(page, 'People');
  });
test('set research from inspection and follow a paid mission without spending twice', async ({
  page,
}) => {
  const c = createHumanCamp();
  Object.assign(c.resources, {
    knowledge: 10,
    boosters: 2,
    payloads: 2,
    electricalPower: 40,
  });
  c.buildings = { 'human.meeting_hall': 1, 'human.launch_pad': 1 };
  c.settlementProgress = {
    populationPeak: 10,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  for (const id of [
    'cultivation',
    'rocketry',
    'avionics',
    'orbital_flight',
    'docking',
    'deep_space',
  ])
    c.discoveries['human.' + id] = true;
  c.orbit = {
    version: 1,
    service: 'science',
    satellite: 1,
    labs: 1,
    moon: 1,
    mars: 0,
  };
  await start(page, c);
  await openView(page, 'Research');
  await page.getByRole('button', { name: 'Inspect Food Storage' }).click();
  await page.getByRole('button', { name: 'Set as goal' }).click();
  const panel = page.locator('#objective-panel');
  await expect(panel).toContainText('Food Storage');
  expect((await camp(page)).resources.knowledge).toBe(10);
  await panel.getByText('Change goal').click();
  await panel.getByLabel('Settlement goal').selectOption('launch-mars');
  await panel.getByText('Track goal').click();
  await panel.getByText('Ready · View').click();
  await page.clock.runFor(50);
  await expect(page.locator('#job-Flight')).toBeFocused();
  await page.getByRole('button', { name: /Mars orbiter ·/ }).click();
  await expect(panel).toContainText('In flight');
  await page.reload();
  await page.clock.runFor(90500);
  await expect(panel).toContainText('Complete');
  expect((await camp(page)).resources.boosters).toBe(0);
});
