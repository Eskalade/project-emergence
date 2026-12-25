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
import {
  advanceCamp,
  sendCaravan,
  startManufacturing,
  setStockRule,
} from '../../src/engine/settlement';
for (const width of [320, 1440])
  test(
    'River League earns and spends one lesson ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      let c = createHumanCamp();
      c.buildings = {
        'human.trading_post': 2,
        'human.market': 1,
        'human.river_dock': 1,
        'human.freight_cart': 1,
        'human.steelworks': 1,
        'human.meeting_hall': 1,
        'human.hearth': 1,
      };
      c.settlementProgress = {
        populationPeak: 6,
        villageEstablished: true,
        revealedDiscoveries: {},
      };
      for (const id of [
        'pack_trains',
        'market_days',
        'river_navigation',
        'steelmaking',
        'shared_measures',
        'oral_tradition',
        'apprenticeship',
        'written_records',
      ])
        c.discoveries['human.' + id] = true;
      c.produced.parts = 8;
      for (const partner of ['ridge', 'forest', 'forge'] as const) {
        Object.assign(c.resources, { food: 120, lumber: 30, stone: 60 });
        c = sendCaravan(c, 2, partner, 'barge');
        expect(c.barge).toBeDefined();
        c = advanceCamp(
          c,
          c.barge!.remainingMs - (partner === 'forge' ? 1000 : 0),
        );
      }
      await start(page, c);
      const summary = page.locator('.chronicle > summary');
      await expect(summary).toContainText('River League');
      await summary.click();
      const panel = page.locator('.heritage');
      await panel.locator(':scope > summary').click();
      await expect(panel).toContainText('1/12');
      await page.clock.runFor(2000);
      await expect(panel).toContainText('2/12');
      await panel.getByRole('button', { name: /Follow Foundry/ }).click();
      await expect(summary).toContainText('human crews');
      await panel.screenshot({ path: 'output/heritage/' + width + '.png' });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      const t = page.getByRole('region', { name: 'Settlement traditions' });
      await t.getByRole('button', { name: /Teaching circles/ }).click();
      await t.getByRole('checkbox').check();
      const before = await camp(page);
      await t.getByRole('button', { name: /Closed furnaces/ }).click();
      expect((await camp(page)).resources.knowledge).toBe(
        before.resources.knowledge,
      );
      await page.reload();
      await expect(summary).toContainText('Closed furnaces');
      expect((await camp(page)).heritage).toMatchObject({
        spent: 1,
        pinned: 'industrial',
      });
    },
  );
for (const width of [320, 1440])
  test(
    'apply experience and remember the shared wait ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      let c = createHumanCamp();
      c.settlementProgress = {
        populationPeak: 6,
        villageEstablished: true,
        revealedDiscoveries: {},
      };
      c.buildings = {
        'human.trading_post': 2,
        'human.market': 1,
        'human.river_dock': 1,
        'human.meeting_hall': 1,
      };
      for (const id of [
        'pack_trains',
        'market_days',
        'river_navigation',
        'written_records',
      ])
        c.discoveries['human.' + id] = true;
      Object.assign(c.resources, { food: 120, stone: 100 });
      c = advanceCamp(sendCaravan(c, 2, 'forest', 'barge'), 36000);
      c.resources.stone = 100;
      await start(page, sendCaravan(c, 2, 'forest', 'barge'));
      const summary = page.locator('.chronicle > summary');
      await expect(summary).toContainText('Council ready');
      await summary.click();
      const panel = page.getByRole('region', { name: 'Council decisions' });
      await panel.screenshot({ path: 'output/counsel/' + width + '.png' });
      if (width === 320) {
        await panel.getByRole('button', { name: /Use & repeat/ }).click();
        await expect(
          panel.getByRole('button', { name: 'Stop repeating' }),
        ).toBeVisible();
        await expect(summary).toContainText('×1');
      } else await panel.getByRole('button', { name: /River pilots/ }).click();
      await expect(panel).toContainText('Next decision');
      const saved = await camp(page);
      expect(saved.barge?.remainingMs).toBe(20000);
      expect(saved.heritage?.decision?.gain).toBe(16);
      await page.reload();
      await expect(summary).toContainText('Council 90s');
      await page.clock.runFor(2000);
      await expect(summary).toContainText('Council 88s');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    },
  );

