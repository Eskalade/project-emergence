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
  test('launch, resume and redirect at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const c = createHumanCamp();
    Object.assign(c.resources, {
      boosters: 4,
      payloads: 4,
      electricalPower: 60,
    });
    c.buildings = { 'human.meeting_hall': 1, 'human.launch_pad': 1 };
    c.settlementProgress = {
      populationPeak: 10,
      villageEstablished: true,
      revealedDiscoveries: {},
    };
    for (const id of [
      'rocketry',
      'avionics',
      'orbital_flight',
      'telemetry',
      'docking',
      'deep_space',
    ])
      c.discoveries['human.' + id] = true;
    await start(page, c);
    await openView(page, 'Industry');
    const panel = page.locator('.flight-control');
    await panel.getByRole('button', { name: /Satellite ·/ }).click();
    await page.clock.runFor(5000);
    expect((await camp(page)).resources.boosters).toBe(3);
    await page.reload();
    await page.clock.runFor(26000);
    await openView(page, 'Industry');
    await panel.getByRole('button', { name: 'Farming' }).click();
    await panel.getByRole('button', { name: /Orbital Lab ·/ }).click();
    await expect(panel.getByRole('status')).toContainText(
      'Orbital Lab in flight',
    );
    await panel.screenshot({ path: 'output/orbit/control-' + width + '.png' });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.clock.runFor(46000);
    const end = await camp(page);
    expect(end.orbit).toMatchObject({
      service: 'crops',
      satellite: 1,
      labs: 1,
    });
    expect(end.resources.boosters).toBe(1);
  });
