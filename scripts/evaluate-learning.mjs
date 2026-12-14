// Development by default. Open the reserved final suite only after settings freeze.
import { argv } from 'node:process';
import { performance } from 'node:perf_hooks';
import { log } from 'node:console';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
});
try {
  const l = await server.ssrLoadModule('/src/engine/learning.ts');
  const { initialEconomyState, tryPurchase } = await server.ssrLoadModule(
    '/src/engine/economy.ts',
  );
  const h = await server.ssrLoadModule('/src/engine/habitat.ts');
  const { structures } = await server.ssrLoadModule(
    '/src/content/structures.ts',
  );
  const { advanceEconomy } = await server.ssrLoadModule(
    '/src/engine/advance.ts',
  );
  const base = (nutrients, energy, build = {}) => ({
    ...globalThis.structuredClone(initialEconomyState),
    structures: build,
    resources: { nutrients, energy, biomass: 0, insight: 0, population: 5 },
    habitat: { ...h.initialHabitat(), team: 4 },
  });
  let opening = tryPurchase(
    globalThis.structuredClone(initialEconomyState),
    structures.find((s) => s.id === 'membrane'),
  ).newState;
  opening = h.configureHabitat(h.configureHabitat(opening, {}), { team: 4 });
  opening = advanceEconomy(opening, structures, 35000);
  opening = tryPurchase(
    opening,
    structures.find((s) => s.id === 'ribosome'),
  ).newState;
  const lagoon = base(100, 70, { membrane: 1, ribosome: 1 });
  lagoon.habitat.progress = {
    zone: 'lagoon',
    lagoonUnlocked: true,
    surveys: { incoming: 8, calm: 8, receding: 8 },
  };
  const fixtures = [
    ['scarce', base(25, 15)],
    ['ample', base(300, 200)],
    ['sustainable', base(100, 70, { membrane: 1, ribosome: 1 })],
    ['real-opening', opening],
    ['membrane-only', base(75, 40, { membrane: 1 })],
    ['lagoon', lagoon],
  ];
  const final = argv.includes('--holdout');
  if (argv.includes('--robustness')) {
    const results = [];
    for (const name of ['scarce', 'sustainable'])
      for (const seed of [42, 987]) {
        let job = l.startTraining(fixtures.find(([n]) => n === name)[1]);
        job = { ...job, learner: l.newLearner(seed) };
        for (let i = 0; i < l.TRAINING_EPISODES; i++) job = l.trainEpisode(job);
        const report = l.evaluate(job, 'validation');
        results.push({ name, seed, report });
        log(
          name,
          seed,
          JSON.stringify({
            score: report.means.learned.score,
            fixed: report.means.survey.score,
            failures: report.failures,
          }),
        );
      }
    await writeFile(
      'docs/evidence/learning-v3-robustness.json',
      JSON.stringify({ split: 'validation', results }, null, 2) + '\n',
    );
  } else {
    const results = [];
    for (const [name, snapshot] of fixtures) {
      let job = l.startTraining(snapshot);
      const begin = performance.now();
      for (let i = 0; i < l.TRAINING_EPISODES; i++) job = l.trainEpisode(job);
      const trainingMs = performance.now() - begin;
      const report = l.evaluate(job, final ? 'holdout' : 'validation');
      let immediate = l.startTraining(snapshot, 'immediate');
      for (let i = 0; i < l.TRAINING_EPISODES; i++)
        immediate = l.trainEpisode(immediate);
      const ablation = l.evaluate(immediate, 'validation');
      results.push({
        name,
        trainingMs,
        job,
        report,
        immediateDevelopment: ablation.means.learned,
      });
      log(
        name,
        JSON.stringify({
          ms: trainingMs,
          parameters: job.learner.parameters,
          score: report.means.learned.score,
          fixed: report.means.survey.score,
          untrained: report.means.untrained.score,
          surveys: report.means.learned.discoveries,
          switches: report.means.learned.switches,
          interruptions: report.means.learned.interrupted,
          failures: report.failures,
          immediateDevelopment: ablation.means.learned.score,
        }),
      );
    }
    await writeFile(
      `docs/evidence/learning-v3-${final ? 'holdout' : 'development'}.json`,
      JSON.stringify(
        { protocol: 3, split: final ? 'holdout' : 'validation', results },
        null,
        2,
      ) + '\n',
    );
  }
} finally {
  await server.close();
}