for (const width of [320, 1440])
  test('redirect a river repeat to woodland ' + width, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 900 });
    let c = createHumanCamp();
    c.settlementProgress = {
      populationPeak: 6,
      villageEstablished: true,
      revealedDiscoveries: {},
    };
    c.buildings = {
      'human.trading_post': 2,
      'human.market': 1,
      'human.river_dock': 1,
      'human.meeting_hall': 1,
      'human.wood_camp': 1,
    };
    for (const id of [
      'pack_trains',
      'market_days',
      'river_navigation',
      'written_records',
      'coppicing',
    ])
      c.discoveries['human.' + id] = true;
    Object.assign(c.resources, { food: 120, stone: 100 });
    c.woodland = {
      version: 1,
      harvest: 1,
      woodGained: 20,
      workLeft: 0,
      stored: true,
      regrowLeft: 12,
    };
    c = advanceCamp(sendCaravan(c, 2, 'forest', 'barge'), 36000);
    c.resources.stone = 100;
    c.woodland = {
      version: 1,
      harvest: 25,
      woodGained: 500,
      workLeft: 0,
      stored: true,
      regrowLeft: 500,
    };
    await start(page, sendCaravan(c, 2, 'forest', 'barge'));
    const summary = page.locator('.chronicle > summary');
    await expect(summary).toContainText('Council ready');
    await summary.click();
    const panel = page.getByRole('region', { name: 'Council decisions' });
    await panel
      .getByRole('button', { name: /Use & repeat Kiln Woods/ })
      .click();
    const before = await camp(page);
    if (width === 1440) {
      await panel.getByText('Change next repeat').click();
      await panel.getByRole('button', { name: /Queue Seed bank/ }).click();
      await expect(summary).toContainText('Seed bank queued');
      expect((await camp(page)).heritage?.decision).toEqual(
        before.heritage?.decision,
      );
    } else {
      await summary.click();
      await page.clock.runFor(136000);
      await expect(summary).toContainText('Kiln Woods idle');
      await summary.click();
      await expect(panel).toContainText('No voyage');
      await panel.screenshot({ path: 'output/retarget/idle.png' });
      await panel
        .getByRole('button', { name: /Switch repeat to Woodland/ })
        .click();
      await expect(summary).toContainText('Seed bank ×1');
      expect((await camp(page)).heritage?.decision?.practice).toBe('grove');
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await panel.getByRole('button', { name: 'Stop repeating' }).click();
    await expect(summary).not.toContainText('Seed bank');
  });

for (const [width, target] of [
  [320, 30],
  [1440, 20],
] as const)
  test('Council checks booster demand at ' + width, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 900 });
    let c = createHumanCamp();
    c.settlementProgress = {
      populationPeak: 6,
      villageEstablished: true,
      revealedDiscoveries: {},
    };
    c.buildings = {
      'human.meeting_hall': 1,
      'human.rocket_works': 1,
      'human.storeyard': 5,
    };
    for (const id of ['written_records', 'rocketry', 'production_planning'])
      c.discoveries['human.' + id] = true;
    Object.assign(c.resources, { food: 120, steel: 30, motors: 10, parts: 20 });
    c = advanceCamp(startManufacturing(c, 'boosters', 5, false), 90000);
    c = startManufacturing(c, 'boosters', 5, false);
    await start(
      page,
      setStockRule(c, { product: 'boosters', target, reserve: false }),
    );
    const summary = page.locator('.chronicle > summary');
    await expect(summary).toContainText('Council ready');
    await summary.click();
    const panel = page.getByRole('region', { name: 'Council decisions' });
    await panel.getByRole('button', { name: /Use & repeat Boosters/ }).click();
    await summary.click();
    await page.clock.runFor(134000);
    await expect(summary).not.toContainText('idle');
    await page.clock.runFor(3000);
    if (target === 30) {
      await expect(summary).toContainText('Boosters idle');
      await summary.click();
      await expect(panel).toContainText('More steel needed');
      await panel.screenshot({ path: 'output/cadence/blocked.png' });
    } else {
      await page.clock.runFor(120000);
      await expect(summary).toContainText('Boosters ×1');
      await expect(summary).not.toContainText('idle');
    }
    expect((await camp(page)).resources.boosters).toBe(20);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
