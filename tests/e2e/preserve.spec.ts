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
  campSupply,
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
test('a village researches the full Preservation chain and draws on the reserve across a shortfall', async ({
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
    discoveries
      .filter(
        (d) =>
          d.branch !== 'Experience' &&
          d.branch !== 'Construction' &&
          d.branch !== 'Preservation',
      )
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
  const records: {
    action: string;
    time: number;
    preserved: number;
  }[] = [];
  const record = async (action: string) => {
    const c = await camp(page);
    records.push({
      action,
      time: c.simulationSeconds,
      preserved: c.resources.preserved ?? 0,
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
    id: 'human.drying_rack' | 'human.smokehouse' | 'human.cellar',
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
    expect(after.resources.stone ?? 0).toBe(
      (before.resources.stone ?? 0) - (cost.stone ?? 0),
    );
    await record(`Build ${name}`);
  }
  // spend spare hands so a paid batch has no crew and cannot progress
  async function exhaustFreeHands() {
    await openView(page, 'People');
    for (let i = 0; i < 40; i++) {
      const assigned = Object.values((await camp(page)).workers).reduce(
        (a, b) => a + b,
        0,
      );
      if ((await camp(page)).resources.population - assigned <= 0) return;
      const study = page.getByRole('button', {
        name: 'Increase Study',
        exact: true,
      });
      if (!(await study.isDisabled())) await study.click();
      else
        await page
          .getByRole('button', { name: 'Increase Foragers', exact: true })
          .click();
    }
  }
  async function releaseHands() {
    await openView(page, 'People');
    for (let i = 0; i < 40; i++) {
      const assigned = Object.values((await camp(page)).workers).reduce(
        (a, b) => a + b,
        0,
      );
      if ((await camp(page)).resources.population - assigned >= 1) return;
      await page
        .getByRole('button', { name: 'Decrease Study', exact: true })
        .click();
    }
  }
  await discover('Drying');
  await build('human.drying_rack', 'Drying Rack');
  await discover('Smoking');
  await build('human.smokehouse', 'Smokehouse');
  await discover('Salt-curing');
  await build('human.cellar', 'Cellar');
  await discover('Fermentation');
  // a full cellar batch reserves its output up front and costs two wood per batch
  const before = await camp(page);
  await openView(page, 'Industry');
  await industryArea(page, 'Goods');
  await page
    .getByRole('button', { name: 'Preserve 100 Food', exact: true })
    .click();
  expect((await camp(page)).resources.wood).toBe(before.resources.wood - 4);
  expect((await camp(page)).resources.food).toBe(before.resources.food - 100);
  await expect(
    page.getByRole('region', { name: 'Food preservation' }),
  ).toContainText('s remaining');
  await record('Preserve batch started');
  // removing every spare hand pauses the paid job; saved time must not progress it
  await exhaustFreeHands();
  const paused = await camp(page);
  await page.clock.runFor(30_000);
  expect((await camp(page)).preserving).toEqual(paused.preserving);
  await openView(page, 'Industry');
  await industryArea(page, 'Goods');
  await expect(
    page.getByRole('region', { name: 'Food preservation' }),
  ).toContainText('Paused');
  // a single free hand resumes the batch; it completes and credits once
  await releaseHands();
  await until((c) => !c.preserving);
  expect((await camp(page)).resources.preserved).toBe(100);
  expect(
    (await camp(page)).history!.filter(
      (e) => e.message === 'Preserved 100 Food.',
    ),
  ).toHaveLength(1);
  await record('First batch completed');
  // the reserve bridges a food shortage: steady food, spend only what it covers.
  // With village upkeep the deficit is per-capita plus each structure's upkeep;
  // campSupply() reports that total demand so the reserve is checked exactly.
  const food0 = (await camp(page)).resources.food;
  const reserve0 = (await camp(page)).resources.preserved ?? 0;
  expect(reserve0).toBeGreaterThan(30);
  await openView(page, 'People');
  for (let i = 0; i < 20; i++) {
    const c = await camp(page);
    if (c.workers.foraging === 0 && c.workers.farming === 0) break;
    if (c.workers.foraging > 0)
      await page
        .getByRole('button', { name: 'Decrease Foragers', exact: true })
        .click();
    if (c.workers.farming > 0)
      await page
        .getByRole('button', { name: 'Decrease Farmers', exact: true })
        .click();
  }
  const steady = await camp(page);
  const demand = campSupply(steady).demand; // per second, includes building upkeep
  await page.clock.runFor(30_000); // reserve covers demand x 30s of food
  const bridged = await camp(page);
  expect(bridged.resources.food).toBeCloseTo(food0, 0); // reserve held food steady
  expect(bridged.resources.preserved ?? 0).toBeLessThan(reserve0); // reserve spent
  expect(reserve0 - (bridged.resources.preserved ?? 0)).toBeCloseTo(
    demand * 30 - (food0 - (bridged.resources.food ?? 0)),
    2,
  );
  await page.reload();
  expect(await camp(page)).toEqual(bridged);
  // no offline progress while the page is hidden
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(120_000);
  expect(await camp(page)).toEqual(bridged);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  // a salt cellar is the largest, fuelled reserve and grows with the upgrade
  await openView(page, 'City');
  await page
    .getByRole('button', { name: 'Inspect Cellar', exact: true })
    .click();
  await expect(
    page.getByRole('region', { name: 'Building details' }),
  ).toContainText('Preserved capacity');
  expect(campCapacity(bridged).preserved).toBeCloseTo((20 + 40 + 90) * 1.5);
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
  await industryArea(page, 'Goods');
  await page
    .getByRole('region', { name: 'Food preservation' })
    .scrollIntoViewIfNeeded();
  await page.screenshot({
    path: 'output/preserve-drying/output-desktop.png',
  });
  mkdirSync('output/preserve-drying', { recursive: true });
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
  expect(errors).toEqual([]);
  writeFileSync(
    'output/preserve-drying/observations.json',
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
