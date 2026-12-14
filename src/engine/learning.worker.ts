import {
  trainEpisode,
  evaluateScenario,
  summarizeEvaluation,
  TRAINING_EPISODES,
  HOLDOUT_START,
  type TrainingJob,
  type Evaluation,
} from './learning';
export type WorkerInput =
  { type: 'run'; job: TrainingJob } | { type: 'pause' } | { type: 'discard' };
export type WorkerOutput =
  | {
      type: 'checkpoint';
      job: TrainingJob;
      comparisons: number;
      paused?: boolean;
    }
  | { type: 'done'; job: TrainingJob; report: Evaluation }
  | { type: 'discarded' }
  | { type: 'error'; message: string };
let job: TrainingJob | null = null;
let running = false;
let generation = 0;
let rows: Evaluation['rows'] = [];
function send(message: WorkerOutput) {
  postMessage(message);
}
function step(epoch: number) {
  if (!running || !job || epoch !== generation) return;
  try {
    const until = performance.now() + 12;
    do {
      if (job.learner.episodes < TRAINING_EPISODES) {
        job = trainEpisode(job);
        if (job.learner.episodes % 25 === 0) {
          send({ type: 'checkpoint', job, comparisons: 0 });
          break;
        }
      } else if (rows.length < 12) {
        rows.push(evaluateScenario(job, HOLDOUT_START + rows.length));
        send({ type: 'checkpoint', job, comparisons: rows.length });
        break;
      } else {
        running = false;
        send({
          type: 'done',
          job,
          report: summarizeEvaluation(rows, 'holdout', job),
        });
        return;
      }
    } while (performance.now() < until);
    setTimeout(() => step(epoch), 0);
  } catch (e) {
    running = false;
    send({
      type: 'error',
      message: e instanceof Error ? e.message : 'Rehearsal failed.',
    });
  }
}
onmessage = (event: MessageEvent<WorkerInput>) => {
  generation++;
  if (event.data.type === 'discard') {
    running = false;
    job = null;
    rows = [];
    send({ type: 'discarded' });
  } else if (event.data.type === 'pause') {
    running = false;
    if (job)
      send({ type: 'checkpoint', job, comparisons: rows.length, paused: true });
  } else {
    // A resumed evaluation starts its matching comparison set again; no model updates.
    job = event.data.job;
    rows = [];
    running = true;
    step(generation);
  }
};
