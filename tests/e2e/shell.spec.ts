import { expect, test } from '@playwright/test';

test('renders the economy shell and the full civilisation scope without console errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');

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
  await expect(page.locator('#journey-heading')).toBeVisible();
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
  await page.goto('/');

  // The Economy tab is the default and is marked current.
  await expect(page.getByRole('button', { name: 'Economy' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  // Activate the Overview tab by keyboard only.
  const overview = page.getByRole('button', { name: 'Overview' });
  await overview.focus();
  await page.keyboard.press('Enter');
  await expect(overview).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#journey-heading')).toBeVisible();

  // The remaining tabs render their headings.
  await page.getByRole('button', { name: 'Policies' }).click();
  await expect(
    page.getByRole('heading', { name: 'Shape how life responds', exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Research' }).click();
  await expect(
    page.getByRole('heading', {
      name: 'Discover new possibilities',
      exact: true,
    }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Journal' }).click();
  await expect(
    page.getByRole('heading', {
      name: 'A history that stays with you',
      exact: true,
    }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Overview' }).click();
  await expect(page.locator('#journey-heading')).toBeVisible();
});

test('allocates population and buys a structure', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');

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
  await membraneRow.getByRole('button', { name: 'Build' }).click();
  await expect(membraneRow.locator('.structure-count')).toHaveText('×1');

  expect(errors).toEqual([]);
});
