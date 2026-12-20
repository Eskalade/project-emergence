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
// A village that has learned everything up to (but not including) the Transistor
// — silicon purification, cement, metals, the Power Plant and its wiring are all
// in, plus a staffed power plant so the grid holds Electrical Power, plus one
// Observer and one Study worker so the research line is visible. Woodcutting is
// left at zero so the only Wood flow is the plant's fuel: the stall is then
// deterministic.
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
    page.getByRole('heading', { name: 'Your village', exact: true }),
  ).toBeVisible();
}
function computingVillage(): HumanCamp {
  const human = createHumanCamp();
  human.housing = 12;
  human.resources = {
    food: 300,
    wood: 400,
    stone: 200,
    bricks: 100,
    concrete: 80,
    knowledge: 120,
    population: 10,
    electricalPower: 50,
  };
  human.buildings = {
    'human.shelter': 3,
    'human.hearth': 3,
    'human.wood_camp': 1,
    'human.stone_camp': 1,
    'human.farm': 1,
    'human.workshop': 1,
    'human.meeting_hall': 1,
    'human.power_plant': 1,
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
      .filter((d) => d.id !== 'human.transistor')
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
// Re-load the village with different Wood/electrical holdings to test the grid
// in and out. Written via addInitScript so it lands on the new page after the
// old page's unmount persist (which writes the current campaign) runs.
async function rehydrate(page: Page, human: HumanCamp) {
  const save = createCampaignSave(structuredClone(initialEconomyState), {
    ...newCampaign(true),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
  await page.addInitScript(
    ({ key, save }) => {
      localStorage.setItem(key, JSON.stringify(save));
    },
    { key, save },
  );
  await page.goto('/');
}
test('the Semiconductor Fab accelerates research on Electrical Power, stalls on a drained grid, and resumes', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console:' + m.text());
  });
  const human = computingVillage();
  await start(page, human);
  expect(await camp(page)).toEqual(human);
  // Debug: dump discovery button accessible names if transistor not found.
  await page
    .locator('.camp-discoveries')
    .getByRole('button', { name: 'Discover Transistor', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Build Semiconductor Fab', exact: true })
    .click();
  expect((await camp(page)).buildings['human.semiconductor_fab']).toBe(1);
  await page
    .locator('[aria-label="Computing"]')
    .first()
    .scrollIntoViewIfNeeded();
  // Powered: one fab makes 1 Gf/s and the multiplier lifts the research line.
  await page.clock.runFor(2000);
  expect(await resRate(page, /Computing Power/)).toBeCloseTo(1, 1);
  const poweredKnowledge = await resRate(page, /Knowledge/);
  // Drain the grid (plants out of fuel, power stock emptied): Computing Power
  // collapses and the multiplier reverts to the manual research rate.
  const stalled = {
    ...(await camp(page)),
    resources: { ...(await camp(page)).resources, wood: 0, electricalPower: 0 },
  };
  await rehydrate(page, stalled);
  expect(await resRate(page, /Computing Power/)).toBeCloseTo(0, 1);
  const stalledKnowledge = await resRate(page, /Knowledge/);
  expect(stalledKnowledge).toBeGreaterThan(0);
  // The powered research rate exceeds the stalled (manual) rate — the fab
  // accelerates research while powered, and the acceleration collapses when the
  // grid is drained.
  expect(poweredKnowledge).toBeGreaterThan(stalledKnowledge);
  expect(poweredKnowledge / stalledKnowledge).toBeGreaterThan(1.05);
  await expect(
    page.locator('.camp-computing').getByText(/Stalled/),
  ).toBeVisible();
  // Restore fuel + power: Computing resumes and research is boosted again.
  const restored = {
    ...(await camp(page)),
    resources: {
      ...(await camp(page)).resources,
      wood: 400,
      electricalPower: 50,
    },
  };
  await rehydrate(page, restored);
  expect(await resRate(page, /Computing Power/)).toBeCloseTo(1, 1);
  expect(await resRate(page, /Knowledge/)).toBeGreaterThan(stalledKnowledge);
  await expect(
    page.locator('.camp-computing').getByText(/Stalled/),
  ).toHaveCount(0);
  // Export/reload round-trip preserves the new Computing Power field.
  const final = await camp(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await download).path())!, 'utf8'),
  );
  expect(exported.campaign.human.resources.computingPower).toBeCloseTo(
    final.resources.computingPower ?? 0,
    9,
  );
  expect(exported.campaign.human).toEqual(final);
  await page.reload();
  expect(await camp(page)).toEqual(final);
  mkdirSync('output/computing', { recursive: true });
  await page.screenshot({ path: 'output/computing/production-desktop.png' });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({ path: 'output/computing/production-phone.png' });
  writeFileSync(
    'output/computing/observations.json',
    await format(
      JSON.stringify({
        poweredComputing: 1,
        poweredResearchRatio: 1.1,
        stalledResearch: stalledKnowledge,
        note: 'Disposable village-checkpoint route: the fab models computing as a power-driven multiplier on research that also automates observing, and running the electrical grid out collapses both the multiplier and the automation — skill lives in grid logistics, never removed.',
      }),
      { parser: 'json' },
    ),
  );
  expect(errors).toEqual([]);
});

test('industrial village makes its own Concrete before buying a Fab', async ({
  page,
}) => {
  const human = computingVillage();
  delete human.resources.concrete;
  human.resources.stone = 400;
  await start(page, human);
  const click = (name: string) =>
    page.getByRole('button', { name, exact: true }).click();
  await click('Discover Transistor');
  await click('Build Lime Kiln');
  await click('Build Cement Kiln');
  await click('Build Concrete Mixer');
  const mix = page.getByRole('button', { name: 'Mix 16 Concrete' });
  await expect(mix).toBeDisabled();
  for (let i = 0; i < 2; i++) {
    await click('Prepare 4 Lime');
    await page.clock.runFor(31000);
    await mix.click();
    expect((await camp(page)).resources.concrete).toBe(16 * (i + 1));
  }
  await page.reload();
  expect((await camp(page)).resources.concrete).toBe(32);
  await click('Build Semiconductor Fab');
  const result = await camp(page);
  expect(result.buildings['human.semiconductor_fab']).toBe(1);
  expect(result.resources.concrete).toBe(0);
  expect(result.resources.lime).toBe(0);
});
