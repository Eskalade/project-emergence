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
const evidence = process.env.EMERGENCE_PLAYTEST_OUTPUT ?? 'output/s4';
async function snapshot(page: Page) {
  return page.evaluate((key) => {
    dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(key)!);
  }, key);
}
const camp = async (page: Page): Promise<HumanCamp> =>
  (await snapshot(page)).campaign.human;
async function upload(page: Page, value: unknown) {
  await page.locator('input[type=file]').setInputFiles({
    name: 'campaign.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(value)),
  });
}
async function start(page: Page, human?: HumanCamp) {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.goto('/');
  await expect(page.locator('.structure-action').first()).toBeVisible();
  if (human) {
    await upload(
      page,
      createCampaignSave(
        structuredClone(initialEconomyState),
        {
          ...newCampaign(true),
          activeChapter: 'human',
          originsComplete: true,
          human,
        },
        1,
      ),
    );
    await expect(
      page.getByRole('heading', { name: 'Human camp', exact: true }),
    ).toBeVisible();
  }
}
for (const route of ['food-housing', 'wood-knowledge'] as const) {
  test(`fresh ${route} route reaches a saved village through player purchases and assignments`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await start(page);
    await page
      .getByRole('button', { name: 'Build Membrane', exact: true })
      .click();
    await page.clock.runFor(6500);
    await page
      .getByRole('button', { name: 'Build Metabolism', exact: true })
      .click();
    await page.clock.runFor(65000);
    await page
      .getByRole('button', { name: 'Build Colony', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Continue to humanity', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Human camp', exact: true }),
    ).toBeVisible();
    const biology = (await snapshot(page)).economy;
    const openingVisibleWords = (await page.locator('body').innerText())
      .trim()
      .split(/\s+/).length;
    const records: {
      action: string;
      seconds: number;
      prompt: string | null;
    }[] = [];
    async function log(action: string) {
      const guide = page.getByRole('complementary', {
        name: 'Tutorial',
        exact: true,
      });
      records.push({
        action,
        seconds: (await camp(page)).simulationSeconds,
        prompt: (await guide.count())
          ? await guide.locator('p').first().innerText()
          : null,
      });
    }
    async function until(
      predicate: (state: HumanCamp) => boolean,
      maxSeconds = 400,
    ) {
      for (let waited = 0; waited <= maxSeconds; waited += 5) {
        if (predicate(await camp(page))) return;
        await page.clock.runFor(5000);
      }
      throw new Error(`Route stalled: ${JSON.stringify(await camp(page))}`);
    }
    async function build(name: string) {
      const button = page.getByRole('button', {
        name: new RegExp(`^Build ${name}(?::|$)`),
      });
      for (
        let i = 0;
        i < 80 && (await button.getAttribute('aria-disabled')) === 'true';
        i++
      )
        await page.clock.runFor(5000);
      await expect(button).toHaveAttribute('aria-disabled', 'false');
      await button.click();
      await log(`Build ${name}`);
    }
    async function discover(name: string) {
      const button = page.getByRole('button', {
        name: new RegExp(`^Discover ${name}(?::|$)`),
      });
      await expect(button).toBeVisible();
      for (
        let i = 0;
        i < 80 && (await button.getAttribute('aria-disabled')) === 'true';
        i++
      )
        await page.clock.runFor(5000);
      await expect(button).toHaveAttribute('aria-disabled', 'false');
      await button.click();
      await log(`Discover ${name}`);
    }
    async function worker(
      name: string,
      direction: 'Increase' | 'Decrease',
      count = 1,
    ) {
      for (let i = 0; i < count; i++)
        await page
          .getByRole('button', { name: `${direction} ${name}`, exact: true })
          .click();
      await log(`${direction} ${name} ×${count}`);
    }
    if (route === 'food-housing') {
      await worker('Foragers', 'Increase');
      await worker('Woodcutters', 'Increase', 2);
    } else await worker('Woodcutters', 'Increase', 3);
    await build('Shelter');
    if (route === 'food-housing') await build('Shelter');
    else await build('Wood Camp');
    await build('Hearth');
    await worker('Woodcutters', 'Decrease');
    await worker('Observer', 'Increase');
    await expect(
      page.getByRole('button', { name: 'Increase Observer', exact: true }),
    ).toBeDisabled();
    await expect(
      page.getByRole('button', {
        name: 'Discover Stoneworking: Not affordable',
        exact: true,
      }),
    ).toHaveCSS('color', 'rgb(255, 153, 153)');
    const pause = await camp(page);
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Human camp', exact: true }),
    ).toBeVisible();
    expect(await camp(page)).toEqual(pause);
    await discover('Stoneworking');
    await build('Stone Camp');
    await until((c) => c.resources.population >= 7);
    await worker('Stoneworkers', 'Increase');
    if (route === 'wood-knowledge') {
      await until((c) => c.resources.population >= 8);
      await worker('Stoneworkers', 'Increase');
      await until((c) => c.produced.stone >= 8);
      await discover('Toolmaking');
      await build('Workshop');
      // Purchasing moves the one-off button; hover can legitimately inspect a
      // different building. Inspect/pin the owned Workshop deliberately.
      await page
        .getByRole('button', { name: 'Build Shelter', exact: true })
        .hover();
      await page
        .locator('.camp-built > summary')
        .filter({ hasText: /^Built/ })
        .click();
      await page
        .getByRole('button', { name: 'Inspect Workshop', exact: true })
        .click();
      const completed = page.getByRole('region', { name: 'Building details' });
      await expect(
        completed.getByRole('button', { name: 'Built', exact: true }),
      ).toBeDisabled();
      await expect(
        completed.getByRole('heading', { name: 'Workshop', exact: true }),
      ).toBeVisible();
      await expect(completed).not.toContainText(/\d+ wood/);
      await page.keyboard.press('Escape');
      await worker('Woodcutters', 'Decrease');
      await worker('Study', 'Increase');
    }
    if (route === 'wood-knowledge') {
      mkdirSync(evidence, { recursive: true });
      await page.screenshot({
        path: `${evidence}/discoveries-desktop.png`,
        fullPage: true,
      });
    }
    await discover('Cultivation');
    await build('Farm');
    const beforeFood = (await camp(page)).workers.foraging;
    await worker('Foragers', 'Decrease');
    await worker('Farmers', 'Increase');
    expect((await camp(page)).workers.foraging).toBe(beforeFood - 1);
    if (route === 'food-housing') {
      await discover('Food Storage');
      await build('Granary');
      const resources = page.getByRole('complementary', {
        name: 'Settlement resources',
      });
      await resources.getByText('Food', { exact: true }).click();
      await expect(resources).toContainText('Storage 300');
      await resources.getByText('Food', { exact: true }).click();
    }
    await until((c) => c.resources.population >= 8);
    await discover('Cooperation');
    await build('Meeting Hall');
    await expect(
      page.getByRole('heading', { name: 'Your village', exact: true }),
    ).toBeVisible();
    const village = await camp(page);
    expect(village.settlementProgress?.villageEstablished).toBe(true);
    expect(
      village.history?.filter((e) => e.message === 'Village established.'),
    ).toHaveLength(1);
    expect(village.discoveries['human.cooperation']).toBe(true);
    expect(
      village.buildings[
        route === 'food-housing' ? 'human.workshop' : 'human.granary'
      ],
    ).toBeUndefined();
    expect(
      Object.values(village.workers).reduce((a, b) => a + b, 0),
    ).toBeLessThanOrEqual(village.resources.population);
    expect((await snapshot(page)).economy).toEqual(biology);
    const downloadPromise = page.waitForEvent('download');
    await page
      .getByRole('button', { name: 'Export save', exact: true })
      .click();
    const exported = JSON.parse(
      readFileSync((await (await downloadPromise).path())!, 'utf8'),
    );
    expect(exported.campaign.human).toEqual(village);
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Your village', exact: true }),
    ).toBeVisible();
    expect(await camp(page)).toEqual(village);
    await upload(page, exported);
    expect(await camp(page)).toEqual(village);
    await page
      .getByRole('button', { name: 'Inspect Farm', exact: true })
      .click();
    await expect(
      page.getByRole('region', { name: 'Building details' }),
    ).toContainText('21 wood');
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    mkdirSync(evidence, { recursive: true });
    await page.screenshot({
      path: `${evidence}/${route}-phone.png`,
      fullPage: true,
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({
      path: `${evidence}/${route}-village.png`,
      fullPage: true,
    });
    writeFileSync(
      `${evidence}/${route}-observations.json`,
      await format(
        JSON.stringify({
          route,
          originSeconds: 71.5,
          humanSeconds: village.simulationSeconds,
          records,
          openingVisibleWords,
          maximumActionGapSeconds: records.reduce(
            (max, entry, i) =>
              Math.max(max, entry.seconds - (records[i - 1]?.seconds ?? 0)),
            0,
          ),
          resources: village.resources,
          workers: village.workers,
          buildings: village.buildings,
          discoveries: village.discoveries,
          pageErrors: errors,
          note: 'Disposable scripted playthrough with accelerated active time; not a human pace or enjoyment measurement.',
        }),
        { parser: 'json' },
      ),
    );
    expect(errors).toEqual([]);
  });
}

