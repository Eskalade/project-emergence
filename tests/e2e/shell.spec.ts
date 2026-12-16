import { openLegacy } from './legacy';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('renders the economy shell and the full civilisation scope without console errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openLegacy(page);

  await expect(page).toHaveTitle('Project Emergence');

  // The playable economy is the default view.
  await expect(
    page.getByRole('heading', { name: 'The colony economy', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Resources', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Structures', exact: true }),
  ).toBeVisible();

  // The era scope is confirmed on the Overview tab.
  await page.getByRole('button', { name: 'Overview' }).click();
  await expect(page.locator('#era-h')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Civilisation', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Space', exact: true }),
  ).toBeVisible();

  expect(errors).toEqual([]);
});

test('navigates all tabs with keyboard-accessible controls', async ({
  page,
}) => {
  await openLegacy(page);

  // The Economy tab is the default and is marked current.
  await expect(
    page.getByRole('button', { name: 'Structures' }),
  ).toHaveAttribute('aria-current', 'page');

  // Activate the Overview tab by keyboard only.
  const overview = page.getByRole('button', { name: 'Overview' });
  await overview.focus();
  await page.keyboard.press('Enter');
  await expect(overview).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#era-h')).toBeVisible();

  await page.getByRole('button', { name: 'Policies', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Policies', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Upgrades', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Upgrades', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(page.locator('#era-h')).toBeVisible();
});

test('allocates population and buys a structure', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openLegacy(page);

  // Growth starts at zero; the player can assign individuals to it.
  const growthRow = page.getByText('Growth', { exact: true }).locator('..');
  const growthValue = growthRow.locator('.allocation-value');
  await expect(growthValue).toHaveText('0');

  await growthRow.getByRole('button', { name: 'Increase Growth' }).click();
  await expect(growthValue).toHaveText('1');

  // Population cannot go negative; decreasing back returns to zero.
  await growthRow.getByRole('button', { name: 'Decrease Growth' }).click();
  await expect(growthValue).toHaveText('0');

  // The cheapest structure (Protective Membrane) is affordable from the start.
  const structuresList = page
    .getByRole('heading', { name: 'Structures' })
    .locator('..')
    .getByRole('list');
  const membraneRow = structuresList.getByRole('listitem').first();
  await expect(membraneRow.locator('.structure-count')).toHaveText('×0');
  await membraneRow.getByRole('button', { name: /^Build / }).click();
  await expect(membraneRow.locator('.structure-count')).toHaveText('×1');

  expect(errors).toEqual([]);
});

test('autosaves purchases and keeps simulation across navigation and reload', async ({
  page,
}) => {
  await openLegacy(page);
  await page
    .locator('.structure')
    .first()
    .getByRole('button', { name: /^Build / })
    .click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = localStorage.getItem('emergence/economy/v1');
        return raw ? JSON.parse(raw).economy.structures.membrane : 0;
      }),
    )
    .toBe(1);
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await page.getByRole('button', { name: 'Structures', exact: true }).click();
  await expect(page.locator('.structure-count').first()).toHaveText('×1');
  await page.reload();
  await expect(page.locator('.structure-count').first()).toHaveText('×1');
});

test('legacy imports normalize maps and invalid imports preserve the colony', async ({
  page,
}) => {
  await openLegacy(page);
  const economy = {
    resources: {
      nutrients: 500,
      energy: 200,
      biomass: 10,
      insight: 0,
      population: 5,
    },
    structures: { membrane: 2 },
    allocations: { growth: 0, gathering: 0, exploration: 0 },
  };
  const upload = (value: unknown) =>
    page.locator('input[type=file]').setInputFiles({
      name: 'save.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(value)),
    });
  await upload({ schemaVersion: 1, timestamp: Date.now(), economy });
  await expect(page.locator('.structure-count').first()).toHaveText('×2');
  await upload({
    schemaVersion: 1,
    timestamp: Date.now(),
    economy: {
      ...economy,
      allocations: { growth: 0, gathering: 1000, exploration: 0 },
    },
  });
  await expect(
    page.getByRole('status').filter({ hasText: 'Import failed' }),
  ).toBeVisible();
  await expect(page.locator('.structure-count').first()).toHaveText('×2');
});

