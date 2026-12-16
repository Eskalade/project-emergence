import { test, expect, type Page } from '@playwright/test';
import {
  createHumanCamp,
  newCampaign,
  type HumanCamp,
} from '../../src/engine/campaign';
import { initialEconomyState } from '../../src/engine/economy';
import { createCampaignSave } from '../../src/engine/save';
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
    (save) =>
      localStorage.setItem('emergence/economy/v1', JSON.stringify(save)),
    save,
  );
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Human camp', exact: true }),
  ).toBeVisible();
}
test('tiny historical stone output does not direct the player to hidden discoveries', async ({
  page,
}) => {
  const human = createHumanCamp();
  human.housing = 8;
  human.buildings = {
    'human.shelter': 1,
    'human.hearth': 1,
    'human.stone_camp': 1,
  };
  human.discoveries = { 'human.stoneworking': true };
  human.produced.stone = 0.04;
  human.workers.observing = 1;
  await start(page, human);
  await expect(
    page.getByRole('button', { name: /^Discover Cultivation/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: /^Discover Toolmaking/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('complementary', { name: 'Tutorial', exact: true }),
  ).toContainText('Assign a Stoneworker.');
  await page
    .getByRole('button', { name: 'Increase Stoneworkers', exact: true })
    .click();
  await expect(
    page.getByRole('complementary', { name: 'Tutorial', exact: true }),
  ).toContainText('Gather food and stone');
});
test('full housing points to construction, rather than unavailable worker actions', async ({
  page,
}) => {
  const human = createHumanCamp();
  human.discoveries = { 'human.stoneworking': true, 'human.cultivation': true };
  human.buildings = {
    'human.hearth': 1,
    'human.stone_camp': 1,
    'human.farm': 1,
  };
  human.workers.observing = 1;
  human.workers.farming = 1;
  human.workers.stoneworking = 1;
  await start(page, human);
  const guide = page.getByRole('complementary', {
    name: 'Tutorial',
    exact: true,
  });
  await expect(guide).toContainText('Build a Shelter');
  await expect(guide.getByRole('link')).toHaveAttribute(
    'href',
    '#camp-buildings',
  );
});

test('discovery inspection explains a wait and stops estimating when Knowledge stops', async ({
  page,
}) => {
  const human = createHumanCamp();
  human.housing = 8;
  human.buildings = { 'human.shelter': 1, 'human.hearth': 1 };
  human.workers.observing = 1;
  await start(page, human);
  await page
    .getByRole('button', { name: 'Inspect Stoneworking', exact: true })
    .click();
  const detail = page.getByRole('region', { name: 'Discovery details' });
  await expect(detail).toContainText('~38s at current rate');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({
    path: 'output/s6/knowledge-wait-phone.png',
    fullPage: true,
  });
  await page
    .getByRole('button', { name: 'Decrease Observer', exact: true })
    .click();
  await expect(detail).toContainText('Production paused');
  await expect(detail).not.toContainText('at current rate');
});
