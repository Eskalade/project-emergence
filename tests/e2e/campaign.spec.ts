import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { initialEconomyState } from '../../src/engine/economy';
import { initialHabitat } from '../../src/engine/habitat';
import { createCampaignSave } from '../../src/engine/save';
import { enterHuman, newCampaign } from '../../src/engine/campaign';
import { adoptPolicy } from '../../src/engine/policyModel';
import type { TrainingJob, Evaluation } from '../../src/engine/learning';
const key = 'emergence/economy/v1';
const original = `${key}/schema-1-original`;
const saved = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
async function upload(page: Page, value: unknown) {
  await page.locator('input[type=file]').setInputFiles({
    name: 'campaign.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(value)),
  });
}
async function seed(page: Page, raw: string) {
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key, raw },
  );
}

test('a rich legacy campaign retains its colony and qualified models through transition, reload, export, reset and import', async ({
  page,
}) => {
  // Freeze active time for exact save-preservation assertions. S3's separate
  // settlement suite advances time and verifies real production/arrivals.
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  const proof = JSON.parse(
    readFileSync('docs/evidence/learning-v3-holdout.json', 'utf8'),
  ) as { results: { name: string; job: TrainingJob; report: Evaluation }[] };
  const measured = proof.results.find((r) => r.name === 'sustainable')!;
  const economy = adoptPolicy(
    measured.job.snapshot,
    measured.job.learner,
    measured.report.evidence,
  );
  economy.previousLearnedPolicy = structuredClone(economy.learnedPolicy!);
  const raw = JSON.stringify({ schemaVersion: 1, timestamp: 1, economy });
  await seed(page, raw);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'The colony economy', exact: true }),
  ).toBeVisible();
  await page.clock.runFor(1000);
  await expect
    .poll(() => page.evaluate((k) => localStorage.getItem(k), original))
    .toBe(raw);
  const originalDownload = page.waitForEvent('download');
  await page
    .getByRole('button', { name: 'Export original save', exact: true })
    .click();
  const originalFile = await originalDownload;
  expect(readFileSync((await originalFile.path())!, 'utf8')).toBe(raw);
  await page
    .getByRole('button', { name: 'Continue to humanity', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  const entered = await saved(page);
  expect(entered.schemaVersion).toBe(2);
  expect(entered.economy.learnedPolicy).toEqual(economy.learnedPolicy);
  expect(entered.economy.previousLearnedPolicy).toEqual(
    economy.previousLearnedPolicy,
  );
  expect(entered.campaign.human.resources).toMatchObject({
    food: 60,
    wood: 20,
    population: 6,
  });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect((await saved(page)).economy).toEqual(entered.economy);
  expect((await saved(page)).campaign).toEqual(entered.campaign);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const file = await downloadPromise;
  const exported = JSON.parse(readFileSync((await file.path())!, 'utf8'));
  expect(exported.campaign).toEqual(entered.campaign);
  expect(exported.economy).toEqual(entered.economy);
  await page
    .getByRole('button', { name: 'Return to colony', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'The colony economy', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Return to human camp', exact: true })
    .click();
  expect((await saved(page)).campaign.human).toEqual(entered.campaign.human);
  await page.getByRole('button', { name: 'Reset game', exact: true }).click();
  await page
    .getByRole('button', { name: 'Reset and start over', exact: true })
    .click();
  expect((await saved(page)).campaign.human).toBeNull();
  expect(
    await page.evaluate(
      (k) =>
        JSON.parse(localStorage.getItem(`${k}/before-reset`)!).campaign.human,
      key,
    ),
  ).toEqual(entered.campaign.human);
  expect(await page.evaluate((k) => localStorage.getItem(k), original)).toBe(
    raw,
  );
  await upload(page, exported);
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect((await saved(page)).campaign).toEqual(exported.campaign);
  expect((await saved(page)).economy).toEqual(exported.economy);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({ path: 'output/s1/camp-phone.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('standard campaigns require origins completion and rapid transition clicks never refill an existing camp', async ({
  page,
}) => {
  // Freeze active time for exact save-preservation assertions. S3's separate
  // settlement suite advances time and verifies real production/arrivals.
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Continue to humanity', exact: true }),
  ).toHaveCount(0);
  const economy = structuredClone(initialEconomyState);
  economy.structures = { membrane: 1, ribosome: 1 };
  await upload(page, createCampaignSave(economy));
  await expect(
    page.getByRole('button', { name: 'Continue to humanity', exact: true }),
  ).toHaveCount(0);
  economy.structures.colony = 1;
  await upload(page, createCampaignSave(economy));
  const button = page.getByRole('button', {
    name: 'Continue to humanity',
    exact: true,
  });
  await expect(button).toBeVisible();
  await button.evaluate((el) => {
    (el as HTMLButtonElement).click();
    (el as HTMLButtonElement).click();
  });
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  const full = await saved(page);
  full.campaign.human.resources.food = 23;
  await upload(page, full);
  await page
    .getByRole('button', { name: 'Return to colony', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Return to human camp', exact: true })
    .click();
  expect((await saved(page)).campaign.human.resources.food).toBe(23);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect((await saved(page)).campaign.human.resources.food).toBe(23);
});

test('transition shuts down a running rehearsal without clearing its checkpoint or advancing the archived economy', async ({
  page,
}) => {
  const economy = {
    ...structuredClone(initialEconomyState),
    structures: { membrane: 1, ribosome: 1 },
    habitat: { ...initialHabitat(), team: 4 },
  };
  await seed(page, JSON.stringify({ schemaVersion: 1, timestamp: 1, economy }));
  await page.goto('/');
  await page
    .getByText('Learning experiment · simulated rehearsals', { exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Start learning experiment', exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem('emergence/rehearsal/v3') ?? 'null')
            ?.learner.episodes ?? 0,
      ),
    )
    .toBeGreaterThanOrEqual(25);
  await page
    .getByRole('button', { name: 'Continue to humanity', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  const atSwitch = await saved(page);
  const checkpoint = await page.evaluate(() =>
    localStorage.getItem('emergence/rehearsal/v3'),
  );
  await page.waitForTimeout(1600);
  expect((await saved(page)).economy).toEqual(atSwitch.economy);
  expect(
    await page.evaluate(() => localStorage.getItem('emergence/rehearsal/v3')),
  ).toBe(checkpoint);
  await page
    .getByRole('button', { name: 'Return to colony', exact: true })
    .click();
  await expect(
    page.getByRole('button', {
      name: /Resume experiment|Evaluate frozen candidate/,
    }),
  ).not.toBeVisible();
  // The lab is collapsed on remount; the saved checkpoint is not auto-resumed.
  await page
    .getByText('Learning experiment · simulated rehearsals', { exact: true })
    .click();
  await expect(
    page.getByRole('button', {
      name: /Resume experiment|Evaluate frozen candidate/,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem('emergence/rehearsal/v3')),
  ).toBe(checkpoint);
});

test('a failed original-save archive blocks persistence and transition without replacing the legacy save', async ({
  page,
}) => {
  const raw = JSON.stringify({
    schemaVersion: 1,
    timestamp: 1,
    economy: structuredClone(initialEconomyState),
  });
  await seed(page, raw);
  await page.addInitScript((original) => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === original) throw new DOMException('Full', 'QuotaExceededError');
      set.call(this, k, v);
    };
  }, original);
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Saving failed');
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(raw);
  await page
    .getByRole('button', { name: 'Continue to humanity', exact: true })
    .click();
  await expect(page.getByRole('status')).toContainText(
    'Chapter change could not be saved',
  );
  await expect(
    page.getByRole('heading', { name: 'The colony economy', exact: true }),
  ).toBeVisible();
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(raw);
  await expect(
    page.getByRole('button', { name: 'Export save', exact: true }),
  ).toBeEnabled();
});

test('newer saves are preserved untouched and full-campaign backup recovery restores the human chapter', async ({
  page,
  context,
}) => {
  // Freeze active time for exact save-preservation assertions. S3's separate
  // settlement suite advances time and verifies real production/arrivals.
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  const economy = structuredClone(initialEconomyState);
  const full = createCampaignSave(
    economy,
    enterHuman(newCampaign(true), economy),
  );
  const newer = JSON.stringify({ ...full, schemaVersion: 99 });
  await page.addInitScript(
    ({ key, newer, full }) => {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, newer);
      localStorage.setItem(`${key}/backup`, JSON.stringify(full));
    },
    { key, newer, full },
  );
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('preserved');
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(newer);
  await page
    .getByRole('button', { name: 'Recover backup', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect((await saved(page)).campaign).toEqual(full.campaign);
  expect(
    await page.evaluate(
      (k) =>
        Object.keys(localStorage)
          .filter((x) => x.startsWith(`${k}/rejected/`))
          .map((x) => localStorage.getItem(x)),
      key,
    ),
  ).toContain(newer);
  const waiting = await context.newPage();
  await waiting.clock.install();
  await waiting.clock.pauseAt(new Date());
  await waiting.goto('/');
  await expect(waiting.getByRole('status')).toContainText('another tab');
  await page.close();
  await expect(
    waiting.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect((await saved(waiting)).campaign).toEqual(full.campaign);
});