test('saved specialist assignments, future holdings and malformed-progress import protection survive S4', async ({
  page,
}) => {
  const initial = createHumanCamp();
  initial.workers = { ...initial.workers, observing: 2 };
  initial.resources = { ...initial.resources, stone: 400, knowledge: 200 };
  initial.buildings = {
    'human.shelter': 1,
    'human.hearth': 1,
    'saved.future': 2,
  };
  initial.housing = 8;
  initial.discoveries['saved.future'] = true;
  await start(page, initial);
  expect(await camp(page)).toEqual(initial);
  await expect(
    page.getByText('Saved assignments above job capacity', { exact: false }),
  ).toBeVisible();
  await page.clock.runFor(1000);
  const before = await snapshot(page);
  expect(before.campaign.human.resources).toMatchObject({
    stone: 400,
    knowledge: 200,
  });
  expect(before.campaign.human.workers.observing).toBe(2);
  expect(before.campaign.human.buildings['saved.future']).toBe(2);
  await upload(page, {
    ...before,
    campaign: {
      ...before.campaign,
      human: {
        ...before.campaign.human,
        settlementProgress: { villageEstablished: 'yes' },
      },
    },
  });
  await expect(page.getByRole('status')).toContainText(
    /Import failed.*invalid/i,
  );
  expect((await snapshot(page)).campaign.human).toEqual(before.campaign.human);
  await page
    .getByRole('button', { name: 'Decrease Observer', exact: true })
    .click();
  expect((await camp(page)).workers.observing).toBe(1);
  const preserved = await camp(page);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect(await camp(page)).toEqual(preserved);
});

