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
test('a village researches the full Fibre chain and spins Wood into Fibre on spare hands', async ({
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
      .filter((d) => d.branch !== 'Construction' && d.branch !== 'Fibre')
      .map((d) => [d.id, true]),
  );
  // The Cement branch's Hydraulic Lime also lifts fibre capacity; hold it back
  // so these assertions isolate the Fibre Shed and Treatments effects.
  human.discoveries['human.hydraulic_lime'] = false;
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
    fibre: number;
  }[] = [];
  const record = async (action: string) => {
    const c = await camp(page);
    records.push({
      action,
      time: c.simulationSeconds,
      fibre: c.resources.fibre ?? 0,
    });
  };
  async function until(predicate: (c: HumanCamp) => boolean) {
    for (let i = 0; i < 240; i++) {
      if (predicate(await camp(page))) return;
      await page.clock.runFor(1000);
    }
    throw new Error(`stalled ${JSON.stringify(await camp(page))}`);
  }
  async function closeInspector() {
    await page.mouse.move(0, 0);
    await page.keyboard.press('Escape');
    await page.mouse.move(800, 600);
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
    // A discover's transient inspector otherwise lingers and makes the
    // freshly unlocked structure unresolvable by accessible name.
    await page.keyboard.press('Escape');
    expect((await camp(page)).resources.knowledge).toBe(
      before.resources.knowledge - d.knowledge,
    );
    await closeInspector();
    await record(`Discover ${name}`);
  }
  async function buildFibeShed() {
    await closeInspector();
    const before = await camp(page);
    const cost = campBuildingCost(before, 'human.fibre_shed');
    await openView(page, 'City');
    await page
      .getByRole('button', { name: 'Build Fibre Shed', exact: true })
      .click();
    const after = await camp(page);
    expect(after.buildings['human.fibre_shed']).toBe(
      (before.buildings['human.fibre_shed'] ?? 0) + 1,
    );
    expect(after.resources.wood).toBe(before.resources.wood - cost.wood);
    expect(after.resources.stone ?? 0).toBe(
      (before.resources.stone ?? 0) - (cost.stone ?? 0),
    );
    await record('Build Fibre Shed');
  }
  async function buildWovenCabin() {
    await closeInspector();
    const before = await camp(page);
    const cost = campBuildingCost(before, 'human.woven_cabin');
    await openView(page, 'City');
    await page
      .getByRole('button', { name: 'Build Woven Cabin', exact: true })
      .click();
    const after = await camp(page);
    expect(after.buildings['human.woven_cabin']).toBe(
      (before.buildings['human.woven_cabin'] ?? 0) + 1,
    );
    expect(after.resources.wood).toBe(before.resources.wood - cost.wood);
    expect(after.resources.fibre ?? 0).toBe(
      (before.resources.fibre ?? 0) - cost.fibre,
    );
    await record('Build Woven Cabin');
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
  await discover('Preparing Fibre');
  await buildFibeShed();
  // one shed holds ten batches of fibre before the Treatments upgrade
  expect(campCapacity(await camp(page)).fibre).toBe(60);
  await page
    .getByRole('button', { name: 'Inspect Fibre Shed', exact: true })
    .click();
  await expect(
    page.getByRole('region', { name: 'Building details' }),
  ).toContainText('Fibre capacity');
  await page.keyboard.press('Escape');
  await discover('Weaving');
  await discover('Fibre Treatments');
  // a Fibre Shed keeps fibre longer and fills faster once treated
  expect(campCapacity(await camp(page)).fibre).toBeCloseTo(60 * 1.5);
  // a full batch pays wood up front and costs no food
  const before = await camp(page);
  await openView(page, 'Industry');
  await industryArea(page, 'Goods');
  await page
    .getByRole('button', { name: 'Prepare 10 Fibre', exact: true })
    .click();
  expect((await camp(page)).resources.wood).toBe(before.resources.wood - 4);
  await expect(
    page.getByRole('region', { name: 'Fibre weaving' }),
  ).toContainText('remaining');
  await record('Fibre batch started');
  // removing every spare hand pauses the paid job; saved time must not progress it
  await exhaustFreeHands();
  const paused = await camp(page);
  await page.clock.runFor(30_000);
  expect((await camp(page)).fibre).toEqual(paused.fibre);
  await openView(page, 'Industry');
  await industryArea(page, 'Goods');
  await expect(
    page.getByRole('region', { name: 'Fibre weaving' }),
  ).toContainText('Paused');
  // a single free hand resumes the batch; it completes and credits once
  await releaseHands();
  await until((c) => !c.fibre);
  expect((await camp(page)).resources.fibre).toBe(10);
  expect(
    (await camp(page)).history!.filter(
      (e) => e.message === 'Prepared 10 Fibre.',
    ),
  ).toHaveLength(1);
  await record('First batch completed');
  // a Woven Cabin spends that fibre stock to fund extra housing
  await buildWovenCabin();
  const reloadState = await camp(page);
  await page.reload();
  expect(await camp(page)).toEqual(reloadState);
  // no offline progress while the page is hidden
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(120_000);
  const frozen = await camp(page);
  expect(await camp(page)).toEqual(frozen);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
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
    .getByRole('region', { name: 'Fibre weaving' })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'output/fibre/output-desktop.png' });
  mkdirSync('output/fibre', { recursive: true });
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
    'output/fibre/observations.json',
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
