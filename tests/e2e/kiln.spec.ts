import { industryArea, openView } from './settlementTabs';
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
import {
  campBuildingCost,
  campCapacity,
  campHousing,
  workerSlots,
} from '../../src/engine/settlement';
const key = 'emergence/economy/v1';
async function snapshot(page: Page) {
  return page.evaluate((key) => {
    dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(key)!);
  }, key);
}
const camp = async (page: Page): Promise<HumanCamp> =>
  (await snapshot(page)).campaign.human;
test('a village pays for firing, pauses saved jobs, builds with bricks and researches the complete construction branch', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const human = createHumanCamp();
  human.housing = 18;
  human.resources = {
    food: 100,
    wood: 200,
    stone: 80,
    knowledge: 100,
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
    farming: 0,
    observing: 1,
    studying: 3,
  };
  human.discoveries = Object.fromEntries(
    discoveries
      .filter((d) => d.branch !== 'Construction')
      .map((d) => [d.id, true]),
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
    page.getByRole('heading', { name: 'Settlement', exact: true }),
  ).toBeVisible();
  expect(await camp(page)).toEqual(human);
  const biology = (await snapshot(page)).economy;
  const records: {
    action: string;
    time: number;
    bricks: number;
    wood: number;
  }[] = [];
  const record = async (action: string) => {
    const c = await camp(page);
    records.push({
      action,
      time: c.simulationSeconds,
      bricks: c.resources.bricks ?? 0,
      wood: c.resources.wood,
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
    await openView(page, 'Research');
    await page
      .locator('.camp-discoveries')
      .getByRole('button', { name: `Discover ${name}`, exact: true })
      .click();
    expect((await camp(page)).resources.knowledge).toBe(
      before.resources.knowledge - d.knowledge,
    );
    await record(`Discover ${name}`);
  }
  async function build(
    id:
      'human.kiln' | 'human.brick_house' | 'human.library' | 'human.storehouse',
    name: string,
  ) {
    const before = await camp(page),
      cost = campBuildingCost(before, id);
    await openView(page, 'City');
    await page
      .getByRole('button', { name: `Build ${name}`, exact: true })
      .click();
    const after = await camp(page);
    expect(after.buildings[id]).toBe((before.buildings[id] ?? 0) + 1);
    expect(after.resources.wood).toBe(before.resources.wood - cost.wood);
    expect(after.resources.bricks ?? 0).toBe(
      (before.resources.bricks ?? 0) - cost.bricks,
    );
    await record(`Build ${name}`);
  }
  await discover('Moulded Bricks');
  await build('human.kiln', 'Kiln');
  await build('human.kiln', 'Kiln');
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await page.getByLabel('Firing batch', { exact: true }).selectOption('5');
  const before = await camp(page);
  await page
    .getByRole('button', { name: 'Fire 20 Bricks', exact: true })
    .click();
  expect((await camp(page)).resources.wood).toBe(before.resources.wood - 30);
  expect((await camp(page)).workers).toEqual(before.workers);
  await expect(
    page.getByRole('region', { name: 'Brick firing' }),
  ).toContainText('2 Study tending · 1 researching');
  await page.clock.runFor(20000);
  const working = await camp(page);
  expect(working.firing!.workLeft).toBe(110);
  expect(working.resources.bricks).toBeUndefined();
  await page.reload();
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await expect(
    page.getByRole('region', { name: 'Brick firing' }),
  ).toContainText('Fuel paid');
  expect(await camp(page)).toEqual(working);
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
  await openView(page, 'People');
  for (let i = 0; i < 3; i++)
    await page
      .getByRole('button', { name: 'Decrease Study', exact: true })
      .click();
  const paused = await camp(page);
  await page.clock.runFor(10000);
  expect((await camp(page)).firing).toEqual(paused.firing);
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await expect(
    page.getByRole('region', { name: 'Brick firing' }),
  ).toContainText('Paused');
  await openView(page, 'People');
  for (let i = 0; i < 3; i++)
    await page
      .getByRole('button', { name: 'Increase Study', exact: true })
      .click();
  await until((c) => !c.firing);
  expect((await camp(page)).resources.bricks).toBe(20);
  await record('First batch completed');
  await page.clock.runFor(1000);
  expect((await camp(page)).resources.bricks).toBe(20);
  await discover('Masonry');
  const housing = campHousing(await camp(page));
  await build('human.brick_house', 'Brick House');
  expect(campHousing(await camp(page))).toBe(housing + 6);
  await discover('Scribe Training');
  const slots = workerSlots(await camp(page), 'studying');
  await build('human.library', 'Library');
  expect(workerSlots(await camp(page), 'studying')).toBe(slots + 2);
  await openView(page, 'People');
  for (let i = 0; i < 2; i++)
    await page
      .getByRole('button', { name: 'Increase Study', exact: true })
      .click();
  await discover('Storehouse Design');
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await page.getByLabel('Firing batch', { exact: true }).selectOption('5');
  await page
    .getByRole('button', { name: 'Fire 20 Bricks', exact: true })
    .click();
  await until((c) => !c.firing);
  const capacity = campCapacity(await camp(page));
  await build('human.storehouse', 'Storehouse');
  expect(campCapacity(await camp(page)).bricks).toBeCloseTo(
    capacity.bricks * 1.4,
  );
  await discover('Insulated Kilns');
  await discover('Bonded Brickwork');
  expect(campHousing(await camp(page))).toBe(housing + 8);
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await page.getByLabel('Firing batch', { exact: true }).selectOption('1');
  const insulated = await camp(page);
  await page
    .getByRole('button', { name: 'Fire 4 Bricks', exact: true })
    .click();
  const active = await camp(page);
  expect(active.resources.wood).toBe(insulated.resources.wood - 4);
  expect(active.firing!.workLeft).toBe(24);
  mkdirSync('output/kiln-construction', { recursive: true });
  await openView(page, 'City');
  await page
    .getByRole('button', { name: 'Inspect Brick House', exact: true })
    .click();
  await expect(
    page.getByRole('region', { name: 'Building details' }),
  ).toContainText('+8 housing');
  await page.screenshot({
    path: 'output/kiln-construction/production-desktop.png',
  });
  await page.keyboard.press('Escape');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await page
    .getByRole('region', { name: 'Brick firing' })
    .scrollIntoViewIfNeeded();
  await page.screenshot({
    path: 'output/kiln-construction/production-phone.png',
  });
  const final = await camp(page),
    download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human).toEqual(final);
  await page.reload();
  await openView(page, 'Industry');
  await industryArea(page, 'Kilns');
  await expect(
    page.getByRole('region', { name: 'Brick firing' }),
  ).toContainText('Fuel paid');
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
    'output/kiln-construction/observations.json',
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
