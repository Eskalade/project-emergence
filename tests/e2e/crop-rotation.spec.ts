import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import {
  createHumanCamp,
  newCampaign,
  type HumanCamp,
} from '../../src/engine/campaign';
import { discoveries } from '../../src/content/settlement';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave } from '../../src/engine/save';
const key = 'emergence/economy/v1';
const camp = async (page: Page): Promise<HumanCamp> =>
  (await snapshot(page)).campaign.human;
async function snapshot(page: Page) {
  return page.evaluate((key) => {
    dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(key)!);
  }, key);
}
// A village that has learned every farming prerequisite, leaving only Crop
// Rotation undiscovered so the browser journey can research it itself.
async function start(page: Page, human: HumanCamp) {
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
    page.getByRole('heading', { name: 'Your village', exact: true }),
  ).toBeVisible();
}
async function farmingRate(page: Page): Promise<number> {
  const panel = page.getByRole('region', { name: 'Building details' });
  await page.getByRole('button', { name: /^Build Farm(?::|$)/ }).hover();
  await expect(panel).toContainText('Food/s');
  const text = await panel.innerText();
  await page.keyboard.press('Escape');
  const match = text.match(/([\d.]+)\s*Food\/s/);
  return match ? parseFloat(match[1]!) : 0;
}
test('a village researches Crop Rotation, sees the Farm yield climb and keeps it across save/reload', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const human = createHumanCamp();
  human.housing = 12;
  human.resources = {
    food: 300,
    wood: 200,
    stone: 120,
    knowledge: 120,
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
  human.workers.stoneworking = 1; // staffed: keeps the irrigation farming bonus live
  human.workers.farming = 2;
  human.discoveries = Object.fromEntries(
    discoveries
      .filter((d) => d.id !== 'human.crop_rotation')
      .map((d) => [d.id, true]),
  );
  human.settlementProgress = {
    revealedDiscoveries: {},
    villageEstablished: true,
    populationPeak: 10,
  };
  human.tutorial.dismissed = true;
  await start(page, human);
  expect(await camp(page)).toEqual(human);
  async function until(predicate: (c: HumanCamp) => boolean) {
    for (let i = 0; i < 240; i++) {
      if (predicate(await camp(page))) return;
      await page.clock.runFor(1000);
    }
    throw new Error(`stalled ${JSON.stringify(await camp(page))}`);
  }
  async function discover(name: string) {
    const button = page
      .locator('.camp-discoveries')
      .getByRole('button', { name: `Discover ${name}`, exact: true });
    await expect(button).toBeVisible();
    await button.click();
  }
  await until((c) => c.resources.knowledge >= 40);
  const rateBefore = await farmingRate(page);
  expect(rateBefore).toBeGreaterThan(0);
  const knowledgeBefore = (await camp(page)).resources.knowledge;
  await discover('Crop Rotation');
  expect((await camp(page)).discoveries['human.crop_rotation']).toBe(true);
  expect((await camp(page)).resources.knowledge).toBe(knowledgeBefore - 40);
  const rateAfter = await farmingRate(page);
  expect(rateAfter).toBeCloseTo(rateBefore * 1.25, 2); // +25% per staffed Farmer
  // hidden time advances nothing
  const steady = await camp(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(120000);
  expect(await camp(page)).toEqual(steady);
  const final = await camp(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human).toEqual(final);
  await page.reload();
  expect(await camp(page)).toEqual(final);
  await page.locator('input[type=file]').setInputFiles({
    name: 'campaign.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(exported)),
  });
  expect(await camp(page)).toEqual(final);
  mkdirSync('output/crop-rotation', { recursive: true });
  await page.screenshot({
    path: 'output/crop-rotation/production-desktop.png',
  });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({ path: 'output/crop-rotation/production-phone.png' });
  writeFileSync(
    'output/crop-rotation/observations.json',
    await format(
      JSON.stringify({
        rateBefore,
        rateAfter,
        final,
        note: 'Disposable village-checkpoint route, not a human enjoyment measurement.',
      }),
      { parser: 'json' },
    ),
  );
  expect(errors).toEqual([]);
});
