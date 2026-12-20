import { openView } from './settlementTabs';
import { test, expect, type Page, type Locator } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { createHumanCamp, newCampaign } from '../../src/engine/campaign';
import { discoveries } from '../../src/content/settlement';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave } from '../../src/engine/save';
const key = 'emergence/economy/v1';
async function start(page: Page) {
  const human = createHumanCamp();
  human.housing = 12;
  human.resources = {
    food: 100,
    wood: 100,
    stone: 0,
    knowledge: 10,
    population: 10,
  };
  human.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.wood_camp': 1,
    'human.stone_camp': 1,
    'human.farm': 1,
    'human.workshop': 1,
    'human.meeting_hall': 1,
  };
  human.workers.stoneworking = 1;
  human.discoveries = Object.fromEntries(discoveries.map((d) => [d.id, true]));
  human.settlementProgress = {
    revealedDiscoveries: {},
    villageEstablished: true,
    populationPeak: 10,
  };
  human.tutorial.dismissed = true;
  const save = createCampaignSave(structuredClone(initialEconomyState), {
    ...newCampaign(true),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.addInitScript(
    ({ key, save }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(save));
    },
    { key, save },
  );
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Settlement', exact: true }),
  ).toBeVisible();
}
async function stock(page: Page) {
  return page.evaluate((key) => {
    dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(key)!).campaign.human;
  }, key);
}
async function inView(panel: Locator, page: Page) {
  await expect
    .poll(async () => {
      const box = await panel.boundingBox(),
        size = page.viewportSize()!;
      return (
        !!box &&
        box.x >= 7 &&
        box.y >= 7 &&
        box.x + box.width <= size.width - 7 &&
        box.y + box.height <= size.height - 7
      );
    })
    .toBe(true);
}
test('costs and current effects sit beside the hovered control without moving a long settlement page', async ({
  page,
}) => {
  await start(page);
  await openView(page, 'Research');
  await page
    .locator('.camp-built > summary')
    .filter({ hasText: /^Discovered/ })
    .click();
  await openView(page, 'City');
  const button = page.getByRole('button', { name: /^Build Farm(?::|$)/ }),
    panel = page.getByRole('region', { name: 'Building details' });
  await button.scrollIntoViewIfNeeded();
  const before = await stock(page),
    height = await page.evaluate(() => document.documentElement.scrollHeight);
  const original = await button.boundingBox();
  await button.hover();
  await expect(panel).toContainText('17 wood');
  await expect(panel).toContainText('6 stone');
  await expect(panel).toContainText('12.51 Food/s');
  await expect(panel.getByText('6 stone', { exact: true })).toHaveCSS(
    'color',
    'rgb(255, 153, 153)',
  );
  await expect(panel.getByText('17 wood', { exact: true })).toHaveCSS(
    'color',
    'rgb(255, 255, 255)',
  );
  await inView(panel, page);
  const box = (await panel.boundingBox())!;
  expect(
    Math.min(
      Math.abs(box.x - (original!.x + original!.width)),
      Math.abs(box.x + box.width - original!.x),
      Math.abs(box.y + box.height - original!.y),
      Math.abs(box.y - original!.y - original!.height),
    ),
  ).toBeLessThanOrEqual(9);
  expect(await button.boundingBox()).toEqual(original);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    height,
  );
  expect(await stock(page)).toEqual(before);
  await page.clock.runFor(20000);
  await expect(panel.getByText('6 stone', { exact: true })).toHaveCSS(
    'color',
    'rgb(255, 255, 255)',
  );
  const woodBefore = (await stock(page)).resources.wood;
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  const shelter = page.getByRole('button', { name: /^Build Shelter(?::|$)/ });
  await shelter.focus();
  await expect(panel).toContainText('+4 housing');
  await shelter.press('Enter');
  const after = await stock(page);
  expect(after.buildings['human.shelter']).toBe(4);
  expect(after.resources.wood).toBe(woodBefore - 15); // measures discount: ceil(12 * 1.15^3 * .8)
  await expect(panel).toContainText('17 wood');
  mkdirSync('output/nearby-costs', { recursive: true });
  await page.screenshot({ path: 'output/nearby-costs/hover-desktop.png' });
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
});
test('pinned research stays inside the viewport, supports keyboard close and restores its control', async ({
  page,
}) => {
  await start(page);
  await openView(page, 'Research');
  await page
    .locator('.camp-built > summary')
    .filter({ hasText: /^Discovered/ })
    .click();
  const info = page.getByRole('button', {
    name: 'Inspect Written Records',
    exact: true,
  });
  await info.click();
  const panel = page.getByRole('region', { name: 'Discovery details' });
  await panel.getByText('Science note', { exact: true }).click();
  await expect(panel).toContainText('Mesopotamian');
  await inView(panel, page);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 650 });
    await inView(panel, page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({ path: 'output/nearby-costs/pinned-phone.png' });
  const before = await stock(page);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: /^Discover Written Records(?::|$)/ }),
  ).toBeFocused();
  expect(await stock(page)).toEqual(before);
});
