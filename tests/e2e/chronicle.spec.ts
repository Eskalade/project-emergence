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
test('a staffed farm reveals a paid lesson and the river waits for a choice', async ({
  page,
}) => {
  const human = createHumanCamp();
  human.resources = {
    food: 80,
    wood: 20,
    stone: 10,
    knowledge: 30,
    population: 8,
  };
  human.housing = 8;
  human.workers = { ...human.workers, foraging: 0, woodcutting: 0, farming: 2 };
  human.buildings = {
    'human.shelter': 3,
    'human.hearth': 2,
    'human.farm': 1,
    'human.meeting_hall': 1,
  };
  human.settlementProgress = {
    villageEstablished: true,
    populationPeak: 8,
    revealedDiscoveries: {},
  };
  await start(page, human);
  const summary = page.locator('.chronicle > summary');
  await expect(summary).toBeVisible();
  await page.clock.runFor(61000);
  await summary.click();
  await page.getByRole('button', { name: /Research Specialisation/ }).click();
  await page.clock.runFor(100);
  const action = page.locator('[id="action-human.specialisation"]');
  await expect(action).toBeFocused();
  expect((await camp(page)).discoveries['human.specialisation']).toBeFalsy();
  await action.click();
  await page.clock.runFor(120000);
  await summary.click();
  await expect(page.locator('.chronicle')).toContainText('Learned at');
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.runFor(100);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page
      .locator('.chronicle')
      .screenshot({ path: 'output/chronicle/village-' + width + '.png' });
  }
  await page.getByRole('button', { name: /Watermill/ }).click();
  expect((await camp(page)).chronicle?.river?.use).toBe('mill');
  await page.reload();
  await summary.click();
  await expect(page.getByRole('button', { name: /Watermill/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
