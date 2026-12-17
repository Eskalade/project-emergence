import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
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

// A settlement with foraging muted and no buildings so the leaning season is the
// only candidate that can spawn, and nothing else disturbs the resource counters.
function leanCamp(overrides: Partial<HumanCamp> = {}): HumanCamp {
  const human = createHumanCamp();
  human.resources = {
    food: 10,
    wood: 40,
    stone: 40,
    knowledge: 0,
    population: 1,
  };
  human.workers = {
    foraging: 0,
    woodcutting: 0,
    stoneworking: 0,
    farming: 0,
    observing: 0,
    studying: 0,
  };
  human.buildings = {};
  human.discoveries = {};
  human.settlementProgress = {
    villageEstablished: true,
    populationPeak: 1,
    revealedDiscoveries: {},
  };
  human.worldEvents = {
    version: 1,
    rng: 1234,
    untilMs: 250,
    last: null,
    sequence: 1,
    pending: { id: 'human.leaning_season', sequence: 1 },
    resolved: {},
    delayed: null,
  };
  human.tutorial.dismissed = true;
  return { ...human, ...overrides };
}

// A settled village that leans on farming: one farmer cannot feed eight people,
// so the irrigation project (a once-only material investment that unlocks a
// permanent farming capability) is the only candidate that can spawn, and
// ample wood and stone keep it affordable while nothing else disturbs counters.
function irrigationCamp(overrides: Partial<HumanCamp> = {}): HumanCamp {
  const human = createHumanCamp();
  human.resources = {
    food: 200,
    wood: 200,
    stone: 200,
    knowledge: 0,
    population: 8,
  };
  human.housing = 8;
  human.workers = {
    foraging: 0,
    woodcutting: 0,
    stoneworking: 0,
    farming: 1,
    observing: 0,
    studying: 0,
  };
  human.buildings = { 'human.farm': 1 };
  human.discoveries = {};
  human.settlementProgress = {
    villageEstablished: true,
    populationPeak: 8,
    revealedDiscoveries: {},
  };
  human.worldEvents = {
    version: 1,
    rng: 1234,
    untilMs: 250,
    last: null,
    sequence: 1,
    pending: { id: 'human.irrigation_project', sequence: 1 },
    resolved: {},
    delayed: null,
  };
  human.tutorial.dismissed = true;
  return { ...human, ...overrides };
}

async function enter(page: Page, human: HumanCamp) {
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

const drainAt = (human: HumanCamp) =>
  human.worldEvents!.delayed!.at ?? Number.POSITIVE_INFINITY;

test('a village harvests a leaning season richly, schedules the drain, and round-trips the save', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const records: { action: string; time: number; food: number }[] = [];
  const record = async (action: string) => {
    const c = await camp(page);
    records.push({ action, time: c.simulationSeconds, food: c.resources.food });
  };
  await enter(page, leanCamp());

  const opportunity = page.getByRole('region', {
    name: 'Settlement opportunity',
  });
  await expect(opportunity).toBeVisible();
  await expect(opportunity).toContainText('A leaning season');
  await expect(opportunity).toContainText('take now, or let the land recover.');
  // Both choices expose their immediate trade and the delayed ecological line.
  await expect(opportunity).toContainText('Harvest richly now');
  await expect(opportunity).toContainText('Rotate the grounds');
  await expect(opportunity).toContainText('delayed -12 food');
  await expect(opportunity).toContainText('delayed +18 food');
  await record('leaning season offered');

  const before = await camp(page);
  // Capture the decision screen while the opportunity panel is still visible.
  mkdirSync('output/camp-events', { recursive: true });
  await page
    .getByRole('region', { name: 'Settlement opportunity' })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'output/camp-events/decision-desktop.png' });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page
      .getByRole('region', { name: 'Settlement opportunity' })
      .scrollIntoViewIfNeeded();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({ path: 'output/camp-events/decision-phone.png' });

  // Choose to harvest richly: an immediate gain plus a scheduled ecological drain.
  await page
    .getByRole('button', { name: 'Harvest richly now', exact: true })
    .click();
  const after = await camp(page);
  expect(after.resources.food).toBe(before.resources.food + 24);
  expect(after.worldEvents!.pending).toBeNull();
  expect(after.worldEvents!.delayed).toEqual({
    at: before.simulationSeconds * 1000 + 90000,
    event: 'human.leaning_season',
    gain: { food: -12 },
  });
  expect(after.history!.at(-1)!.message).toContain('Harvest richly now');
  expect(after.history!.at(-1)!.message).toContain('delayed -12 food');
  // The panel closes once the choice is made.
  await expect(opportunity).not.toBeVisible();
  await record('harvest richly chosen');

  const finalState = await camp(page);
  // Export and re-import the save without changing the camp.
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human).toEqual(finalState);
  await page.reload();
  expect(await camp(page)).toEqual(finalState);
  await page.locator('input[type=file]').setInputFiles({
    name: 'campaign.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(exported)),
  });
  expect(await camp(page)).toEqual(finalState);
  expect(errors).toEqual([]);
  writeFileSync(
    'output/camp-events/observations.json',
    await format(
      JSON.stringify({
        records,
        final: finalState,
        note: 'Disposable village-checkpoint route, not a human enjoyment measurement.',
      }),
      { parser: 'json' },
    ),
  );
});

