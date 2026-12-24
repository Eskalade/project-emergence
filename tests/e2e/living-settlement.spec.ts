import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
  createHumanCamp,
  newCampaign,
  type HumanCamp,
} from '../../src/engine/campaign';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave } from '../../src/engine/save';
import { campCapacity } from '../../src/engine/settlement';
import { eventChoicePreview } from '../../src/engine/campEvents';
import { campEvents } from '../../src/content/campEvents';
const key = 'emergence/economy/v1';
async function snapshot(page: Page) {
  return page.evaluate((key) => {
    dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem(key)!);
  }, key);
}
const camp = async (page: Page): Promise<HumanCamp> =>
  (await snapshot(page)).campaign.human;
async function start(page: Page, human: HumanCamp) {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  const save = createCampaignSave(structuredClone(initialEconomyState), {
    ...newCampaign(true),
    activeChapter: 'human',
    originsComplete: true,
    human,
  });
  await page.addInitScript(
    ({ key, save }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(save));
    },
    { key, save },
  );
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
}
test('full resources say Full in amber and extra Hearths expand capacity without free staffing', async ({
  page,
}) => {
  const human = createHumanCamp();
  human.housing = 8;
  human.buildings = { 'human.shelter': 1, 'human.hearth': 1 };
  human.resources = { ...human.resources, food: 120, wood: 100, knowledge: 50 };
  human.workers.observing = 1;
  await start(page, human);
  const dashboard = page.getByRole('complementary', {
    name: 'Settlement resources',
  });
  const resource = (name: string) =>
    dashboard.getByText(name, { exact: true }).locator('..');
  for (const name of ['Food', 'Wood', 'Knowledge']) {
    await expect(resource(name).locator('small')).toHaveText('Full');
    await expect(resource(name).locator('strong')).toHaveCSS(
      'color',
      'rgb(244, 197, 120)',
    );
    await expect(resource(name)).not.toContainText('0/s');
  }
  await page.screenshot({
    path: 'output/living-settlement/full-desktop.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Build Hearth', exact: true }).click();
  expect((await camp(page)).resources.wood).toBe(87);
  expect((await camp(page)).workers.observing).toBe(1);
  await expect(resource('Knowledge')).toContainText('+0.08/s');
  await page
    .getByRole('button', { name: 'Increase Observer', exact: true })
    .click();
  await expect(resource('Knowledge')).toContainText('+0.16/s');
  await page.getByRole('button', { name: 'Build Hearth', exact: true }).click();
  expect((await camp(page)).resources.wood).toBe(66);
  await dashboard.getByText('Knowledge', { exact: true }).click();
  await expect(dashboard).toContainText('Storage 100');
  const before = await camp(page);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect(await camp(page)).toEqual(before);
});
test('a naturally scheduled choice survives export, reload, hidden time and chapter pauses and pays only once', async ({
  page,
}) => {
  test.setTimeout(120000);
  const human = createHumanCamp();
  human.housing = 8;
  human.buildings = {
    'human.shelter': 1,
    'human.hearth': 1,
    'human.stone_camp': 1,
    'human.granary': 1,
  };
  human.workers.observing = 1;
  await start(page, human);
  for (let t = 0; t < 600 && !(await camp(page)).worldEvents?.pending; t += 30)
    await page.clock.runFor(30000);
  const pending = await camp(page);
  expect(pending.worldEvents?.pending).toBeTruthy();
  const opportunity = page.getByRole('region', {
    name: 'Settlement opportunity',
  });
  await expect(opportunity).toBeVisible();
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({
    path: 'output/living-settlement/opportunity-phone.png',
    fullPage: true,
  });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save', exact: true }).click();
  const exported = JSON.parse(
    readFileSync((await (await downloadPromise).path())!, 'utf8'),
  );
  expect(exported.campaign.human).toEqual(pending);
  await page.reload();
  await expect(opportunity).toBeVisible();
  expect(await camp(page)).toEqual(pending);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(120000);
  expect(await camp(page)).toEqual(pending);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const event = campEvents.find(
    (e) => e.id === pending.worldEvents!.pending!.id,
  )!;
  const choice = event.choices!.find((c) => {
    const p = eventChoicePreview(pending, c.id, campCapacity(pending));
    return p?.affordable && Object.values(p.actual).some((n) => n! > 0);
  })!;
  expect(choice).toBeTruthy();
  const preview = eventChoicePreview(
    pending,
    choice.id,
    campCapacity(pending),
  )!;
  await opportunity
    .getByRole('button', { name: choice.name, exact: true })
    .evaluate((el) => {
      (el as HTMLButtonElement).click();
      (el as HTMLButtonElement).click();
    });
  await expect(opportunity).toHaveCount(0);
  const paid = await camp(page);
  expect(paid.resources).toEqual(preview.camp!.resources);
  expect(paid.worldEvents!.resolved[`${event.id}/${choice.id}`]).toBe(1);
  expect(paid.produced).toEqual(pending.produced);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
  expect(await camp(page)).toEqual(paid);
  await page
    .getByRole('button', { name: 'Return to colony', exact: true })
    .click();
  await page.clock.runFor(10000);
  expect(await camp(page)).toEqual(paid);
  await page
    .getByRole('button', { name: 'Return to human camp', exact: true })
    .click();
  expect(await camp(page)).toEqual(paid);
});
