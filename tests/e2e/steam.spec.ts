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
// A village that has learned everything up to (but not including) the Steam
// Engine: one staffed Wood Camp so the power-boosted Woodcutting line is
// visible, plus spare hands so food stays in surplus (fulfillment = 1).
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
    wood: 200,
    stone: 200,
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
    woodcutting: 2,
    stoneworking: 1,
    farming: 2,
    observing: 1,
    studying: 1,
  };
  human.discoveries = Object.fromEntries(
    discoveries
      .filter((d) => d.id !== 'human.steam_engine')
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
test('the Steam Engine powers and automates Woodcutting, stalls on fuel, and resumes when refuelled', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const human = village();
  await start(page, human);
  expect(await camp(page)).toEqual(human);
  // Research the Industrial node, then build the engine from the list.
  await openView(page, 'Research');
  await page
    .locator('.camp-discoveries')
    .getByRole('button', { name: 'Discover Steam Engine', exact: true })
    .click();
  await openView(page, 'City');
  await page
    .getByRole('button', { name: 'Build Steam Engine', exact: true })
    .click();
  expect((await camp(page)).buildings['human.steam_engine']).toBe(1);
  await openView(page, 'Industry');
  await industryArea(page, 'Power');
  await page
    .getByText(/Mechanical Power/)
    .first()
    .scrollIntoViewIfNeeded();
  // Fueled: one engine makes 1 Mk/s and the multiplier lifts the Wood line.
  await page.clock.runFor(2000);
  expect(await resRate(page, /Mechanical Power/)).toBeCloseTo(1, 1);
  // (2 woodcutters × 0.75 + 1 engine × 0.4) × 1.1 multiplier − 0.1 fuel = 1.99/s.
  // 0.75 is the staffed Wood Camp yield: improved 0.4 × cordage 1.25 × iron
  // tools 1.2 × crucible steel 1.25.
  expect(await resRate(page, /^Wood/)).toBeCloseTo(1.99, 2);
  // Cut the fuel: Power collapses to 0, the multiplier reverts, and the engine
  // reports a stall instead of dropping silently.
  const stalled = {
    ...(await camp(page)),
    resources: { ...(await camp(page)).resources, wood: 0 },
  };
  await rehydrate(page, stalled);
  await openView(page, 'Industry');
  await industryArea(page, 'Power');
  // Checked on first paint: with Wood at zero the engine stalls and the manual
  // Woodcutters have not yet regenerated stock above zero (which is what would
  // otherwise immediately re-fuel and resume the engine).
  expect(await resRate(page, /Mechanical Power/)).toBeCloseTo(0, 1);
  // Manual only, ×1 multiplier, no engine, no fuel drain: 2 × 0.75 = 1.5/s.
  expect(await resRate(page, /^Wood/)).toBeCloseTo(1.5, 2);
  await expect(page.getByText(/Stalled/)).toBeVisible();
  // Refuel: Power and the multiplier return, the stall clears.
  const restored = {
    ...(await camp(page)),
    resources: { ...(await camp(page)).resources, wood: 200 },
  };
  await rehydrate(page, restored);
  await openView(page, 'Industry');
  await industryArea(page, 'Power');
  // Checked on first paint too: refuelling resumes the engine (power and the
  // multiplier return) and the stall clears. Asserting immediately keeps the
  // snapshot deterministic for the export/reload round-trip below.
  expect(await resRate(page, /Mechanical Power/)).toBeCloseTo(1, 1);
  expect(await resRate(page, /^Wood/)).toBeCloseTo(1.99, 2);
  await expect(page.getByText(/Stalled/)).toHaveCount(0);
  // Export/reload round-trip preserves the new Mechanical Power field.
  const final = await camp(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human).toEqual(final);
  await page.reload();
  expect(await camp(page)).toEqual(final);
  mkdirSync('output/steam-power', { recursive: true });
  await page.screenshot({ path: 'output/steam-power/production-desktop.png' });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({ path: 'output/steam-power/production-phone.png' });
  writeFileSync(
    'output/steam-power/observations.json',
    await format(
      JSON.stringify({
        fueledPower: 1,
        fueledWood: 1.99,
        stalledWood: 1.5,
        note: 'Disposable village-checkpoint route: automation transfers the Woodcutting decision to fuel logistics, never removing it.',
      }),
      { parser: 'json' },
    ),
  );
  expect(errors).toEqual([]);
});
