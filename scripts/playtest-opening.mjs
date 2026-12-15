// Isolated UI playthrough. Requires npm run build + a local preview on :4173.
// --label stores separate baseline/refined evidence; active time is accelerated.
import { chromium } from '@playwright/test';
import { argv } from 'node:process';
import { performance } from 'node:perf_hooks';
import { log } from 'node:console';
import { mkdir, writeFile } from 'node:fs/promises';
const labelIndex = argv.indexOf('--label');
const label = labelIndex >= 0 ? argv[labelIndex + 1] : 'current';
if (label === 'baseline')
  throw new Error(
    'The historical baseline is preserved. Choose another output label.',
  );
if (!label || !/^[a-z0-9-]+$/.test(label))
  throw new Error('Use a simple output label.');
const out = `output/p7/${label}`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const results = [];
try {
  for (const route of ['manual', 'fixed', 'learned']) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.install();
    await page.clock.pauseAt(new Date());
    await page.goto('http://127.0.0.1:4173');
    await page
      .getByRole('heading', { name: 'Resources', exact: true })
      .waitFor();
    let actions = 0;
    const samples = [];
    const click = async (name) => {
      await page.getByRole('button', { name, exact: true }).click();
      actions++;
    };
    const sample = async (stage) => {
      await page.evaluate(() =>
        globalThis.dispatchEvent(new globalThis.Event('pagehide')),
      );
      const state = await page.evaluate(
        () =>
          JSON.parse(globalThis.localStorage.getItem('emergence/economy/v1'))
            .economy,
      );
      const row = {
        stage,
        time: state.simulationSeconds ?? 0,
        resources: state.resources,
        structures: state.structures,
        habitat: state.habitat,
        objective: await page.locator('.objective').innerText(),
        actions,
      };
      samples.push(row);
      return row;
    };
    const initial = await sample('fresh');
    const firstStructure = await page
      .getByRole('button', { name: 'Build Protective Membrane', exact: true })
      .boundingBox();
    if (route === 'manual')
      await page.screenshot({
        path: `${out}/fresh-desktop.png`,
        fullPage: true,
      });
    await click('Build Protective Membrane');
    await page.clock.runFor(250);
    await sample('first-purchase');
    await click('Enter Tidal Shallows');
    await page
      .getByRole('spinbutton', { name: 'Delegated team', exact: true })
      .fill('4');
    actions++;
    await page.clock.runFor(route === 'manual' ? 2000 : 35000);
    await click('Build Energy Ribosome');
    await page.clock.runFor(250);
    await sample('energy-infrastructure');
    let report = null,
      trainingMs = null;
    if (route === 'fixed') await click('Use fixed reserve policy');
    if (route === 'learned') {
      await page
        .getByText('Learning experiment · simulated rehearsals', {
          exact: true,
        })
        .click();
      actions++;
      const start = performance.now();
      await click('Start learning experiment');
      await page
        .getByRole('region', { name: 'Learning comparison' })
        .waitFor({ timeout: 30000 });
      trainingMs = performance.now() - start;
      report = {
        heading: await page
          .getByRole('region', { name: 'Learning comparison' })
          .locator('h3')
          .innerText(),
        adoptable: await page
          .getByRole('button', { name: 'Adopt evaluated policy', exact: true })
          .isEnabled(),
      };
      await sample('first-trial-result');
      if (report.adoptable) await click('Adopt evaluated policy');
      else await click('Use fixed reserve policy');
      // Inspect the live controls after seeing a result rather than leaving a long table open.
      await page
        .getByText('Learning experiment · simulated rehearsals', {
          exact: true,
        })
        .click();
      actions++;
    }
    const states = new Set();
    let funded = false;
    for (let step = 0; step < 60; step++) {
      const current = await sample('route');
      const h = current.habitat;
      if (route === 'manual') {
        const action =
          current.resources.nutrients >= 80 && current.resources.energy >= 50
            ? 'explore'
            : 'gather';
        if (h.action !== action)
          await click(action === 'explore' ? 'Explore' : 'Gather');
      }
      const key = Object.values(h.progress?.surveys ?? {}).filter(
        (n) => n >= 8,
      ).length;
      if (!states.has(key)) {
        states.add(key);
        await sample(`surveys-${key}`);
      }
      const project = page.getByRole('button', {
        name: /^Establish sheltered lagoon/,
      });
      if ((await project.count()) && (await project.isEnabled())) {
        await sample('frontier-ready');
        const investment = page.getByRole('region', {
          name: 'Sheltered lagoon investment',
        });
        if (await investment.count())
          await investment.screenshot({
            path: `${out}/${route}-investment.png`,
          });
        await project.click();
        actions++;
        await click('Sheltered lagoon');
        funded = true;
        await page.clock.runFor(250);
        await sample('lagoon');
        break;
      }
      await page.clock.runFor(5000);
    }
    if (route === 'learned') {
      await page.screenshot({
        path: `${out}/habitat-desktop.png`,
        fullPage: true,
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({
        path: `${out}/habitat-phone.png`,
        fullPage: true,
      });
    }
    await page.reload();
    await sample('reload');
    results.push({
      route,
      initial,
      firstStructure,
      trainingMs,
      report,
      funded,
      actions,
      errors,
      samples,
    });
    log(
      route,
      JSON.stringify({
        trainingMs,
        report,
        funded,
        actions,
        milestones: samples
          .filter((s) => !['route', 'fresh'].includes(s.stage))
          .map((s) => ({
            stage: s.stage,
            time: s.time,
            objective: s.objective,
            resources: s.resources,
          })),
      }),
    );
    await context.close();
  }
  await writeFile(
    `docs/evidence/p7-${label}.json`,
    JSON.stringify(
      {
        method:
          'Disposable browser, UI actions, accelerated visible active time; not a human fun measurement',
        results,
      },
      null,
      2,
    ) + '\n',
  );
} finally {
  await browser.close();
}
