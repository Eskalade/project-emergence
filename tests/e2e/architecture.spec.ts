import { openView } from './settlementTabs';
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
  createHumanCamp,
  newCampaign,
  type HumanCamp,
} from '../../src/engine/campaign';
import { discoveries } from '../../src/content/settlement';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave } from '../../src/engine/save';
import { campCapacity } from '../../src/engine/settlement';
const key = 'emergence/economy/v1';
// The architecture spine climbs one historical rung at a time from Arches.
const SPINE = [
  'human.timber_trusses',
  'human.vault',
  'human.dome',
  'human.flying_buttress',
  'human.ribbed_vault',
] as const;
async function start(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  const human = createHumanCamp();
  human.housing = 20;
  human.resources = {
    food: 200,
    wood: 500,
    stone: 500,
    bricks: 60,
    knowledge: 400,
    population: 10,
  };
  human.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.workshop': 2,
    'human.stone_camp': 1,
  };
  human.workers = {
    foraging: 2,
    woodcutting: 0,
    stoneworking: 0,
    farming: 0,
    observing: 1,
    studying: 0,
  };
  // Everything but the spine, Bonded Brickwork and Limecrete, so Masonry, the
  // Library and Arches are known and the first rung (Timber Trusses) needs only
  // Arches — no need to run the whole brick-firing chain through the UI.
  human.discoveries = Object.fromEntries(
    discoveries
      .filter(
        (d) =>
          !SPINE.includes(d.id as (typeof SPINE)[number]) &&
          d.id !== 'human.bonded_brickwork' &&
          d.id !== 'human.limecrete',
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
}
async function snapshot(page: Page) {
  return page.evaluate((k) => {
    dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(k)!);
  }, key);
}
const camp = async (page: Page): Promise<HumanCamp> =>
  (await snapshot(page)).campaign.human;
async function discover(page: Page, name: string) {
  await openView(page, 'Research');
  await page
    .locator('.camp-discoveries')
    .getByRole('button', { name: `Discover ${name}`, exact: true })
    .click();
}
async function build(page: Page, name: string) {
  const before = await camp(page);
  await openView(page, 'City');
  await page
    .getByRole('button', { name: `Build ${name}`, exact: true })
    .click();
  const after = await camp(page);
  const id = name === 'Brick House' ? 'human.brick_house' : 'human.library';
  expect(after.buildings[id]).toBe((before.buildings[id] ?? 0) + 1);
  return before;
}
test('the architecture spine — trusses, vaults, domes and buttresses', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page);

  // A Brick House starts at its base six housing (Bonded Brickwork is off).
  await build(page, 'Brick House');
  const housingBase = (await camp(page)).housing;

  // Each rung widens the column-free space, so the house houses more people.
  const rungDelta = async (name: string, expectAdd: number) => {
    const before = (await camp(page)).housing;
    await discover(page, name);
    expect((await camp(page)).housing).toBe(before + expectAdd);
  };
  await rungDelta('Timber Trusses', 1);
  await rungDelta('Barrel Vaults', 1);
  await rungDelta('Domes', 1);

  // The Library is up before the deepest spans, so its Knowledge baseline
  // excludes the flying-buttress and ribbed-vault pay-offs.
  await build(page, 'Library');
  const capBefore = campCapacity(await camp(page)).knowledge;

  // Flying buttresses throw roof thrust out, raising the house and the library.
  await rungDelta('Flying Buttresses', 1);
  expect(campCapacity(await camp(page)).knowledge).toBe(capBefore + 100);

  // Ribbed vaults are the capstone: the biggest housing and Knowledge gains.
  await rungDelta('Ribbed Vaults', 2);
  expect(campCapacity(await camp(page)).knowledge).toBe(capBefore + 250);

  // The discovered rungs, houses and library survive a full reload and export.
  const rebuilt = await camp(page);
  await page.reload();
  expect(await camp(page)).toEqual(rebuilt);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  for (const id of SPINE)
    expect(exported.campaign.human.discoveries[id]).toBe(true);
  expect(exported.campaign.human.buildings['human.brick_house']).toBe(1);
  expect(exported.campaign.human.buildings['human.library']).toBe(1);
  expect(housingBase).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});
