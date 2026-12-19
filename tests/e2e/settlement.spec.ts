import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
  createHumanCamp,
  newCampaign,
  type HumanCamp,
} from '../../src/engine/campaign';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave } from '../../src/engine/save';
const key = 'emergence/economy/v1';
async function start(page: Page, human = createHumanCamp()) {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  const full = createCampaignSave(
    structuredClone(initialEconomyState),
    {
      ...newCampaign(true),
      activeChapter: 'human',
      originsComplete: true,
      human,
    },
    1,
  );
  await page.addInitScript(
    ({ key, full }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(full));
    },
    { key, full },
  );
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
}
async function snapshot(page: Page) {
  return page.evaluate((k) => {
    window.dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(k)!);
  }, key);
}
const camp = async (page: Page): Promise<HumanCamp> =>
  (await snapshot(page)).campaign.human;

test('camp production, shelter, wood camp and arrivals are player-controlled and survive chapter changes', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page);
  const before = await snapshot(page);
  await expect(
    page.getByRole('heading', { name: 'Workers 3 unassigned', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Build Wood Camp', exact: true }),
  ).toHaveCount(0);
  await page.clock.runFor(1000);
  expect((await camp(page)).resources.food).toBeCloseTo(60.2, 10);
  expect((await camp(page)).resources.wood).toBeCloseTo(20.25, 10);
  await page
    .getByRole('button', { name: 'Build Shelter', exact: true })
    .click();
  expect((await camp(page)).housing).toBe(8);
  expect((await camp(page)).resources.wood).toBeCloseTo(8.25, 10);
  await expect(
    page.getByRole('button', { name: /^Build Wood Camp/ }),
  ).toHaveCSS('color', 'rgb(255, 153, 153)');
  await page
    .getByRole('button', { name: 'Increase Foragers', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Increase Woodcutters', exact: true })
    .click();
  await page.clock.runFor(4000);
  await page
    .getByRole('button', { name: 'Build Wood Camp', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: /^Build Wood Camp(?::|$)/ }),
  ).toBeVisible();
  expect((await camp(page)).buildings['human.wood_camp']).toBe(1);
  await page.clock.runFor(41000);
  const grown = await snapshot(page);
  expect(grown.campaign.human.resources.population).toBe(7);
  expect(grown.campaign.human.workers).toMatchObject({
    foraging: 3,
    woodcutting: 2,
  });
  expect(grown.campaign.human.simulationSeconds).toBe(46);
  expect(grown.economy).toEqual(before.economy);
  const wood = grown.campaign.human.resources.wood;
  await page.clock.runFor(1000);
  expect((await camp(page)).resources.wood - wood).toBeCloseTo(0.8, 10);
  await page
    .getByRole('button', { name: 'Return to colony', exact: true })
    .click();
  const paused = (await snapshot(page)).campaign.human;
  await page.clock.runFor(5000);
  expect((await snapshot(page)).campaign.human).toEqual(paused);
  await page
    .getByRole('button', { name: 'Return to human camp', exact: true })
    .click();
  expect(await camp(page)).toEqual(paused);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect(await camp(page)).toEqual(paused);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({ path: 'output/s3/camp-phone.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('a starved all-wood team can freely recover food without population or building loss', async ({
  page,
}) => {
  const initial = createHumanCamp();
  initial.resources.food = 0;
  initial.housing = 8;
  initial.buildings = { 'human.shelter': 1 };
  initial.workers.foraging = 0;
  initial.workers.woodcutting = 6;
  initial.arrivalProgressMs = 30000;
  await start(page, initial);
  await expect(page.getByRole('status')).toContainText('Starvation!');
  await expect(
    page.getByRole('button', { name: 'Increase Foragers', exact: true }),
  ).toBeDisabled();
  await page.clock.runFor(1000);
  expect((await camp(page)).resources).toMatchObject({
    population: 6,
    food: 0,
    wood: 20,
  });
  expect((await camp(page)).arrivalProgressMs).toBe(0);
  for (let i = 0; i < 2; i++) {
    await page
      .getByRole('button', { name: 'Decrease Woodcutters', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Increase Foragers', exact: true })
      .click();
  }
  await page.clock.runFor(1000);
  const recovered = await camp(page);
  expect(recovered.resources.food).toBeCloseTo(0.2, 10);
  expect(recovered.resources.wood).toBeCloseTo(21, 10);
  expect(recovered.resources.population).toBe(6);
  expect(recovered.buildings['human.shelter']).toBe(1);
  expect(Object.values(recovered.workers).reduce((a, b) => a + b, 0)).toBe(6);
  await expect(page.getByRole('status')).toHaveCount(0);
});

test('legacy human stocks, history and unsupported holdings are retained with no offline production', async ({
  page,
}) => {
  const old = createHumanCamp();
  old.resources = {
    ...old.resources,
    food: 500,
    wood: 700,
    stone: 80,
    knowledge: 75,
  };
  old.housing = 8;
  old.simulationSeconds = 42;
  old.remainderMs = 137;
  old.arrivalProgressMs = 10000;
  old.buildings = { 'human.shelter': 1, 'saved.outpost': 2 };
  old.history = [
    { message: 'Earlier camp history', kind: 'construction', time: 12 },
  ];
  await start(page, old);
  expect(await camp(page)).toEqual(old);
  await page.clock.runFor(1000);
  const next = await camp(page);
  // A legacy load keeps its fields as-is, so the pre-step snapshot has no
  // Mechanical Power, Electrical Power or Computing Power; once the camp steps,
  // each additive-optional resource is initialized to 0, which is the only
  // difference from the legacy holdings.
  expect(next.resources).toEqual({
    ...old.resources,
    mechanicalPower: 0,
    electricalPower: 0,
    computingPower: 0,
  });
  expect(next.buildings).toEqual(old.buildings);
  expect(next.history).toEqual(old.history);
  expect(next.simulationSeconds).toBe(43);
  expect(next.arrivalProgressMs).toBe(11000);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect(await camp(page)).toEqual(next);
  await expect(
    page.getByRole('complementary', { name: 'Settlement resources' }),
  ).toContainText('Stone80');
  await expect(
    page.getByRole('complementary', { name: 'Settlement resources' }),
  ).toContainText('Knowledge75');
});

test('full human progress exports, resets safely and imports with its workers, houses and timer intact', async ({
  page,
}) => {
  await start(page);
  await page
    .getByRole('button', { name: 'Build Shelter', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Increase Woodcutters', exact: true })
    .click();
  await page.clock.runFor(10000);
  const before = await snapshot(page);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const file = await downloadPromise;
  const exported = JSON.parse(readFileSync((await file.path())!, 'utf8'));
  expect(exported.campaign.human).toEqual(before.campaign.human);
  await page.getByRole('button', { name: 'Reset game', exact: true }).click();
  await page
    .getByRole('button', { name: 'Reset and start over', exact: true })
    .click();
  expect((await snapshot(page)).campaign.human).toBeNull();
  expect(
    await page.evaluate(
      (k) =>
        JSON.parse(localStorage.getItem(`${k}/before-reset`)!).campaign.human,
      key,
    ),
  ).toEqual(before.campaign.human);
  await page.locator('input[type=file]').setInputFiles({
    name: 'human-campaign.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(exported)),
  });
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect(await camp(page)).toEqual(before.campaign.human);
  await page.clock.runFor(35000);
  expect((await camp(page)).resources.population).toBe(7);
});

test('touch structure buys on the first tap and the inspect button opens details', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await start(page);
  await page.getByRole('button', { name: 'Build Shelter', exact: true }).tap();
  expect((await camp(page)).buildings['human.shelter']).toBe(1);
  await page
    .getByRole('button', { name: 'Inspect Wood Camp', exact: true })
    .tap();
  const detail = page.getByRole('region', { name: 'Building details' });
  await expect(detail).toContainText('10 wood');
  await expect(
    detail.getByRole('button', { name: 'Build one Wood Camp', exact: true }),
  ).toBeDisabled();
  await context.close();
});
