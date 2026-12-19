import { test, expect } from '@playwright/test';

const THEME_KEY = 'emergence/ui/theme/v1';

test('color theme selector switches tokens, persists, and survives reload without flashing the default', async ({
  page,
}) => {
  await page.goto('/');
  const bg = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue('--bg')
        .trim(),
    );
  const accent = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue('--accent')
        .trim(),
    );

  // Default theme is Emergence green.
  await expect(bg()).resolves.toBe('#101919');
  await expect(accent()).resolves.toBe('#a6e4ca');

  // Switching the dropdown remaps the semantic tokens live.
  await page.selectOption('select[aria-label="Color theme"]', 'dracula');
  await expect(bg()).resolves.toBe('#282a36');
  await expect(accent()).resolves.toBe('#ff79c6');

  // Selection persists to storage and survives a reload (no flash back to default).
  expect(await page.localStorage.getItem(THEME_KEY)).toBe('dracula');
  await page.goto('/');
  await expect(bg()).resolves.toBe('#282a36');
  await expect(accent()).resolves.toBe('#ff79c6');
});
