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
  test('build, relay and survey at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const c = createHumanCamp();
    Object.assign(c.resources, {
      boosters: 2,
      payloads: 2,
      electricalPower: 50,
      computingPower: 30,
      designs: 4,
      circuits: 4,
      instruments: 4,
      rails: 8,
      lumber: 5,
      bearings: 4,
      steel: 3,
      parts: 4,
      motors: 2,
    });
    c.buildings = {
      'human.meeting_hall': 1,
      'human.launch_pad': 1,
      'human.char_kiln': 1,
    };
    c.settlementProgress = {
      populationPeak: 10,
      villageEstablished: true,
      revealedDiscoveries: {},
    };
    for (const id of [
      'railways',
      'charcoal',
      'ore_dressing',
      'orbital_flight',
      'docking',
      'deep_space',
      'programmable_control',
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
    await openView(page, 'Industry');
    await industryArea(page, 'Workshop');
    const works = page.locator('.public-works:visible');
    await works.locator('summary').click();
    for (const name of ['Lay track', 'Fit switches', 'Open depot'])
      await works.getByRole('button', { name }).click();
    await openView(page, 'Space');
    await page.getByRole('button', { name: /Mars orbiter ·/ }).click();
    await works.getByRole('button', { name: /Send data · Freight/ }).click();
    await works.getByRole('button', { name: 'Ice radar' }).click();
    await expect(
      works.getByRole('button', { name: /Mineral scan/ }),
    ).toBeDisabled();
    await page.clock.runFor(31000);
    await page.reload();
    await openView(page, 'Space');
    await works.getByRole('button', { name: 'Mineral scan' }).click();
    await works.screenshot({
      path: 'output/projects/mission-' + width + '.png',
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.clock.runFor(61000);
    await works.getByRole('button', { name: 'Solar map' }).click();
    await works.getByRole('button', { name: /Ice radar/ }).click();
    const done = await camp(page);
    expect(done.works).toMatchObject({
      freight: 3,
      focus: 'ice',
      scans: ['ice', 'basalt', 'light'],
      boost: { id: 'freight', ticks: 360 },
    });
    expect(done.orbit?.mars).toBe(1);
    await works.getByRole('button', { name: /Low charcoal/ }).click();
    await expect(page.locator('#job-Charcoal')).toBeVisible();
  });
