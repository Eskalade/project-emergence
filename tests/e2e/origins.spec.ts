import { format } from 'prettier';
import { test, expect } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave } from '../../src/engine/save';
const key = 'emergence/economy/v1';

test('a fresh lineage has one compact action, accurate affordability, and reaches humanity through three investments', async ({
  page,
}) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('.structure-action')).toHaveCount(1);
  await expect(page.locator('.structure-action')).toHaveText('Membrane×0');
  await expect(page.locator('.structure-action')).toHaveCSS(
    'color',
    'rgb(255, 255, 255)',
  );
  for (const name of ['Enter Tidal Shallows', 'Policies', 'Upgrades'])
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(
      0,
    );
  const freshWords = await page.locator('body').innerText();
  expect(freshWords).not.toMatch(/Needs|surveys|lagoon|learning experiment/i);
  await page.screenshot({
    path: 'output/s2/fresh-desktop.png',
    fullPage: true,
  });
  await page
    .getByRole('button', { name: 'Build Membrane', exact: true })
    .focus();
  await expect(
    page.getByRole('region', { name: 'Structure details' }),
  ).toContainText('50 nutrients');
  await page.keyboard.press('Enter');
  await expect(page.locator('.structure-action')).toHaveCount(2);
  const metabolism = page.getByRole('button', { name: /^Build Metabolism/ });
  await expect(metabolism).toHaveAttribute('aria-disabled', 'true');
  await expect(metabolism).toHaveCSS('color', 'rgb(255, 153, 153)');
  expect(await metabolism.textContent()).toBe('Metabolism×0');
  await page.clock.runFor(6500);
  await expect(metabolism).toHaveAttribute('aria-disabled', 'false');
  await expect(metabolism).toHaveCSS('color', 'rgb(255, 255, 255)');
  await metabolism.click();
  await expect(page.locator('.structure-action')).toHaveCount(3);
  await page.clock.runFor(65000);
  await page.getByRole('button', { name: 'Build Colony', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Humanity', exact: true }),
  ).toBeVisible();
  await expect(page.locator('.lineage-track [aria-current]')).toHaveText(
    'Complex life',
  );
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({
    path: 'output/s2/lineage-phone.png',
    fullPage: true,
  });
  await page
    .getByRole('button', { name: 'Continue to humanity', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)!),
    key,
  );
  expect(saved.campaign.human.resources.population).toBe(6);
  expect(saved.economy.habitat).toBeUndefined();
  expect(Object.keys(saved.economy.policies)).toHaveLength(0);
  writeFileSync(
    'output/s2/opening-observations.json',
    await format(
      JSON.stringify(
        {
          freshVisibleWords: freshWords.trim().split(/\s+/).length,
          scriptedActiveSeconds: 71.5,
          investments: 3,
          phoneWidths: [390, 320],
          pageErrors: errors,
          notes:
            'Scripted active time, not a measured human pace or enjoyment result.',
        },
        null,
        2,
      ),
      { parser: 'json' },
    ),
  );
  expect(errors).toEqual([]);
});

test('gathering restores depleted supplies, survives reload and keeps protected original behavior separate', async ({
  page,
}) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.goto('/');
  const economy = {
    ...structuredClone(initialEconomyState),
    structures: { membrane: 1 },
    resources: { ...initialEconomyState.resources, nutrients: 0, energy: 0 },
  };
  await page.locator('input[type=file]').setInputFiles({
    name: 'depleted.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(createCampaignSave(economy))),
  });
  await page
    .getByRole('button', { name: 'Gather reserves', exact: true })
    .click();
  await expect(
    page.getByText('Production paused · gathering reserves', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText('Production paused · gathering reserves', { exact: true }),
  ).toBeVisible();
  await page.clock.runFor(60000);
  await expect(
    page.getByRole('button', { name: 'Build Metabolism', exact: true }),
  ).toHaveAttribute('aria-disabled', 'false');
  await page
    .getByRole('button', { name: 'Build Metabolism', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Resume production', exact: true })
    .click();
  await page.clock.runFor(1000);
  const stored = await page.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)!),
    key,
  );
  expect(stored.campaign.originsResting).toBe(false);
  expect(stored.economy.structures).toEqual({ membrane: 1, ribosome: 1 });
  expect(stored.economy.allocations.gathering).toBe(5);
});

test('pre-S2 campaign saves retain legacy systems and their exact original before reset starts the short route', async ({
  page,
}) => {
  const old = createCampaignSave({
    ...structuredClone(initialEconomyState),
    structures: { membrane: 1, villus: 1 },
  });
  delete old.campaign.originsVersion;
  delete old.campaign.originsResting;
  const raw = JSON.stringify(old);
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key, raw },
  );
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'The colony economy', exact: true }),
  ).toBeVisible();
  await expect(page.locator('.structure-action')).toHaveCount(9);
  await expect(
    page.getByRole('button', { name: 'Enter Tidal Shallows', exact: true }),
  ).toBeEnabled();
  await expect
    .poll(() =>
      page.evaluate((k) => localStorage.getItem(`${k}/pre-s2-original`), key),
    )
    .toBe(raw);
  await page.reload();
  await expect(page.locator('.structure-action')).toHaveCount(9);
  await page.getByRole('button', { name: 'Reset game', exact: true }).click();
  await page
    .getByRole('button', { name: 'Reset and start over', exact: true })
    .click();
  await expect(page.locator('.structure-action')).toHaveCount(1);
  const before = await page.evaluate(
    (k) => JSON.parse(localStorage.getItem(`${k}/before-reset`)!),
    key,
  );
  expect(before.economy.structures.villus).toBe(1);
  expect(before.campaign.originRoute).toBe('legacy');
  expect(
    await page.evaluate(
      (k) => localStorage.getItem(`${k}/pre-s2-original`),
      key,
    ),
  ).toBe(raw);
});

test('fresh touch inspection never buys until the explicit purchase and unavailable details remain readable', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.goto('/');
  await page.getByRole('button', { name: 'Build Membrane', exact: true }).tap();
  await expect(page.locator('.structure-count').first()).toHaveText('×0');
  const detail = page.getByRole('region', { name: 'Structure details' });
  await detail
    .getByRole('button', { name: 'Build one Membrane', exact: true })
    .tap();
  await expect(page.locator('.structure-count').first()).toHaveText('×1');
  await page
    .getByRole('button', { name: 'Inspect Metabolism', exact: true })
    .tap();
  await expect(detail).toContainText('60 nutrients');
  await expect(
    detail.getByRole('button', { name: 'Build one Metabolism', exact: true }),
  ).toBeDisabled();
  await page.screenshot({
    path: 'output/s2/inspection-phone.png',
    fullPage: true,
  });
  await context.close();
});
