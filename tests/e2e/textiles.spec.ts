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
  campHousing,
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
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect(await camp(page)).toEqual(human);
}
test('a village gathers, spins, weaves and learns the complete textile branch through actual paid work', async ({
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
    population: 12,
  };
  human.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 2,
    'human.wood_camp': 1,
    'human.stone_camp': 1,
    'human.meeting_hall': 1,
  };
  human.workers = {
    foraging: 4,
    woodcutting: 1,
    stoneworking: 0,
    farming: 0,
    observing: 1,
    studying: 2,
  };
  human.discoveries = Object.fromEntries(
    discoveries.filter((d) => d.branch !== 'Textiles').map((d) => [d.id, true]),
  );
  human.settlementProgress = {
    revealedDiscoveries: {},
    populationPeak: 12,
    villageEstablished: true,
  };
  human.tutorial.dismissed = true;
  await start(page, human);
  const biology = (await snapshot(page)).economy;
  const records: {
    action: string;
    time: number;
    fibre: number;
    yarn: number;
    cloth: number;
  }[] = [];
  const record = async (action: string) => {
    const c = await camp(page);
    records.push({
      action,
      time: c.simulationSeconds,
      fibre: c.resources.fibre ?? 0,
      yarn: c.resources.yarn ?? 0,
      cloth: c.resources.cloth ?? 0,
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
  async function build(
    id:
      | 'human.spinning_hut'
      | 'human.loom'
      | 'human.field_shelter'
      | 'human.pack_workshop',
    name: string,
  ) {
    const before = await camp(page),
      cost = campBuildingCost(before, id);
    await page
      .getByRole('button', { name: `Build ${name}`, exact: true })
      .click();
    const after = await camp(page);
    expect(after.buildings[id]).toBe((before.buildings[id] ?? 0) + 1);
    expect(after.resources.wood).toBe(before.resources.wood - cost.wood);
    expect(after.resources.cloth ?? 0).toBe(
      (before.resources.cloth ?? 0) - cost.cloth,
    );
    expect(after.workers).toEqual(before.workers);
    await record(`Build ${name}`);
  }
  async function spin() {
    await until((c) => (c.resources.fibre ?? 0) >= 8);
    const before = await camp(page);
    await page
      .getByRole('button', { name: 'Spin 4 Yarn', exact: true })
      .click();
    expect((await camp(page)).resources.fibre).toBe(
      before.resources.fibre! - 8,
    );
  }
  async function weave() {
    const before = await camp(page);
    await page
      .getByRole('button', { name: 'Weave 4 Cloth', exact: true })
      .click();
    expect((await camp(page)).resources.yarn).toBe(before.resources.yarn! - 4);
    await until((c) => !c.textileWork);
    await record('Weave 4 Cloth');
  }
  await discover('Fibre Processing');
  const resources = page.getByRole('complementary', {
    name: 'Settlement resources',
  });
  await expect(
    resources.getByText('Fibre', { exact: true }).locator('..'),
  ).toContainText('+0.4/s');
  await discover('Hand Spinning');
  await build('human.spinning_hut', 'Spinning Hut');
  await build('human.spinning_hut', 'Spinning Hut');
  const spinners = page
    .getByRole('button', { name: 'Increase Spinners', exact: true })
    .locator('..');
  await expect(spinners).toContainText('0/2');
  await page
    .getByRole('button', { name: 'Increase Spinners', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Increase Spinners', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Increase Spinners', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: /^Discover Loom Weaving/ }),
  ).toHaveCount(0);
  await spin();
  await page.clock.runFor(5000);
  const paid = await camp(page);
  expect(paid.textileWork!.workLeft).toBe(20);
  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Textile production' }),
  ).toContainText('Materials paid');
  expect(await camp(page)).toEqual(paid);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(120000);
  expect(await camp(page)).toEqual(paid);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page
    .getByRole('button', { name: 'Decrease Spinners', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Decrease Spinners', exact: true })
    .click();
  const paused = await camp(page);
  await page.clock.runFor(10000);
  expect((await camp(page)).textileWork).toEqual(paused.textileWork);
  await expect(
    page.getByRole('region', { name: 'Textile production' }),
  ).toContainText('Paused');
  await page
    .getByRole('button', { name: 'Increase Spinners', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Increase Spinners', exact: true })
    .click();
  await until((c) => !c.textileWork);
  expect((await camp(page)).produced.yarn).toBe(4);
  await record('First Yarn batch');
  await discover('Loom Weaving');
  await discover('Spindle Whorls');
  await build('human.loom', 'Loom');
  await build('human.loom', 'Loom');
  await page
    .getByRole('button', { name: 'Increase Weavers', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Increase Weavers', exact: true })
    .click();
  await weave();
  expect((await camp(page)).produced.cloth).toBe(4);
  await discover('Loom Weights');
  await spin();
  expect((await camp(page)).textileWork!.workLeft).toBe(20);
  await until((c) => !c.textileWork);
  await weave();
  await discover('Tailoring');
  const housing = campHousing(await camp(page));
  await build('human.field_shelter', 'Field Shelter');
  expect(campHousing(await camp(page))).toBe(housing + 4);
  await spin();
  await until((c) => !c.textileWork);
  await weave();
  await discover('Pack Making');
  const previous = campSupply(await camp(page));
  await build('human.pack_workshop', 'Pack Workshop');
  expect(campSupply(await camp(page)).wood).toBeCloseTo(previous.wood * 1.05);
  const finished = await camp(page);
  expect(finished.produced.yarn).toBe(12);
  expect(finished.produced.cloth).toBe(12);
  expect(finished.resources.cloth).toBe(0);
  expect(Object.keys(finished.discoveryRecord!)).toHaveLength(7);
  expect(finished.workers).toEqual({
    ...human.workers,
    spinning: 2,
    weaving: 2,
  });
  await page.getByLabel('Textile batch', { exact: true }).selectOption('5');
  await until((c) => (c.resources.fibre ?? 0) >= 40);
  const beforeBulk = await camp(page);
  await page.getByRole('button', { name: 'Spin 20 Yarn', exact: true }).click();
  expect((await camp(page)).resources.fibre).toBe(
    beforeBulk.resources.fibre! - 40,
  );
  expect((await camp(page)).textileWork).toMatchObject({
    kind: 'spinning',
    output: 20,
    inputPaid: 40,
    workLeft: 100,
  });
  mkdirSync('output/textile-chain', { recursive: true });
  await page
    .getByRole('button', { name: 'Inspect Pack Workshop', exact: true })
    .click();
  await expect(
    page.getByRole('region', { name: 'Building details' }),
  ).toContainText('5%');
  await page.screenshot({
    path: 'output/textile-chain/production-desktop.png',
  });
  await page.keyboard.press('Escape');
  const final = await camp(page),
    download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human).toEqual(final);
  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Textile production' }),
  ).toContainText('Materials paid');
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
    'output/textile-chain/observations.json',
    await format(
      JSON.stringify({
        records,
        final,
        note: 'Disposable mature-village checkpoint; no claim of owner enjoyment or fresh-start timing.',
      }),
      { parser: 'json' },
    ),
  );
});
test('saved excess textile workers, future roles, over-cap fibre and paid work survive narrow-screen load and invalid imports', async ({
  page,
}) => {
  const human = createHumanCamp();
  human.housing = 12;
  human.resources = { ...human.resources, population: 10, fibre: 80, yarn: 4 };
  human.buildings = {
    'human.shelter': 3,
    'human.hearth': 1,
    'human.workshop': 1,
    'human.spinning_hut': 1,
    'human.loom': 1,
  };
  human.discoveries = {
    'human.fibre_processing': true,
    'human.hand_spinning': true,
    'human.loom_weaving': true,
  };
  human.workers = {
    ...human.workers,
    observing: 1,
    studying: 1,
    spinning: 2,
    weaving: 1,
  };
  Object.assign(human.workers, { future_role: 1 });
  human.textileWork = {
    version: 1,
    kind: 'spinning',
    batches: 1,
    output: 4,
    workLeft: 30,
    inputPaid: 8,
  };
  human.tutorial.dismissed = true;
  await start(page, human);
  await expect(
    page.getByText('Saved assignments above job capacity are retained.', {
      exact: false,
    }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Decrease Spinners', exact: true })
    .click();
  expect((await camp(page)).workers.spinning).toBe(1);
  await page.getByText('Other saved assignments', { exact: true }).click();
  await page
    .getByRole('button', { name: 'Release future_role', exact: true })
    .click();
  expect((await camp(page)).workers).toMatchObject({
    future_role: 0,
    spinning: 1,
  });
  await page.clock.runFor(5000);
  const before = await camp(page);
  expect(before.textileWork!.workLeft).toBe(25);
  expect(before.resources.fibre).toBe(80);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page
    .getByRole('region', { name: 'Textile production' })
    .scrollIntoViewIfNeeded();
  mkdirSync('output/textile-chain', { recursive: true });
  await page.screenshot({
    path: 'output/textile-chain/legacy-workers-phone.png',
  });
  const invalid = await snapshot(page);
  invalid.campaign.human.textileWork.inputPaid = 0;
  await page.locator('input[type=file]').setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(invalid)),
  });
  await expect(page.getByText(/Import failed.*invalid/i)).toBeVisible();
  expect(await camp(page)).toEqual(before);
  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Textile production' }),
  ).toContainText('Materials paid');
  expect(await camp(page)).toEqual(before);
});
