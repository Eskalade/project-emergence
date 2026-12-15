import { openLegacy } from './legacy';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('confirmed reset cancels safely, stops active training and survives autosave/reload with a restorable export', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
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
    .poll(() =>
      page.evaluate(() => localStorage.getItem('emergence/rehearsal/v3')),
    )
    .not.toBeNull();
  await page.evaluate(() => {
    localStorage.setItem('emergence/rehearsal/v1', 'historical');
    localStorage.setItem('emergence/rehearsal/v2', 'historical');
    localStorage.setItem('other-app', 'keep');
  });
  await page.getByRole('button', { name: 'Reset game', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Start a new colony?' });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Cancel', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole('spinbutton', { name: 'Delegated team', exact: true }),
  ).toHaveValue('4');
  await page.getByRole('button', { name: 'Reset game', exact: true }).click();
  await dialog
    .getByRole('button', { name: 'Reset and start over', exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Build Membrane', exact: true }),
  ).toBeEnabled();
  // Let autosave, queued worker messages and old preference debounce run.
  await page.waitForTimeout(1600);
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Build Membrane', exact: true }),
  ).toBeEnabled();
  const saved = await page.evaluate(() => ({
    colony: JSON.parse(localStorage.getItem('emergence/economy/v1')!).economy,
    rehearsals: [1, 2, 3].map((v) =>
      localStorage.getItem(`emergence/rehearsal/v${v}`),
    ),
    other: localStorage.getItem('other-app'),
  }));
  expect(saved.colony.structures).toEqual({});
  expect(saved.colony.habitat).toBeUndefined();
  expect(saved.colony.policies).toEqual({});
  expect(saved.rehearsals).toEqual([null, null, null]);
  expect(saved.other).toBe('keep');
  await page.getByRole('button', { name: 'Reset game', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await dialog
    .getByRole('button', { name: 'Export previous colony', exact: true })
    .click();
  const download = await downloadPromise;
  const exported = readFileSync((await download.path())!, 'utf8');
  expect(JSON.parse(exported).economy.structures.membrane).toBe(1);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.locator('input[type=file]').setInputFiles({
    name: 'restore.json',
    mimeType: 'application/json',
    buffer: Buffer.from(exported),
  });
  await expect(
    page.getByRole('spinbutton', { name: 'Delegated team', exact: true }),
  ).toHaveValue('4');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.getByRole('button', { name: 'Reset game', exact: true }).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  }
  expect(errors).toEqual([]);
});

test('failed reset leaves the live colony usable and export available', async ({
  page,
}) => {
  await openLegacy(page);
  await page
    .getByRole('button', { name: 'Build Protective Membrane', exact: true })
    .click();
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.endsWith('/before-reset'))
        throw new DOMException('Full', 'QuotaExceededError');
      set.call(this, key, value);
    };
  });
  await page.getByRole('button', { name: 'Reset game', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog
    .getByRole('button', { name: 'Reset and start over', exact: true })
    .click();
  await expect(dialog.getByRole('alert')).toContainText('Reset failed');
  await expect(
    dialog.getByRole('button', { name: 'Export save', exact: true }),
  ).toBeEnabled();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Enter Tidal Shallows', exact: true }),
  ).toBeEnabled();
});
