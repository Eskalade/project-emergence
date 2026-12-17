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
import { campBuildingCost, campCapacity } from '../../src/engine/settlement';
const key = 'emergence/economy/v1';
async function snapshot(page: Page) {
  return page.evaluate((key) => {
    dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(key)!);
  }, key);
}
const camp = async (page: Page): Promise<HumanCamp> =>
  (await snapshot(page)).campaign.human;
test('a village researches the Metals chain, pays for a smelt, pauses saved jobs and works Copper', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const human = createHumanCamp();
  human.housing = 18;
  human.resources = {
    food: 200,
    wood: 300,
    stone: 120,
    knowledge: 80,
    population: 10,
  };
  human.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.wood_camp': 1,
    'human.stone_camp': 1,
    'human.farm': 2,
    'human.workshop': 3,
    'human.meeting_hall': 1,
  };
  human.workers = {
    foraging: 2,
    woodcutting: 1,
    stoneworking: 0,
    farming: 2,
    observing: 1,
    studying: 2,
  };
  human.discoveries = Object.fromEntries(
    discoveries.filter((d) => d.branch !== 'Metals').map((d) => [d.id, true]),
  );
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
    page.getByRole('heading', { name: 'Your village', exact: true }),
  ).toBeVisible();
  expect(await camp(page)).toEqual(human);
  const biology = (await snapshot(page)).economy;
  const records: {
    action: string;
    time: number;
    metal: number;
  }[] = [];
  const record = async (action: string) => {
    const c = await camp(page);
    records.push({
      action,
      time: c.simulationSeconds,
      metal: c.resources.metal ?? 0,
    });
  };
  async function until(predicate: (c: HumanCamp) => boolean) {
    for (let i = 0; i < 240; i++) {
      if (predicate(await camp(page))) return;
      await page.clock.runFor(1000);
    }
    throw new Error(`stalled ${JSON.stringify(await camp(page))}`);
  }
  async function discover(name: string) {
    const d = discoveries.find((d) => d.name === name)!;
    await until((c) => c.resources.knowledge >= d.knowledge);
    const before = await camp(page);
    await page
      .locator('.camp-discoveries')
      .getByRole('button', { name: `Discover ${name}`, exact: true })
      .click();
    expect((await camp(page)).resources.knowledge).toBe(
      before.resources.knowledge - d.knowledge,
    );
    await record(`Discover ${name}`);
  }
  async function build(id: 'human.smelting_furnace', name: string) {
    const before = await camp(page),
      cost = campBuildingCost(before, id);
    await page
      .getByRole('button', { name: `Build ${name}`, exact: true })
      .click();
    const after = await camp(page);
    expect(after.buildings[id]).toBe((before.buildings[id] ?? 0) + 1);
    expect(after.resources.wood).toBe(before.resources.wood - cost.wood);
    expect(after.resources.stone ?? 0).toBe(
      (before.resources.stone ?? 0) - (cost.stone ?? 0),
    );
    await record(`Build ${name}`);
  }
  await discover('Prospecting');
  await discover('Smelting');
  await build('human.smelting_furnace', 'Smelting Furnace');
  await page.getByLabel('Smelting batch', { exact: true }).selectOption('1');
  const before = await camp(page);
  await page
    .getByRole('button', { name: 'Smelt 5 Metal', exact: true })
    .click();
  expect((await camp(page)).resources.wood).toBe(before.resources.wood - 6);
  expect((await camp(page)).resources.stone).toBe(before.resources.stone - 3);
  expect((await camp(page)).workers).toEqual(before.workers);
  await expect(page.getByRole('region', { name: 'Smelting' })).toContainText(
    'Study tending',
  );
  await record('Smelt batch started');
  await page.clock.runFor(20000);
  const working = await camp(page);
  expect(working.smelting!.workLeft).toBe(10);
  expect(working.resources.metal).toBeUndefined();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(120000);
  expect(await camp(page)).toEqual(working);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  for (let i = 0; i < 2; i++)
    await page
      .getByRole('button', { name: 'Decrease Study', exact: true })
      .click();
  const paused = await camp(page);
  await page.clock.runFor(10000);
  expect((await camp(page)).smelting).toEqual(paused.smelting);
  await expect(page.getByRole('region', { name: 'Smelting' })).toContainText(
    'Paused',
  );
  for (let i = 0; i < 2; i++)
    await page
      .getByRole('button', { name: 'Increase Study', exact: true })
      .click();
  await until((c) => !c.smelting);
  expect((await camp(page)).resources.metal).toBe(5);
  await record('First batch completed');
  await page.clock.runFor(1000);
  expect((await camp(page)).resources.metal).toBe(5);
  // a second batch reaches the ten Metal needed to work Copper
  await page.getByLabel('Smelting batch', { exact: true }).selectOption('1');
  await page
    .getByRole('button', { name: 'Smelt 5 Metal', exact: true })
    .click();
  await until((c) => !c.smelting);
  expect((await camp(page)).resources.metal).toBe(10);
  await discover('Copper Working');
  expect((await camp(page)).resources.metal).toBe(0);
  expect((await camp(page)).discoveries['human.copper_working']).toBe(true);
  await record('Copper Working discovered');

  // A further batch alloys enough Metal for Bronze Working; its tools widen the
  // wood, stone and farming gains across the village.
  while ((await camp(page)).resources.metal! < 20) {
    await page.getByLabel('Smelting batch', { exact: true }).selectOption('1');
    await page
      .getByRole('button', { name: 'Smelt 5 Metal', exact: true })
      .click();
    await until((c) => !c.smelting);
  }
  expect((await camp(page)).resources.metal).toBeGreaterThanOrEqual(20);
  await discover('Bronze Working');
  expect((await camp(page)).resources.metal).toBe(0);
  expect((await camp(page)).discoveries['human.bronze_working']).toBe(true);
  await record('Bronze Working discovered');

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
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page
    .getByRole('button', { name: 'Inspect Smelting Furnace', exact: true })
    .click();
  await expect(
    page.getByRole('region', { name: 'Building details' }),
  ).toContainText('smelting place');
  // Metal capacity is 40 times the same container multipliers as Wood/Stone.
  expect(campCapacity(await camp(page)).metal).toBe(200);
  await page.keyboard.press('Escape');
  mkdirSync('output/metals', { recursive: true });
  await page.screenshot({
    path: 'output/metals/production-desktop.png',
  });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.getByRole('region', { name: 'Smelting' }).scrollIntoViewIfNeeded();
  await page.screenshot({
    path: 'output/metals/production-phone.png',
  });
  const final = await camp(page),
    download = page.waitForEvent('download');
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
  expect((await snapshot(page)).economy).toEqual(biology);
  expect(errors).toEqual([]);
  writeFileSync(
    'output/metals/observations.json',
    await format(
      JSON.stringify({
        records,
        final,
        note: 'Disposable village-checkpoint route, not a human enjoyment measurement.',
      }),
      { parser: 'json' },
    ),
  );
});
