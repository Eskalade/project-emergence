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
import { discoveries } from '../../src/content/settlement';
for (const width of [320, 720, 1440])
  test('late settlement navigation and pins at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const c = createHumanCamp();
    c.buildings = {
      'human.meeting_hall': 1,
      'human.shelter': 1,
      'human.instrument_works': 1,
      'human.launch_pad': 1,
      'human.wood_camp': 1,
    };
    c.discoveries = Object.fromEntries(discoveries.map((t) => [t.id, true]));
    delete c.discoveries['human.hydraulic_lime'];
    delete c.discoveries['human.tailoring'];
    c.workshop = {
      version: 1,
      paused: true,
      queue: [],
      rules: [{ product: 'relays', target: 6, reserve: false }],
    };
    c.settlementProgress = {
      villageEstablished: true,
      populationPeak: 10,
      revealedDiscoveries: {},
    };
    c.history = [
      { kind: 'milestone', message: 'Reached orbit.', time: 1 },
      { kind: 'construction', message: 'Made steel.', time: 2 },
    ];
    await start(page, c);
    const stock = page.locator('#stocks-Essentials');
    await stock.getByText('Wood', { exact: true }).click();
    await page.getByRole('button', { name: 'Pin Wood', exact: true }).click();
    await page
      .getByRole('button', { name: 'Inspect Shelter', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Pin Shelter', exact: true })
      .click();
    await page.reload();
    await expect(page.locator('#stocks-Pinned')).toContainText('Wood');
    await expect(page.locator('.recent-highlight')).toHaveText(
      'Reached orbit.',
    );
    await page.getByLabel('Building district').selectOption('Pinned');
    await expect(
      page.getByRole('button', { name: /^Build Shelter/ }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /^Build Hearth/ }),
    ).toHaveCount(0);
    await page.locator('.district summary').click();
    await page
      .getByRole('searchbox', { name: 'Find a building' })
      .fill('shelter');
    await expect(
      page.getByRole('button', { name: /^Build Shelter/ }),
    ).toBeVisible();
    if (width === 320)
      await page
        .getByRole('button', { name: 'Materials', exact: true })
        .click();
    await expect(
      page
        .locator('#stocks-Materials details')
        .filter({ hasText: 'Fibre' })
        .locator('summary'),
    ).toContainText('No storage');
    for (const view of [
      'Industry',
      'People',
      'Research',
      'Space',
      'Trade',
      'Policies',
    ] as const) {
      await openView(page, view);
      await expect(
        page.getByRole('tabpanel', { name: view, exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await page
      .locator('.rule-index')
      .getByRole('button', { name: /Relays/ })
      .click();
    await page.clock.runFor(50);
    await expect(page.locator('.stock-controls summary')).toBeFocused();
    await expect(
      page.locator('.stock-controls input[type=number]').first(),
    ).toHaveValue('6');
    for (const area of ['Kilns', 'Goods', 'Power', 'Workshop']) {
      await page
        .locator('.area-switch')
        .getByText(area, { exact: true })
        .click();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await expect(
      page.locator('.stock-controls input[type=number]').first(),
    ).toHaveValue('6');
    expect((await camp(page)).workshop).toEqual(c.workshop);
  });