test('a second tab waits and loads current progress after ownership transfers', async ({
  page,
  context,
}) => {
  await openLegacy(page);
  await page
    .locator('.structure')
    .first()
    .getByRole('button', { name: /^Build / })
    .click();
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.getByRole('status')).toContainText('Waiting');
  await page.close();
  await expect(other.locator('.structure-count').first()).toHaveText('×1');
});

test('corrupt primary is preserved until explicit backup recovery', async ({
  page,
}) => {
  await openLegacy(page);
  await page
    .locator('.structure')
    .first()
    .getByRole('button', { name: /^Build / })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem('emergence/economy/v1/backup') ?? 'null',
          )?.economy?.structures?.membrane ?? 0,
      ),
    )
    .toBe(1);
  await page.evaluate(() =>
    localStorage.setItem('emergence/economy/v1', '{broken'),
  );
  // A separate session must not flush over the corrupted primary on exit.
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('preserved');
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('emergence/economy/v1')),
    )
    .toBe('{broken');
  await page
    .getByRole('button', { name: 'Recover backup', exact: true })
    .click();
  await expect(page.locator('.structure-count').first()).toHaveText('×1');
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).some((k) => k.includes('/rejected/')),
    ),
  ).toBe(true);
});

test('storage failure is visible and export remains available', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
  });
  await openLegacy(page);
  await expect(page.getByRole('alert')).toContainText('Saving failed');
  await expect(
    page.getByRole('button', { name: 'Export save', exact: true }),
  ).toBeEnabled();
});

test('old save timestamps grant no offline resources and zero cap remains zero', async ({
  page,
}) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await openLegacy(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'old.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        schemaVersion: 1,
        timestamp: 1,
        economy: {
          resources: {
            nutrients: 100,
            energy: 70,
            biomass: 10,
            insight: 0,
            population: 5,
          },
          structures: {},
          policies: {},
          allocations: { growth: 0, gathering: 0, exploration: 0 },
        },
      }),
    ),
  });
  await page.getByText('Assignment preferences', { exact: true }).click();
  await page
    .getByRole('spinbutton', { name: 'Target cap for Growth' })
    .fill('0');
  await page.getByRole('button', { name: 'Auto-assign', exact: true }).click();
  await expect(page.locator('.allocation-value').nth(0)).toHaveText('0');
  await expect(page.locator('.allocation-value').nth(1)).toHaveText('5');
  await expect(
    page.getByRole('spinbutton', { name: 'Target cap for Growth' }),
  ).toHaveValue('0');
  await page.clock.runFor(1000);
  const before = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem('emergence/economy/v1')!).economy
        .resources,
  );
  await page.clock.fastForward(3600000);
  await page.clock.runFor(1000);
  const after = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem('emergence/economy/v1')!).economy
        .resources,
  );
  expect(after.nutrients - before.nutrients).toBeLessThan(3);
  expect(after.insight).toBe(0);
});

test('hidden play pauses and structure upkeep uses a consumption sign', async ({
  page,
}) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await openLegacy(page);
  await page
    .locator('.structure')
    .first()
    .getByRole('button', { name: /^Build / })
    .click();
  await page.clock.runFor(1000);
  const stocks = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('emergence/economy/v1')!).economy
          .resources,
    );
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  // Allow persistence to catch up to the last active step before comparing.
  await page.clock.runFor(1000);
  const before = await stocks();
  await page.clock.runFor(10000);
  expect(await stocks()).toEqual(before);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(1000);
  expect((await stocks()).nutrients).toBeGreaterThan(before.nutrients);
  await page
    .getByRole('button', { name: 'Inspect Energy Ribosome', exact: true })
    .click();
  await expect(
    page.getByRole('region', { name: 'Structure details' }),
  ).toContainText('−1 nutrients');
});

