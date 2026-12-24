import type { Page } from '@playwright/test';
import type { View } from '../../src/ui/settlementLayout';

export async function openView(page: Page, name: View) {
  await page.getByRole('tab', { name, exact: true }).click({ timeout: 4000 });
}

export async function industryArea(
  page: Page,
  area: 'Goods' | 'Power' | 'Workshop' | 'Kilns',
) {
  const switcher = page.locator('.area-switch');
  if (await switcher.isVisible())
    await switcher.getByRole('button', { name: area, exact: true }).click();
}
