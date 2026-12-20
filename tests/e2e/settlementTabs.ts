import type { Page } from '@playwright/test';
import type { View } from '../../src/ui/settlementLayout';

export async function openView(page: Page, name: View) {
  await page.getByRole('tab', { name, exact: true }).click({ timeout: 4000 });
}
