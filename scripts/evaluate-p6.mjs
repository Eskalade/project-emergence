// Run explicitly with: node scripts/evaluate-p6.mjs
// Frozen protocol v2. Do not use this final holdout to tune further settings.
import { performance } from 'node:perf_hooks';
import { log } from 'node:console';
import { createServer } from 'vite';
import { writeFile } from 'node:fs/promises';
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
});
try {
  const l = await server.ssrLoadModule('/src/engine/learning.ts');
  if (l.LEARNING_VERSION !== 2)
    throw new Error(
      'Historical v2 runner: current engine uses a newer protocol. Preserve P6-results.json; use scripts/evaluate-learning.mjs. Archived v2 sources are in docs/evidence/protocol-v2-source.',
    );
  const { initialEconomyState } = await server.ssrLoadModule(
    '/src/engine/economy.ts',
  );
  const { initialHabitat } = await server.ssrLoadModule(
    '/src/engine/habitat.ts',
  );
  const results = [];
  for (const [name, nutrients, energy, build] of [
    ['scarce', 25, 15, {}],
    ['ample', 300, 200, {}],
    ['opening-membrane', 75, 40, { membrane: 1 }],
  ]) {
    const snapshot = {
      ...globalThis.structuredClone(initialEconomyState),
      structures: build,
      resources: { nutrients, energy, biomass: 0, insight: 0, population: 5 },
      habitat: { ...initialHabitat(), team: 4 },
    };
    let job = l.startTraining(snapshot);
    const begin = performance.now();
    for (let i = 0; i < l.TRAINING_EPISODES; i++) job = l.trainEpisode(job);
    const trainingMs = performance.now() - begin;
    const dev = l.evaluate(job, 'validation');
    const scoring = performance.now();
    const final = l.evaluate(job, 'holdout');
    const evaluationMs = performance.now() - scoring;
    // Ablation is a diagnostic, not another candidate selected using holdout.
    let myopic = l.startTraining(snapshot);
    for (let i = 0; i < l.TRAINING_EPISODES; i++)
      myopic = l.trainEpisode(myopic, 0);
    const myopicDevelopment = l.evaluate(myopic, 'validation').means.learned;
    results.push({
      name,
      trainingMs,
      evaluationMs,
      tableRows: Object.keys(job.learner.q).length,
      jobBytes: l.serializeJob(job).length,
      developmentMeans: dev.means,
      myopicDevelopment,
      final,
    });
    log(
      name,
      JSON.stringify({
        trainingMs,
        evaluationMs,
        learned: final.means.learned,
        survey: final.means.survey,
        untrained: final.means.untrained,
        failures: final.failures,
        devScore: dev.means.learned.score,
        myopicDevScore: myopicDevelopment.score,
      }),
    );
  }
  await writeFile(
    'docs/evidence/P6-results.json',
    JSON.stringify(
      {
        protocol: 2,
        settings: 'Frozen before final evaluation; see P6_PLAN.md',
        results,
      },
      null,
      2,
    ) + '\n',
  );
} finally {
  await server.close();
}
