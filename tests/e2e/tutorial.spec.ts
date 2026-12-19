import { test, expect } from '@playwright/test';
import { createHumanCamp, newCampaign } from '../../src/engine/campaign';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave, loadSave } from '../../src/engine/save';
const key = 'emergence/economy/v1';
for (const human of [false, true])
  test(`tutorial skip, replay and reload preserve ${human ? 'human' : 'origins'} progress`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.clock.pauseAt(new Date());
    const camp = createHumanCamp();
    const save = createCampaignSave(
      structuredClone(initialEconomyState),
      human
        ? {
            ...newCampaign(true),
            activeChapter: 'human',
            originsComplete: true,
            human: camp,
          }
        : newCampaign(),
    );
    await page.addInitScript(
      ({ key, save }) => {
        if (!localStorage.getItem(key))
          localStorage.setItem(key, JSON.stringify(save));
      },
      { key, save },
    );
    await page.goto('/');
    const guide = page.getByRole('complementary', {
      name: 'Tutorial',
      exact: true,
    });
    await expect(guide).toContainText(
      human ? 'Build a Shelter' : 'Build a Membrane',
    );
    await page
      .getByRole('button', { name: 'Skip tutorial', exact: true })
      .click();
    await expect(guide).toHaveCount(0);
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    await page.reload();
    await expect(
      page.getByRole('button', { name: 'Export save', exact: true }),
    ).toBeVisible();
    await expect(guide).toHaveCount(0);
    await page.getByText('Tutorial help', { exact: true }).click();
    await page
      .getByRole('button', { name: 'Replay tutorial', exact: true })
      .click();
    await expect(guide).toContainText(
      human ? 'Build a Shelter' : 'Build a Membrane',
    );
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    const stored = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      key,
    );
    expect(stored.economy).toEqual(loadSave(JSON.stringify(save)).economy);
    if (human) {
      expect(stored.campaign.human.resources).toEqual(camp.resources);
      expect(stored.campaign.human.tutorial.replay).toBe(true);
    } else expect(stored.campaign.originsTutorial.replay).toBe(true);
  });

test('advanced saves bypass early steps; shortage status survives skip and clears on recovery', async ({
  page,
}) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  const human = createHumanCamp();
  human.buildings = {
    'human.shelter': 1,
    'human.hearth': 1,
    'human.stone_camp': 1,
    'human.farm': 1,
  };
  human.discoveries = { 'human.stoneworking': true, 'human.cultivation': true };
  human.housing = 8;
  human.resources.food = 0;
  human.workers.foraging = 0;
  human.workers.woodcutting = 6;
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
  await expect(page.getByRole('status')).toContainText('Starvation!');
  await page
    .getByRole('button', { name: 'Skip tutorial', exact: true })
    .click();
  await expect(page.getByRole('status')).toContainText('Starvation!');
  await page.getByText('Tutorial help', { exact: true }).click();
  await page
    .getByRole('button', { name: 'Replay tutorial', exact: true })
    .click();
  for (let i = 0; i < 2; i++) {
    await page
      .getByRole('button', { name: 'Decrease Woodcutters', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Increase Foragers', exact: true })
      .click();
  }
  await page
    .getByRole('button', { name: 'Decrease Woodcutters', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Increase Observer', exact: true })
    .click();
  const guide = page.getByRole('complementary', {
    name: 'Tutorial',
    exact: true,
  });
  await expect(guide).toContainText('Move a Forager to farming.');
  await expect(guide).not.toContainText('Build a Shelter');
  await expect(page.getByRole('status')).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: 'output/s5/tutorial-phone.png',
    fullPage: true,
  });
});
