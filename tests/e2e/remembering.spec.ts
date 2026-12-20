import { openView } from './settlementTabs';
import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { format } from 'prettier';
import {
  createHumanCamp,
  newCampaign,
  type HumanCamp,
} from '../../src/engine/campaign';
import { discoveries, type DiscoveryId } from '../../src/content/settlement';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave } from '../../src/engine/save';
import {
  campCapacity,
  campSupply,
  campBuildingCost,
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
const routes: Record<string, DiscoveryId[]> = {
  'tools-food': [
    'human.flint_flaking',
    'human.seed_selection',
    'human.cordage',
    'human.hafted_tools',
    'human.timber_joinery',
    'human.oral_tradition',
    'human.apprenticeship',
    'human.tallying',
    'human.baskets',
    'human.shared_measures',
    'human.clay_preparation',
    'human.controlled_firing',
    'human.pottery',
    'human.irrigation',
    'human.written_records',
  ],
  'records-containers': [
    'human.oral_tradition',
    'human.tallying',
    'human.clay_preparation',
    'human.controlled_firing',
    'human.pottery',
    'human.written_records',
    'human.cordage',
    'human.baskets',
    'human.shared_measures',
    'human.seed_selection',
    'human.irrigation',
    'human.flint_flaking',
    'human.hafted_tools',
    'human.apprenticeship',
    'human.timber_joinery',
  ],
};
for (const [route, order] of Object.entries(routes)) {
  test(`${route} village grows beyond three buildings and buys every new technique through the UI`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const human = createHumanCamp();
    human.housing = 12;
    human.resources = {
      food: 120,
      wood: 100,
      stone: 80,
      knowledge: 50,
      population: 10,
    };
    human.buildings = {
      'human.shelter': 3,
      'human.hearth': 3,
      'human.wood_camp': 1,
      'human.stone_camp': 1,
      'human.farm': 2,
      'human.granary': 1,
      'human.workshop': 1,
      'human.meeting_hall': 1,
    };
    human.workers = {
      foraging: 1,
      farming: 2,
      woodcutting: 1,
      stoneworking: 1,
      observing: 2,
      studying: 1,
    };
    human.discoveries = Object.fromEntries(
      discoveries.filter((d) => !d.village).map((d) => [d.id, true]),
    );
    human.settlementProgress = {
      revealedDiscoveries: {},
      populationPeak: 10,
      villageEstablished: true,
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
      page.getByRole('heading', { name: 'Village', exact: true }),
    ).toBeVisible();
    expect(await camp(page)).toEqual(human);
    await expect(page.getByText(/How we learned/)).toHaveCount(0);
    const records: {
      action: string;
      seconds: number;
      knowledge: number;
      foodNet: number;
    }[] = [];
    const record = async (action: string) => {
      const c = await camp(page);
      records.push({
        action,
        seconds: c.simulationSeconds,
        knowledge: c.resources.knowledge,
        foodNet: campSupply(c).foodNet,
      });
    };
    async function waitFor(predicate: (c: HumanCamp) => boolean) {
      for (let i = 0; i < 120; i++) {
        if (predicate(await camp(page))) return;
        await page.clock.runFor(5000);
      }
      throw new Error(`Stalled ${JSON.stringify(await camp(page))}`);
    }
    async function build(
      id:
        | 'human.hearth'
        | 'human.workshop'
        | 'human.granary'
        | 'human.wood_camp'
        | 'human.storeyard'
        | 'human.archive',
      name: string,
    ) {
      await waitFor((c) => {
        const cost = campBuildingCost(c, id);
        return c.resources.wood >= cost.wood && c.resources.stone >= cost.stone;
      });
      const before = await camp(page),
        cost = campBuildingCost(before, id);
      await openView(page, 'City');
      await page
        .getByRole('button', { name: `Build ${name}`, exact: true })
        .click();
      const next = await camp(page);
      expect(next.buildings[id]).toBe((before.buildings[id] ?? 0) + 1);
      expect(next.resources.wood).toBe(before.resources.wood - cost.wood);
      expect(next.workers).toEqual(before.workers);
      await record(`Build ${name}`);
    }
    await build('human.storeyard', 'Storeyard');
    expect(campCapacity(await camp(page)).wood).toBe(160);
    await build('human.hearth', 'Hearth');
    expect((await camp(page)).buildings['human.hearth']).toBe(4);
    await build('human.workshop', 'Workshop');
    await openView(page, 'People');
    await page
      .getByRole('button', { name: 'Increase Study', exact: true })
      .click();
    await record('Assign second Study worker');
    for (const id of order) {
      const tech = discoveries.find((d) => d.id === id)!;
      await waitFor((c) => c.resources.knowledge >= tech.knowledge);
      const before = await camp(page);
      await openView(page, 'Research');
      await page
        .locator('.camp-discoveries')
        .getByRole('button', { name: `Discover ${tech.name}`, exact: true })
        .click();
      const next = await camp(page);
      expect(next.resources.knowledge).toBe(
        before.resources.knowledge - tech.knowledge,
      );
      expect(next.discoveryRecord![id]!.time).toBe(before.simulationSeconds);
      expect(next.discoveryRecord![id]!.population).toBe(
        before.resources.population,
      );
      await record(`Discover ${tech.name}`);
      if (id === 'human.tallying') await build('human.archive', 'Archive');
    }
    const completed = await camp(page);
    expect(Object.keys(completed.discoveryRecord!)).toHaveLength(15);
    expect(completed.discoveryRecord!['human.stoneworking']).toBeUndefined();
    await openView(page, 'City');
    await page
      .getByRole('button', { name: 'Inspect Hearth', exact: true })
      .click();
    await expect(
      page.getByRole('button', { name: 'Build one Hearth', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Building details' }),
    ).toContainText('0.24 Knowledge/s');
    for (const [name, effect] of [
      ['Shelter', '+4 housing'],
      ['Granary', '+360 Food storage'],
      ['Workshop', '0.3 Knowledge/s'],
    ]) {
      await page
        .getByRole('button', { name: `Inspect ${name}`, exact: true })
        .click();
      await expect(
        page.getByRole('region', { name: 'Building details' }),
      ).toContainText(effect!);
    }
    await page.keyboard.press('Escape');
    await openView(page, 'Research');
    await page.getByText('How we learned · 15', { exact: true }).click();
    await expect(
      page.getByRole('group', { name: 'Learning history' }),
    ).toContainText('Flint Flaking');
    const downloadPromise = page.waitForEvent('download');
    await page
      .getByRole('button', { name: 'Export save', exact: true })
      .click();
    const exported = JSON.parse(
      readFileSync((await (await downloadPromise).path())!, 'utf8'),
    );
    expect(exported.campaign.human).toEqual(completed);
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Village', exact: true }),
    ).toBeVisible();
    expect(await camp(page)).toEqual(completed);
    await openView(page, 'Research');
    await page
      .locator('.camp-built > summary')
      .filter({ hasText: /^Discovered/ })
      .click();
    await page
      .getByRole('button', { name: 'Inspect Pottery Vessels', exact: true })
      .click();
    const inspector = page.getByRole('region', { name: 'Discovery details' });
    await inspector.getByText('Science note', { exact: true }).click();
    await expect(inspector).toContainText('hunter-gatherers before farming');
    await expect(inspector).toContainText('When we learned:');
    mkdirSync('output/remembering-village', { recursive: true });
    await page.screenshot({
      path: `output/remembering-village/${route}-desktop.png`,
      fullPage: true,
    });
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    await page.screenshot({
      path: `output/remembering-village/${route}-phone.png`,
      fullPage: true,
    });
    expect(errors).toEqual([]);
    writeFileSync(
      `output/remembering-village/${route}.json`,
      await format(JSON.stringify({ route, records, final: completed }), {
        parser: 'json',
      }),
    );
  });
}