test('a scheduled lean drain holds while the camp is hidden, then lands on its own clock', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enter(page, leanCamp());
  await expect(
    page.getByRole('region', { name: 'Settlement opportunity' }),
  ).toBeVisible();

  await page
    .getByRole('button', { name: 'Harvest richly now', exact: true })
    .click();
  const scheduled = await camp(page);
  expect(scheduled.worldEvents!.delayed).not.toBeNull();
  const dueAt = drainAt(scheduled);

  // Hidden time pays no catch-up progress, so the scheduled drain is held.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const frozen = await camp(page);
  await page.clock.runFor(180000);
  const stillHeld = await camp(page);
  expect(stillHeld).toEqual(frozen);
  expect(stillHeld.worldEvents!.delayed).toEqual(
    scheduled.worldEvents!.delayed,
  );

  // Reveal: once the simulation reaches the due moment, the drain lands alone.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(90000);
  const landed = await camp(page);
  expect(landed.worldEvents!.delayed).toBeNull();
  expect(landed.history!.at(-1)!.message).toContain('A leaning season');
  expect(landed.history!.at(-1)!.message).toContain('-12 food');
  expect(landed.simulationSeconds).toBeGreaterThanOrEqual(
    Math.floor(dueAt / 1000),
  );
  expect(errors).toEqual([]);
});

test('a village rotates the grounds, spending food for wood and stone and a future rebound', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enter(page, leanCamp());
  await expect(
    page.getByRole('region', { name: 'Settlement opportunity' }),
  ).toBeVisible();

  const before = await camp(page);
  await page
    .getByRole('button', { name: 'Rotate the grounds', exact: true })
    .click();
  const after = await camp(page);
  expect(after.resources.food).toBe(before.resources.food - 6);
  expect(after.resources.wood).toBe(before.resources.wood + 10);
  expect(after.resources.stone).toBe(before.resources.stone + 6);
  expect(after.worldEvents!.pending).toBeNull();
  expect(after.worldEvents!.delayed).toEqual({
    at: before.simulationSeconds * 1000 + 90000,
    event: 'human.leaning_season',
    gain: { food: 18 },
  });
  expect(after.history!.at(-1)!.message).toContain('Rotate the grounds');
  expect(after.history!.at(-1)!.message).toContain('delayed +18 food');
  expect(errors).toEqual([]);
});

test('a village can decline a leaning season with no change', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enter(page, leanCamp());
  await expect(
    page.getByRole('region', { name: 'Settlement opportunity' }),
  ).toBeVisible();

  const before = await camp(page);
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  const after = await camp(page);
  expect(after.resources).toEqual(before.resources);
  expect(after.worldEvents!.pending).toBeNull();
  expect(after.worldEvents!.delayed).toBeNull();
  expect(after.history!.at(-1)!.message).toContain('declined');
  expect(errors).toEqual([]);
});

