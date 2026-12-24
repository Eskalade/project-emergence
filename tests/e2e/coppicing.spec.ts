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
const key = 'emergence/economy/v1';
const camp = async (page: Page): Promise<HumanCamp> =>
  (await snapshot(page)).campaign.human;
async function snapshot(page: Page) {
  return page.evaluate((k) => {
    dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(k)!);
  }, key);
}
// A village that has learned everything up to (but not including) Coppicing, so
// the Woodlands delayed choice is the only open decision. One staffed Wood Camp
// and spare hands ready to harvest a managed stand.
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
    page.getByRole('heading', { name: 'Settlement', exact: true }),
  ).toBeVisible();
}
// The live net Wood rate shown on the resource dashboard; a staffed Wood Camp
// with no wood use produces it in full, so Coppicing regrowth halves it.
async function woodRate(page: Page): Promise<number> {
  const summary = page
    .locator('.settlement-resources li')
    .filter({ hasText: /^Wood/ })
    .locator('small');
  await expect(summary).toBeVisible();
  const text = (await summary.innerText()).trim();
  const m = text.match(/([-+]?\d+(?:\.\d+)?)\/s/);
  return m ? parseFloat(m[1]!.replace('+', '')) : 0;
}
test('a village learns Coppicing, takes a windfall that halves Woodcutting while the stand regrows, then recovers', async ({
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
  human.workers.stoneworking = 1;
  human.workers.farming = 2;
  human.discoveries = Object.fromEntries(
    discoveries
      .filter((d) => d.id !== 'human.coppicing' && d.branch !== 'Experience')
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
    await openView(page, 'Research');
    const button = page
      .locator('.camp-discoveries')
      .getByRole('button', { name: `Discover ${name}`, exact: true });
    await expect(button).toBeVisible();
    await button.click();
  }
  await until((c) => c.resources.knowledge >= 16);
  const knowledgeBefore = (await camp(page)).resources.knowledge;
  const woodBefore = (await camp(page)).resources.wood;
  await discover('Coppicing');
  expect((await camp(page)).discoveries['human.coppicing']).toBe(true);
  expect((await camp(page)).resources.knowledge).toBe(knowledgeBefore - 16);
  const before = await woodRate(page);
  expect(before).toBeGreaterThan(0);
  // The windfall is bounded by the (large) store, so it lands in full.
  await openView(page, 'Industry');
  await industryArea(page, 'Goods');
  await page
    .getByRole('button', { name: 'Coppice 20 Wood', exact: true })
    .click();
  // The 12-worker-second harvest finishes, then the cut stand regrows for ~24s.
  await page.clock.runFor(20000);
  await expect(page.getByText(/Regrowing · Woodcutters halved/)).toBeVisible();
  const during = await woodRate(page);
  // Both rates are dashboard values rounded to 2 decimals, so compare at that
  // display precision rather than against the unrounded half.
  expect(during).toBeCloseTo(Math.round(before * 0.5 * 100) / 100, 2);
  expect((await camp(page)).resources.wood).toBeGreaterThanOrEqual(
    woodBefore + 20,
  );
  // The regrowth pause ends and normal Woodcutting yield returns.
  await page.clock.runFor(180000);
  const after = await woodRate(page);
  expect(after).toBeCloseTo(before, 2);
  // Hidden time advances nothing; the job and its regrowth survive hidden time.
  const steady = await camp(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(300000);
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
  mkdirSync('output/coppicing', { recursive: true });
  await page.screenshot({
    path: 'output/coppicing/production-desktop.png',
  });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({ path: 'output/coppicing/production-phone.png' });
  writeFileSync(
    'output/coppicing/observations.json',
    await format(
      JSON.stringify({
        before,
        during,
        after,
        final,
        note: 'Disposable village-checkpoint route, not a human enjoyment measurement.',
      }),
      { parser: 'json' },
    ),
  );
  expect(errors).toEqual([]);
});

test('Forestry Office trains advisory models without delegating and pauses fixed work', async ({
  page,
}) => {
  const human = createHumanCamp();
  human.housing = 8;
  human.resources = {
    food: 90,
    population: 8,
    wood: 70,
    knowledge: 50,
    stone: 0,
  };
  human.buildings = {
    'human.wood_camp': 1,
    'human.shelter': 3,
    'human.meeting_hall': 1,
    'human.farm': 1,
    'human.hearth': 1,
  };
  human.discoveryRecord = {};
  human.discoveries['human.coppicing'] = true;
  human.settlementProgress = {
    revealedDiscoveries: {},
    villageEstablished: true,
    populationPeak: 8,
  };
  human.workers.farming = 2;
  await start(page, human);
  await openView(page, 'Policies');
  await page.getByRole('button', { name: /Open Forestry Office/ }).click();
  const office = page.getByRole('region', { name: 'Forestry Office' });
  const select = office.getByRole('combobox');
  await select.selectOption('Fuel');
  const before = await camp(page);
  await office.getByRole('button', { name: /Train Fuel/ }).click();
  expect((await camp(page)).resources).toEqual(before.resources);
  await office.getByText(/Trial results/).click();
  await expect(office).toContainText('gain below 5%');
  await expect(office).toContainText('Advice · Cut 20 Wood');
  await expect(office).toContainText('Fixed · Rest');
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.runFor(50);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await office.screenshot({
      path: 'output/forestry/office-' + width + '.png',
    });
  }
  await select.selectOption('Reserve');
  await office.getByRole('button', { name: 'Enable fixed' }).click();
  await page.clock.runFor(6500);
  expect((await camp(page)).woodland?.woodGained).toBe(10);
  await office.getByRole('button', { name: 'Take manual control' }).click();
  await camp(page);
  await page.reload();
  await openView(page, 'Policies');
  expect((await camp(page)).forestry?.fixed).toBe(false);
  await select.selectOption('Fuel');
  await expect(office.getByText(/Trial results/)).toBeVisible();
  await page.clock.runFor(40000);
  expect((await camp(page)).woodland).toBeUndefined();
  await office.getByRole('button', { name: 'Enable fixed' }).click();
  await select.selectOption('Yield');
  expect((await camp(page)).forestry?.fixed).toBe(false);

  await select.selectOption('Fuel');
  await page.clock.runFor(75000);
  const localBefore = await camp(page);
  await office
    .getByRole('button', { name: 'Train Fuel from village history' })
    .click();
  const local = await camp(page);
  expect(local.forestry?.trainedAt?.Fuel).toBe(20);
  expect(local.forestry?.fixed).toBe(false);
  expect(local.resources).toEqual(localBefore.resources);
  await page.reload();
  await openView(page, 'Policies');
  await expect(office).toContainText('Village · Advice');
  await office.getByText(/Trial results/).click();
  await office.getByText(/Competing jobs/).click();
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.runFor(50);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await office.screenshot({
      path: 'output/forestry/local-' + width + '.png',
    });
  }
  await page.clock.runFor(120000);
  await office
    .getByRole('button', { name: 'Retrain Fuel from village history' })
    .click();
  expect((await camp(page)).forestry?.trainedAt?.Fuel).toBe(40);
});
