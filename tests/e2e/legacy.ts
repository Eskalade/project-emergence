import type { Page } from '@playwright/test';
import { initialEconomyState } from '../../src/engine/economy';
// Old UI/learning regression journeys run against an explicitly imported old
// colony. Fresh S2 behavior has its own suite, rather than preserving old UI
// expectations by exposing advanced systems to new players.
export async function openLegacy(page: Page) {
  await page.goto('/');
  const raw = await page.evaluate(() =>
    localStorage.getItem('emergence/economy/v1'),
  );
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (
        parsed.schemaVersion !== 2 ||
        parsed.campaign?.originRoute === 'legacy' ||
        parsed.campaign?.activeChapter === 'human'
      )
        return;
    } catch {
      return;
    }
  }
  if (!(await page.locator('input[type=file]').count())) return;
  await page.locator('input[type=file]').setInputFiles({
    name: 'legacy-colony.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        schemaVersion: 1,
        timestamp: 1,
        economy: initialEconomyState,
      }),
    ),
  });
  await page
    .getByRole('heading', { name: 'The colony economy', exact: true })
    .or(page.getByRole('alert'))
    .first()
    .waitFor();
  // The original autosave/backup journey expects no earlier rolling backup.
  await page.evaluate(() =>
    localStorage.removeItem('emergence/economy/v1/backup'),
  );
}
