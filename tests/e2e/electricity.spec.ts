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
  (
    await page.evaluate((k) => {
      dispatchEvent(new Event('pagehide'));
      return JSON.parse(localStorage.getItem(k)!);
    }, key)
  ).campaign.human;
// A village that has learned everything up to (but not including) the Power
// Plant — steel, cement and copper wiring are all already in — plus one staffed
// quarry so the power-boosted Stone line is visible. Woodcutting is left at zero
// so the only Wood flow is the plant's fuel: the stall is then deterministic.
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
function village(): HumanCamp {
  const human = createHumanCamp();
  human.housing = 12;
  human.resources = {
    food: 300,
    wood: 400,
    stone: 200,
    bricks: 100,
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
  human.workers = {
    foraging: 2,
    woodcutting: 0,
    stoneworking: 1,
    farming: 2,
    observing: 1,
    studying: 1,
  };
  human.discoveries = Object.fromEntries(
    discoveries
      .filter((d) => d.id !== 'human.power_plant')
      .map((d) => [d.id, true]),
  );
  human.settlementProgress = {
    villageEstablished: true,
    populationPeak: 10,
    revealedDiscoveries: {},
  };
  human.tutorial.dismissed = true;
  return human;
}
// The live net rate on the resource dashboard; the small text is "+N.NN/s" or
// "0.00/s", so parse the signed number at display precision.
async function resRate(page: Page, label: RegExp): Promise<number> {
  const small = page
    .locator('.settlement-resources li')
    .filter({ hasText: label })
    .locator('small');
  await expect(small).toBeVisible();
  const text = (await small.innerText()).trim();
  const m = text.match(/([-+]?\d+(?:\.\d+)?)\/s/);
  return m ? parseFloat(m[1]!.replace('+', '')) : Number.NaN;
}
// Re-load the village with a different Wood holding to test fuel in and out.
async function rehydrate(page: Page, human: HumanCamp) {
  const save = createCampaignSave(structuredClone(initialEconomyState), {
    ...newCampaign(true),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
  // Written via addInitScript so it lands on the new page *after* the old page's
  // unmount persist (which writes the current campaign) runs — a plain
  // localStorage write before reload() would be clobbered by that persist.
  await page.addInitScript(
    ({ key, save }) => {
      localStorage.setItem(key, JSON.stringify(save));
    },
    { key, save },
  );
  await page.goto('/');
}
test('the Power Plant multiplies quarrying on Electrical Power, stalls on fuel, and resumes when refuelled', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const human = village();
  await start(page, human);
  expect(await camp(page)).toEqual(human);
  // Research the Industrial node, then build the plant from the list.
  await openView(page, 'Research');
  await page
    .locator('.camp-discoveries')
    .getByRole('button', { name: 'Discover Power Plant', exact: true })
    .click();
  await openView(page, 'City');
  await page
    .getByRole('button', { name: 'Build Power Plant', exact: true })
    .click();
  expect((await camp(page)).buildings['human.power_plant']).toBe(1);
  await openView(page, 'Industry');
  await industryArea(page, 'Power');
  await page
    .getByRole('heading', { name: 'Electricity', exact: true })
    .first()
    .scrollIntoViewIfNeeded();
  // Fueled: one plant makes 1 Ek/s and the multiplier lifts the Stone line.
  // Quarry is 0.16 × hafted 2 × copper 1.1 × bronze 1.5 × lead-bronze 1.25 ×
  // iron 1.5 × carbon 1.2 = 1.188/s; ×1.1 power = 1.3068/s.
  await page.clock.runFor(2000);
  expect(await resRate(page, /Electrical Power/)).toBeCloseTo(1, 1);
  expect(await resRate(page, /^Stone/)).toBeCloseTo(1.31, 2);
  // Cut the fuel: Power collapses to 0 and the multiplier reverts to the manual
  // quarry rate (no Woodcutters here regenerate Wood, so this is stable, not a
  // first-paint race).
  const stalled = {
    ...(await camp(page)),
    resources: { ...(await camp(page)).resources, wood: 0 },
  };
  await rehydrate(page, stalled);
  await openView(page, 'Industry');
  await industryArea(page, 'Power');
  expect(await resRate(page, /Electrical Power/)).toBeCloseTo(0, 1);
  expect(await resRate(page, /^Stone/)).toBeCloseTo(1.19, 2);
  await expect(page.getByText(/Stalled/)).toBeVisible();
  // Refuel: Power and the multiplier return, the stall clears.
  const restored = {
    ...(await camp(page)),
    resources: { ...(await camp(page)).resources, wood: 400 },
  };
  await rehydrate(page, restored);
  await openView(page, 'Industry');
  await industryArea(page, 'Power');
  expect(await resRate(page, /Electrical Power/)).toBeCloseTo(1, 1);
  expect(await resRate(page, /^Stone/)).toBeCloseTo(1.31, 2);
  await expect(page.getByText(/Stalled/)).toHaveCount(0);
  // Export/reload round-trip preserves the new Electrical Power field.
  const final = await camp(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human.resources.electricalPower).toBeCloseTo(
    final.resources.electricalPower ?? 0,
    9,
  );
  expect(exported.campaign.human).toEqual(final);
  await page.reload();
  expect(await camp(page)).toEqual(final);
  mkdirSync('output/electricity', { recursive: true });
  await page.screenshot({ path: 'output/electricity/production-desktop.png' });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({ path: 'output/electricity/production-phone.png' });
  writeFileSync(
    'output/electricity/observations.json',
    await format(
      JSON.stringify({
        fueledPower: 1,
        fueledStone: 1.3068,
        stalledStone: 1.188,
        note: 'Disposable village-checkpoint route: power carries the era’s multiplier, and running the fuel out collapses it — skill lives in fuel logistics, never removed.',
      }),
      { parser: 'json' },
    ),
  );
  expect(errors).toEqual([]);
});
