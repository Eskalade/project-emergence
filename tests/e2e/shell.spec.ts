import { expect, test } from '@playwright/test';

test('shows the full civilisation scope and clearly identifies the unfinished build', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page).toHaveTitle('Project Emergence');
  await expect(
    page.getByRole('heading', { name: 'Project Emergence', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Civilisation', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Space', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('This is the interface foundation.', { exact: false }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: 'test-results/overview.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('navigates policies, research and journal with keyboard-accessible controls', async ({
  page,
}) => {
  await page.goto('/');
  const policies = page.getByRole('button', { name: 'Policies' });
  await policies.focus();
  await page.keyboard.press('Enter');
  await expect(policies).toHaveAttribute('aria-current', 'page');
  await expect(
    page.getByRole('heading', { name: 'Shape how life responds' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Research' }).click();
  await expect(
    page.getByRole('heading', { name: 'Discover new possibilities' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Journal' }).click();
  await expect(
    page.getByRole('heading', { name: 'A history that stays with you' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Overview' }).click();
  await expect(
    page.getByRole('heading', { name: 'Your civilisation’s journey' }),
  ).toBeVisible();
});