test('structure inspection pins, closes, and leaves locked actions inspectable', async ({
  page,
}) => {
  await openLegacy(page);
  const detail = page.getByRole('region', { name: 'Structure details' });
  await page
    .getByRole('button', { name: 'Inspect Scouting Cilia', exact: true })
    .click();
  await expect(
    detail.getByRole('heading', { name: 'Scouting Cilia', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Build Protective Membrane', exact: true })
    .hover();
  await expect(
    detail.getByRole('heading', { name: 'Scouting Cilia', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Policies', exact: true }).click();
  await expect(detail).toHaveCount(0);
  await page.getByRole('button', { name: 'Structures', exact: true }).click();
  await expect(
    detail.getByRole('heading', { name: 'Scouting Cilia', exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(detail).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Build Protective Membrane', exact: true })
    .focus();
  await expect(
    detail.getByRole('heading', { name: 'Protective Membrane', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Inspect Protective Membrane', exact: true })
    .click();
  await detail
    .getByRole('button', { name: 'Build one Protective Membrane', exact: true })
    .click();
  await expect(page.locator('.event-log')).toContainText(
    'Built Protective Membrane.',
  );
  await expect
    .poll(() =>
      page.evaluate(() =>
        JSON.parse(
          localStorage.getItem('emergence/economy/v1') ?? '{}',
        ).economy?.history?.some(
          (entry: { message: string }) =>
            entry.message === 'Built Protective Membrane.',
        ),
      ),
    )
    .toBe(true);
  await page.reload();
  await expect(page.locator('.event-log')).toContainText(
    'Built Protective Membrane.',
  );
});

test('dashboard essentials fit desktop and narrow screens without horizontal overflow', async ({
  page,
}) => {
  await openLegacy(page);
  for (const selector of [
    '.resource-sidebar',
    '.structure',
    '.activity-sidebar',
  ]) {
    const bounds = await page.locator(selector).first().boundingBox();
    expect(bounds!.y).toBeLessThan(900);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(1440);
  }
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole('button', { name: 'Inspect Protective Membrane', exact: true })
      .click();
    await expect(
      page.getByRole('region', { name: 'Structure details' }),
    ).toBeVisible();
  }
});

test('touch structure inspection never purchases until the explicit build action', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await openLegacy(page);
  await page
    .getByRole('button', { name: 'Build Protective Membrane', exact: true })
    .tap();
  await expect(page.locator('.structure-count').first()).toHaveText('×0');
  await page
    .getByRole('region', { name: 'Structure details' })
    .getByRole('button', { name: 'Build one Protective Membrane', exact: true })
    .tap();
  await expect(page.locator('.structure-count').first()).toHaveText('×1');
  await context.close();
});

test('tidal habitat reserves a team, switches fixed/manual behaviour and survives reload', async ({
  page,
}) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await openLegacy(page);
  await expect(
    page.getByRole('button', { name: 'Enter Tidal Shallows', exact: true }),
  ).toBeDisabled();
  await page
    .getByRole('button', { name: 'Build Protective Membrane', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Enter Tidal Shallows', exact: true })
    .click();
  await page
    .getByRole('spinbutton', { name: 'Delegated team', exact: true })
    .fill('4');
  await page
    .getByRole('button', { name: 'Increase Gathering', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Increase Gathering', exact: true })
    .click();
  await expect(page.locator('.allocation-value').nth(1)).toHaveText('1');
  await page
    .getByRole('button', { name: 'Use fixed reserve policy', exact: true })
    .click();
  await expect(page.locator('.habitat-response')).toContainText('Fixed rule');
  await page.clock.runFor(1000);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await expect(page.locator('.habitat-response')).toContainText('Manual');
  await page.getByText('Costs and results', { exact: true }).click();
  await page.clock.runFor(1000);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem('emergence/economy/v1')!).economy
            .habitat?.action,
      ),
    )
    .toBe('explore');
  await page.reload();
  await expect(
    page.getByRole('spinbutton', { name: 'Delegated team', exact: true }),
  ).toHaveValue('4');
  await expect(
    page.getByRole('button', { name: 'Explore', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page
    .getByRole('spinbutton', { name: 'Delegated team', exact: true })
    .fill('0');
  await expect(page.locator('.habitat-response')).toContainText('No team');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test('learning rehearsal runs in isolation, persists on pause and presents an honest comparison', async ({
  page,
}) => {
  test.setTimeout(120000);
  await openLegacy(page);
  await page
    .getByRole('button', { name: 'Build Protective Membrane', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Enter Tidal Shallows', exact: true })
    .click();
  await page
    .getByRole('spinbutton', { name: 'Delegated team', exact: true })
    .fill('4');
  await page
    .getByText('Learning experiment · simulated rehearsals', { exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Start learning experiment', exact: true })
    .click();
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            JSON.parse(localStorage.getItem('emergence/rehearsal/v3') ?? 'null')
              ?.learner?.episodes ?? 0,
        ),
      { timeout: 30000 },
    )
    .toBeGreaterThanOrEqual(25);
  await page
    .getByRole('button', { name: 'Pause experiment', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Resume experiment', exact: true }),
  ).toBeEnabled();
  const paused = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem('emergence/rehearsal/v3')!).learner
        .episodes,
  );
  expect(paused).toBeLessThan(1000);
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('emergence/rehearsal/v3')!).snapshot
          .habitat.metrics.insight,
    ),
  ).toBe(0);
  await page.reload();
  await page
    .getByText('Learning experiment · simulated rehearsals', { exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Resume experiment', exact: true })
    .click();
  await expect(
    page.getByRole('region', { name: 'Learning comparison' }),
  ).toBeVisible({ timeout: 90000 });
  await expect(
    page.getByRole('rowheader', { name: 'Trained candidate', exact: true }),
  ).toBeVisible();
  const raw = await page.evaluate(() => ({
    live: JSON.parse(localStorage.getItem('emergence/economy/v1')!).economy,
    job: JSON.parse(localStorage.getItem('emergence/rehearsal/v3')!),
  }));
  expect(raw.job.learner.experiences).toBeGreaterThan(1000);
  const detailed = page.getByRole('table', {
    name: 'Detailed policy comparison',
  });
  await expect(detailed).not.toBeVisible();
  await page
    .getByText('Full comparison and decision checks', { exact: true })
    .click();
  await expect(
    detailed.getByRole('rowheader', {
      name: 'Original fixed reserve policy',
      exact: true,
    }),
  ).toBeVisible();
  await expect(detailed.getByRole('rowheader')).toHaveCount(9);
  await expect(page.locator('.learning-lab')).toContainText('at most 2 extra');
  await expect(page.locator('.learning-lab')).toContainText('at most 1 extra');
  await page
    .getByText('Full comparison and decision checks', { exact: true })
    .click();

  expect(raw.live.habitat.mode).toBe('manual');
  expect(raw.live.habitat.action).toBe('gather');
  expect(raw.live.habitat.metrics.insight).toBe(0);
  await expect(
    page.getByRole('button', { name: 'Adopt evaluated policy', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('rowheader', {
      name: 'Survey-aware fixed policy',
      exact: true,
    }),
  ).toBeVisible();
  await page.screenshot({
    path: 'output/p7/regression/learning-desktop.png',
    fullPage: true,
  });
  await page.getByText('Goals and protected supplies', { exact: true }).click();
  await page
    .getByRole('spinbutton', { name: 'Protected energy', exact: true })
    .fill('15');
  await expect(page.locator('.learning-lab')).toContainText(
    'Start a new experiment for the current setup',
  );
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test('paid habitat surveys unlock a player-funded lagoon and persist its location choice', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('emergence/economy/v1')) return;
    localStorage.setItem(
      'emergence/economy/v1',
      JSON.stringify({
        schemaVersion: 1,
        timestamp: 1,
        economy: {
          resources: {
            nutrients: 300,
            energy: 200,
            biomass: 5,
            insight: 0,
            population: 5,
          },
          structures: { membrane: 1 },
          allocations: { growth: 0, gathering: 1, exploration: 0 },
          policies: {},
          upgrades: {},
          events: {},
          habitat: {
            id: 'tidal_shallows',
            seed: 271828,
            elapsedMs: 0,
            team: 4,
            mode: 'manual',
            action: 'explore',
            goal: 'steady',
            nutrientFloor: 20,
            energyFloor: 10,
            reason: 'Manual exploration.',
            interrupted: false,
            metrics: {
              insight: 0,
              nutrientsGathered: 0,
              energyGathered: 0,
              nutrientsSpent: 0,
              energySpent: 0,
              interruptedSeconds: 0,
            },
            progress: {
              zone: 'shallows',
              lagoonUnlocked: false,
              surveys: { incoming: 7, calm: 8, receding: 8 },
            },
          },
        },
      }),
    );
  });
  await openLegacy(page);
  const project = page.getByRole('button', {
    name: 'Establish sheltered lagoon',
    exact: false,
  });
  await expect(project).toBeEnabled();
  await project.click();
  await expect(project).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Sheltered lagoon', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Sheltered lagoon', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Gather', exact: true }).click();
  // Clear the injection before reload: exercise the actual persisted save.
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const current = await page.evaluate(
    () => JSON.parse(localStorage.getItem('emergence/economy/v1')!).economy,
  );
  expect(current.habitat.progress.lagoonUnlocked).toBe(true);
  expect(current.resources.biomass).toBe(0);
  expect(current.habitat.progress.surveys.incoming).toBe(8);
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Sheltered lagoon', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({
    path: 'output/p7/regression/lagoon-desktop.png',
    fullPage: true,
  });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (width === 390)
      await page.screenshot({
        path: 'output/p7/regression/lagoon-phone.png',
        fullPage: true,
      });
  }
});

test('background training keeps manual controls responsive, pauses while hidden and preserves old rehearsals', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openLegacy(page);
  await page.evaluate(() =>
    localStorage.setItem('emergence/rehearsal/v1', 'historical rehearsal'),
  );
  await page.evaluate(() =>
    localStorage.setItem('emergence/rehearsal/v2', 'historical v2 rehearsal'),
  );
  await page
    .getByRole('button', { name: 'Build Protective Membrane', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Enter Tidal Shallows', exact: true })
    .click();
  await page
    .getByRole('spinbutton', { name: 'Delegated team', exact: true })
    .fill('4');
  await page
    .getByText('Learning experiment · simulated rehearsals', { exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Start learning experiment', exact: true })
    .click();
  const episodes = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('emergence/rehearsal/v3') ?? 'null')
          ?.learner?.episodes ?? 0,
    );
  await expect.poll(episodes).toBeGreaterThanOrEqual(25);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await expect(page.locator('.habitat-response')).toContainText(
    'Manual · explore',
  );
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  // Wait for the worker to acknowledge the boundary checkpoint.
  await expect(
    page.getByRole('button', { name: 'Resume experiment', exact: true }),
  ).toBeEnabled();
  await page.waitForTimeout(80);
  const paused = await episodes();
  expect(paused).toBeLessThan(1000);
  await page.waitForTimeout(300);
  expect(await episodes()).toBe(paused);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(150);
  expect(await episodes()).toBe(paused); // Returning does not silently resume training.
  expect(
    await page.evaluate(() => localStorage.getItem('emergence/rehearsal/v1')),
  ).toBe('historical rehearsal');
  await page
    .getByRole('button', { name: 'Resume experiment', exact: true })
    .click();
  await expect(
    page.getByRole('region', { name: 'Learning comparison' }),
  ).toBeVisible({ timeout: 30000 });
  await page
    .getByRole('button', { name: 'Discard rehearsal', exact: true })
    .click();
  await expect(
    page.getByRole('region', { name: 'Learning comparison' }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem('emergence/rehearsal/v3')),
  ).toBeNull();
  expect(
    await page.evaluate(() => localStorage.getItem('emergence/rehearsal/v1')),
  ).toBe('historical rehearsal');
  expect(
    await page.evaluate(() => localStorage.getItem('emergence/rehearsal/v2')),
  ).toBe('historical v2 rehearsal');
  expect(errors).toEqual([]);
});

test('a genuinely qualified candidate can be adopted, survives reload, and yields to changed settings and manual control', async ({
  page,
}) => {
  const evidence = JSON.parse(
    readFileSync('docs/evidence/learning-v3-holdout.json', 'utf8'),
  );
  const measured = evidence.results.find(
    (r: { name: string }) => r.name === 'sustainable',
  );
  expect(measured.report.improved).toBe(true);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((job) => {
    if (!localStorage.getItem('emergence/economy/v1'))
      localStorage.setItem(
        'emergence/economy/v1',
        JSON.stringify({
          schemaVersion: 1,
          timestamp: 1,
          economy: job.snapshot,
        }),
      );
    if (!localStorage.getItem('emergence/rehearsal/v3'))
      localStorage.setItem('emergence/rehearsal/v3', JSON.stringify(job));
  }, measured.job);
  await openLegacy(page);
  await page
    .getByText('Learning experiment · simulated rehearsals', { exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Evaluate frozen candidate', exact: true })
    .click();
  await expect(
    page.getByRole('heading', {
      name: 'Candidate passed the comparison gate',
      exact: true,
    }),
  ).toBeVisible();
  const adopt = page.getByRole('button', {
    name: 'Adopt evaluated policy',
    exact: true,
  });
  await expect(adopt).toBeEnabled();
  await adopt.click();
  await expect(
    page.getByRole('button', {
      name: 'Policy controlling this team',
      exact: true,
    }),
  ).toBeDisabled();
  await expect(page.locator('.habitat-response')).toContainText(
    'Learned policy',
  );
  await page.getByText('What the candidate learned', { exact: true }).click();
  await page.screenshot({
    path: 'output/p7/regression/adopted-desktop.png',
    fullPage: true,
  });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (width === 390)
      await page.screenshot({
        path: 'output/p7/regression/adopted-phone.png',
        fullPage: true,
      });
  }
  await page.reload();
  await expect(page.locator('.habitat-response')).toContainText(
    'Learned policy',
  );
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await expect(page.locator('.habitat-response')).toContainText(
    'Manual · explore',
  );
  await page
    .getByText('Learning experiment · simulated rehearsals', { exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Evaluate frozen candidate', exact: true })
    .click();
  await expect(adopt).toBeEnabled();
  await adopt.click();
  await page
    .getByRole('button', { name: 'Revert learned policy', exact: true })
    .click();
  await expect(page.locator('.habitat-response')).toContainText(
    'Manual · explore',
  );
  await adopt.click();
  await page.getByText('Goals and protected supplies', { exact: true }).click();
  await page
    .getByRole('spinbutton', { name: 'Protected nutrients', exact: true })
    .fill('25');
  await expect(page.locator('.habitat-response')).toContainText('Fixed rule');
  await page.getByRole('button', { name: 'Gather', exact: true }).click();
  await expect(page.locator('.habitat-response')).toContainText(
    'Manual · gather',
  );
  await page
    .getByRole('button', { name: 'Revert learned policy', exact: true })
    .click();
  await expect(page.locator('.habitat-response')).toContainText('Manual');
  expect(errors).toEqual([]);
});

test('opening guide follows the real bottleneck and links inspect without spending supplies', async ({
  page,
}) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await openLegacy(page);
  await page.getByText('Guide', { exact: true }).click();
  const guide = page.getByRole('region', { name: 'Opening guide' });
  await expect(guide).toContainText('Start a nutrient supply');
  await expect(
    page.getByRole('region', { name: 'Structure details' }),
  ).toHaveCount(0);
  await page
    .getByRole('link', { name: 'Show Protective Membrane', exact: true })
    .click();
  await expect(page.locator('.structure-count').first()).toHaveText('×0');
  await expect(
    page.getByRole('region', { name: 'Structure details' }),
  ).toContainText('50 nutrients');
  await page
    .getByRole('button', { name: 'Build one Protective Membrane', exact: true })
    .click();
  await expect(guide).toContainText('Make energy sustainable');
  await page
    .getByRole('button', { name: 'Enter Tidal Shallows', exact: true })
    .click();
  await page
    .getByRole('spinbutton', { name: 'Delegated team', exact: true })
    .fill('4');
  await page.clock.runFor(2500);
  await page
    .getByRole('button', { name: 'Build Energy Ribosome', exact: true })
    .click();
  await expect(guide).toContainText('Build an expedition buffer');
  await page.clock.runFor(4000);
  await expect(guide).toContainText('Chart this tide');
  await expect(guide).not.toContainText('stalling');
  await expect(
    page.getByRole('spinbutton', { name: 'Protected energy', exact: true }),
  ).toHaveCount(0);
  await page.getByText('Goals and protected supplies', { exact: true }).click();
  await expect(
    page.getByRole('spinbutton', { name: 'Protected energy', exact: true }),
  ).toHaveValue('10');
  await page.getByText('Goals and protected supplies', { exact: true }).click();
  await page.getByText('Field surveys · 0/3 charted', { exact: true }).click();
  await expect(
    page.getByRole('progressbar', {
      name: 'Nutrient pulse mapped',
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await page.getByText('Guide', { exact: true }).click();
  await expect(guide).toContainText('Chart this tide');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test('lagoon funding explains the operating buffer trade-off and remains an explicit purchase', async ({
  page,
}) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.addInitScript(() =>
    localStorage.setItem(
      'emergence/economy/v1',
      JSON.stringify({
        schemaVersion: 1,
        timestamp: 1,
        economy: {
          resources: {
            nutrients: 85,
            energy: 60,
            biomass: 5,
            insight: 5,
            population: 5,
          },
          structures: { membrane: 1, ribosome: 1 },
          allocations: { growth: 0, gathering: 1, exploration: 0 },
          policies: {},
          upgrades: {},
          events: {},
          habitat: {
            id: 'tidal_shallows',
            seed: 271828,
            elapsedMs: 0,
            team: 4,
            mode: 'manual',
            action: 'gather',
            goal: 'steady',
            nutrientFloor: 20,
            energyFloor: 10,
            reason: 'Manual gathering selected.',
            interrupted: false,
            metrics: {
              insight: 0,
              nutrientsGathered: 0,
              energyGathered: 0,
              nutrientsSpent: 0,
              energySpent: 0,
              interruptedSeconds: 0,
            },
            progress: {
              zone: 'shallows',
              lagoonUnlocked: false,
              surveys: { incoming: 8, calm: 8, receding: 8 },
            },
          },
        },
      }),
    ),
  );
  await openLegacy(page);
  const investment = page.getByRole('region', {
    name: 'Sheltered lagoon investment',
  });
  await expect(investment).toContainText('After funding: 5.0 nutrients');
  await expect(investment).toContainText('below your expedition reserves');
  await expect(
    page.getByRole('button', { name: 'Sheltered lagoon', exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Establish sheltered lagoon', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Tidal shallows', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('emergence/economy/v1')!).economy,
  );
  expect(saved.resources.nutrients).toBe(5);
  expect(saved.resources.energy).toBe(20);
  expect(saved.resources.biomass).toBe(0);
  expect(saved.habitat.progress.lagoonUnlocked).toBe(true);
  expect(saved.habitat.progress.zone).toBe('shallows');
});
