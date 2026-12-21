import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import {
  createHumanCamp,
  newCampaign,
  type HumanCamp,
} from '../../src/engine/campaign';
import { discoveries } from '../../src/content/settlement';
import { createCampaignSave } from '../../src/engine/save';
import { initialEconomyState } from '../../src/engine/economy';
import { openView } from './settlementTabs';
const key = 'emergence/economy/v1';
test('publish books, equip a university and choose labs or production', async ({
  page,
}) => {
  const human = createHumanCamp();
  human.resources = {
    ...human.resources,
    population: 10,
    food: 100,
    wood: 300,
    stone: 300,
    knowledge: 900,
    bricks: 20,
    parts: 8,
    steel: 6,
    lumber: 12,
  };
  human.buildings = {
    'human.shelter': 3,
    'human.archive': 6,
    'human.instrument_works': 1,
    'human.storeyard': 3,
    'human.meeting_hall': 1,
    'human.hearth': 2,
    'human.stone_camp': 1,
    'human.workshop': 1,
    'human.farm': 1,
    'human.steam_engine': 1,
  };
  human.workers = {
    foraging: 2,
    farming: 2,
    woodcutting: 1,
    stoneworking: 1,
    studying: 1,
    observing: 1,
  };
  human.housing = 18;
  human.settlementProgress = {
    populationPeak: 10,
    villageEstablished: true,
    revealedDiscoveries: {},
  };
  human.discoveries = Object.fromEntries(
    discoveries
      .filter((d) => d.branch !== 'Education')
      .map((d) => [d.id, true]),
  );
  const save = createCampaignSave(initialEconomyState, {
    ...newCampaign(),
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
  const camp = async (): Promise<HumanCamp> =>
    page.evaluate((k) => {
      dispatchEvent(new Event('pagehide'));
      return JSON.parse(localStorage.getItem(k)!).campaign.human;
    }, key);
  const click = async (name: string | RegExp) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 3500 });
  const learn = async (name: string) => {
    await openView(page, 'Research');
    await click('Discover ' + name);
  };
  const build = async (name: string) => {
    await openView(page, 'City');
    await click('Build ' + name);
  };

  await openView(page, 'Research');
  await click(/^Find Library/);
  await page.clock.runFor(50);
  await click('Build Library');
  await learn('Papermaking');
  await build('Paper Mill');
  await openView(page, 'Industry');
  await click('Paper');
  await click(/^Make 12 Paper/);
  await page.clock.runFor(13000);
  await build('School');
  await learn('Printing');
  await build('Printing Press');
  await learn('Higher Learning');
  await openView(page, 'Industry');
  await click('Paper');
  await click(/^Make 12 Paper/);
  await click('Books');
  await click('Queue 4 Books');
  await page.clock.runFor(15000);
  await page.reload();
  await page.clock.runFor(16000);
  expect((await camp()).resources.books).toBe(4);
  await build('University');
  await learn('Engineering');
  await learn('Mathematics');
  await learn('Natural Science');
  await learn('Peer Review');
  await openView(page, 'Industry');
  for (const [product, target] of [
    ['Paper', '24'],
    ['Books', '12'],
    ['Instruments', '4'],
  ] as const) {
    await click(product);
    const panel = page.getByRole('region', { name: 'Manufacturing' });
    await panel.getByText('Auto · ' + product, { exact: true }).click();
    await panel.getByRole('spinbutton').fill(target);
    await click('Enable auto');
    await panel.getByText('Auto · ' + product, { exact: true }).click();
  }
  await page.clock.runFor(160000);
  await build('Scientific Society');
  await learn('Experimental Methods');
  await build('Laboratory');
  await learn('Computational Modelling');
  await expect(page.locator('.campus')).toContainText('Study +35%');
  await page.getByText('Fields of study · 3/5').click();
  await expect(page.locator('.campus')).toContainText('Natural Science');
  mkdirSync('output/education', { recursive: true });
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 850 });
    await openView(page, 'Research');
    await page
      .locator('.campus')
      .screenshot({ path: 'output/education/campus-' + width + '.png' });
    await openView(page, 'Industry');
    const panel = page.getByRole('region', { name: 'Manufacturing' });
    const group = panel.getByText('Manage 3 targets');
    await group.click();
    await expect(
      panel.getByRole('button', { name: 'Stop automatic Instruments' }),
    ).toBeVisible();
    await group.click();
    await panel.evaluate((el) =>
      el.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    await panel.screenshot({
      path: 'output/education/workshop-' + width + '.png',
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.clock.runFor(26000);
  await build('Calibration Bench');
  expect((await camp()).buildings['human.calibration_bench']).toBe(1);
});