test('a village opens irrigation channels, schedules the unlock, and round-trips the save', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const records: {
    action: string;
    time: number;
    wood: number;
    stone: number;
  }[] = [];
  const record = async (action: string) => {
    const c = await camp(page);
    records.push({
      action,
      time: c.simulationSeconds,
      wood: c.resources.wood,
      stone: c.resources.stone,
    });
  };
  await enter(page, irrigationCamp());

  const opportunity = page.getByRole('region', {
    name: 'Settlement opportunity',
  });
  await expect(opportunity).toBeVisible();
  await expect(opportunity).toContainText('Open irrigation channels');
  await expect(opportunity).toContainText('Open the channels');
  await expect(opportunity).toContainText('40 wood');
  await expect(opportunity).toContainText('32 stone');
  await expect(opportunity).toContainText('unlocks Irrigation');
  await record('irrigation project offered');

  const before = await camp(page);
  await page
    .getByRole('button', { name: 'Open the channels', exact: true })
    .click();
  const after = await camp(page);
  expect(after.resources.wood).toBe(before.resources.wood - 40);
  expect(after.resources.stone).toBe(before.resources.stone - 32);
  expect(after.worldEvents!.pending).toBeNull();
  expect(after.worldEvents!.delayed).toEqual({
    at: before.simulationSeconds * 1000 + 80000,
    event: 'human.irrigation_project',
    gain: {},
    grant: 'irrigation',
  });
  expect(after.history!.at(-1)!.message).toContain('Open the channels');
  expect(after.history!.at(-1)!.message).toContain('Spent 40 wood, 32 stone');
  expect(after.history!.at(-1)!.message).toContain('unlocks Irrigation');
  // The panel closes once the choice is made.
  await expect(opportunity).not.toBeVisible();
  await record('channels opened');

  const finalState = await camp(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human).toEqual(finalState);
  await page.reload();
  expect(await camp(page)).toEqual(finalState);
  await page.locator('input[type=file]').setInputFiles({
    name: 'campaign.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(exported)),
  });
  expect(await camp(page)).toEqual(finalState);
  expect(errors).toEqual([]);
  writeFileSync(
    'output/camp-events/irrigation.json',
    await format(JSON.stringify({ records, final: finalState }), {
      parser: 'json',
    }),
  );
});

test('a scheduled irrigation unlock holds while the camp is hidden, then lands on its own clock', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enter(page, irrigationCamp());
  await expect(
    page.getByRole('region', { name: 'Settlement opportunity' }),
  ).toBeVisible();

  await page
    .getByRole('button', { name: 'Open the channels', exact: true })
    .click();
  const scheduled = await camp(page);
  expect(scheduled.worldEvents!.delayed).not.toBeNull();
  const dueAt = scheduled.worldEvents!.delayed!.at;

  // Hidden time pays no catch-up progress, so the scheduled unlock is held.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const frozen = await camp(page);
  await page.clock.runFor(180000);
  const stillHeld = await camp(page);
  expect(stillHeld).toEqual(frozen);
  expect(stillHeld.worldEvents!.delayed).toEqual(
    scheduled.worldEvents!.delayed,
  );

  // Reveal: once the simulation reaches the due moment, the capability unlocks
  // alone, independent of any next opportunity.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(90000);
  const unlocked = await camp(page);
  expect(unlocked.worldEvents!.delayed).toBeNull();
  expect(unlocked.settlementProgress!.irrigation).toBe(true);
  expect(unlocked.history!.at(-1)!.message).toContain(
    'Open irrigation channels: Irrigation unlocked',
  );
  expect(unlocked.simulationSeconds).toBeGreaterThanOrEqual(
    Math.floor(dueAt / 1000),
  );
  expect(errors).toEqual([]);
});

test('a village can decline the irrigation channels with no change', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enter(page, irrigationCamp());
  await expect(
    page.getByRole('region', { name: 'Settlement opportunity' }),
  ).toBeVisible();

  const before = await camp(page);
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  const after = await camp(page);
  expect(after.resources).toEqual(before.resources);
  expect(after.worldEvents!.pending).toBeNull();
  expect(after.worldEvents!.delayed).toBeNull();
  expect(after.history!.at(-1)!.message).toContain('declined');
  expect(errors).toEqual([]);
});