test('touch discovery inspection shows costs without spending and requires the explicit research button', async ({
  page,
}) => {
  const initial = createHumanCamp();
  initial.buildings = { 'human.shelter': 1, 'human.hearth': 1 };
  initial.housing = 8;
  initial.resources.knowledge = 3;
  await start(page, initial);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      query === '(pointer: coarse)'
        ? ({ ...original(query), matches: true } as MediaQueryList)
        : original(query);
  });
  await page.setViewportSize({ width: 320, height: 844 });
  await page
    .getByRole('button', { name: 'Discover Stoneworking', exact: true })
    .click();
  const detail = page.getByRole('region', { name: 'Discovery details' });
  await expect(detail).toContainText('3 Knowledge');
  expect((await camp(page)).resources.knowledge).toBe(3);
  expect((await camp(page)).discoveries['human.stoneworking']).toBeUndefined();
  await detail
    .getByRole('button', { name: 'Discover Stoneworking', exact: true })
    .click();
  expect((await camp(page)).resources.knowledge).toBe(0);
  expect((await camp(page)).discoveries['human.stoneworking']).toBe(true);
  await expect(
    page.getByRole('button', { name: 'Build Stone Camp', exact: true }),
  ).toBeVisible();
  // Chromium can release focus when the just-used research button disables.
  // Escape must still close the inspector when focus has returned to the body.
  await page.evaluate(() =>
    (document.activeElement as HTMLElement | null)?.blur(),
  );
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe(
    'BODY',
  );
  await page.keyboard.press('Escape');
  await expect(detail).toHaveCount(0);
});

test('specialist production, arrival progress and discovery reveals pause while hidden and imports reset elapsed time', async ({
  page,
}) => {
  const initial = createHumanCamp();
  initial.buildings = {
    'human.shelter': 1,
    'human.hearth': 1,
    'human.workshop': 1,
  };
  initial.housing = 8;
  initial.workers.observing = 1;
  initial.workers.studying = 1;
  await start(page, initial);
  await page.clock.runFor(1499);
  const before = await camp(page);
  expect(before.resources.knowledge).toBeCloseTo(0.3);
  expect(
    before.settlementProgress?.revealedDiscoveries['human.stoneworking'],
  ).toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(600000);
  expect(await camp(page)).toEqual(before);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(1000);
  const resumed = await camp(page);
  // Visibility resets the elapsed boundary at1499ms. The next scheduled
  // callbacks cover751ms, so three full steps run; hidden time pays nothing.
  expect(resumed.resources.knowledge - before.resources.knowledge).toBeCloseTo(
    0.18,
  );
  expect(resumed.arrivalProgressMs - before.arrivalProgressMs).toBe(750);
  await page.clock.runFor(1000);
  const after = await camp(page);
  expect(after.resources.knowledge - resumed.resources.knowledge).toBeCloseTo(
    0.24,
  );
  expect(after.arrivalProgressMs - resumed.arrivalProgressMs).toBe(1000);
  const exported = await snapshot(page);
  exported.timestamp = 1;
  await upload(page, exported);
  expect(await camp(page)).toEqual(after);
  await page.clock.runFor(1000);
  expect(
    (await camp(page)).resources.knowledge - after.resources.knowledge,
  ).toBeCloseTo(0.24);
});
