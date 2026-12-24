import { useState } from 'react';
import type { HumanCamp } from '../engine/campaign';
import { CAMP, campJobs } from '../content/settlement';
import { horizon } from '../engine/council';
import {
  arrivalStatus,
  assignWorker,
  campSupply,
  forecastCamp,
  freeWorkers,
} from '../engine/settlement';

const amount = (n: number) => Number(n.toFixed(2));
function Outlook({ camp }: { camp: HumanCamp }) {
  const f = forecastCamp(camp);
  return (
    <p>
      Fresh food {amount(camp.resources.food)} →{' '}
      <strong>{amount(f.food)}</strong> · People {camp.resources.population} →{' '}
      <strong>{f.people}</strong>
      {(!!camp.resources.preserved || !!f.reserve) && (
        <>
          {' '}
          · Preserves {amount(camp.resources.preserved ?? 0)} →{' '}
          {amount(f.reserve)}
        </>
      )}
      <br />
      {f.arrival !== undefined && <>Arrival in {Math.ceil(f.arrival)}s · </>}
      {f.shortage !== undefined && (
        <span className="cannot">
          {f.shortage
            ? 'Hungry in ' + Math.ceil(f.shortage) + 's'
            : 'Hungry now'}{' '}
          ·{' '}
        </span>
      )}
      {f.loss !== undefined && (
        <span className="cannot">Loss in {Math.ceil(f.loss)}s · </span>
      )}
      Ends at {amount(f.net)} food/s
    </p>
  );
}
function Accuracy({ camp }: { camp: HumanCamp }) {
  const history = camp.council?.history ?? [];
  const last = history.at(-1);
  const pending = camp.council?.pending;
  if (!pending)
    return (
      <p>No accuracy data yet. First forecast recorded at the next minute.</p>
    );
  const n = history.length;
  return (
    <>
      <p>
        Recorded call · due in{' '}
        {Math.ceil(pending.at + horizon - camp.simulationSeconds)}s ·{' '}
        {amount(pending.food)} fresh food, {pending.people} people
      </p>
      {last ? (
        <>
          <p>
            Last call → actual · Food {amount(last.food)} →{' '}
            {amount(last.actualFood)} · People {last.people} →{' '}
            {last.actualPeople}
          </p>
          <p>
            Mean absolute miss ({n} {n === 1 ? 'call' : 'calls'}) ·{' '}
            {amount(
              history.reduce((a, p) => a + Math.abs(p.food - p.actualFood), 0) /
                n,
            )}{' '}
            food ·{' '}
            {amount(
              history.reduce(
                (a, p) => a + Math.abs(p.people - p.actualPeople),
                0,
              ) / n,
            )}{' '}
            people
          </p>
        </>
      ) : (
        <p>Accuracy unknown until the first call settles.</p>
      )}
    </>
  );
}
function Experiment({ camp }: { camp: HumanCamp }) {
  const [job, setJob] = useState('foraging');
  const release = job.startsWith('release-');
  const source = release
    ? job.slice(8)
    : freeWorkers(camp) > 0
      ? ''
      : campJobs.find(
          ({ id }) =>
            id !== 'foraging' && id !== 'farming' && camp.workers[id] > 0,
        )?.id;
  const base = source ? assignWorker(camp, source, -1) : camp;
  const trial = release ? base : assignWorker(base, job, 1);
  return (
    <div>
      <label>
        Try {!release && (source ? source + ' → ' : 'one worker in ')}
        <select value={job} onChange={(e) => setJob(e.target.value)}>
          <option value="foraging">Foraging</option>
          <option value="farming">Farming</option>
          <option value="release-foraging">−1 Forager</option>
          <option value="release-farming">−1 Farmer</option>
        </select>
      </label>
      {(release ? trial !== camp : trial !== base) ? (
        <Outlook camp={trial} />
      ) : (
        <p>No available worker or open slot.</p>
      )}
    </div>
  );
}
export function Council({
  camp,
  staff,
  house,
}: {
  camp: HumanCamp;
  staff: () => void;
  house: () => void;
}) {
  const [open, setOpen] = useState(false);
  const status = arrivalStatus(camp);
  const supply = campSupply(camp);
  const pressure = supply.starving
    ? 'Hungry now'
    : supply.runway <= horizon
      ? 'At current rate · hunger in ' + Math.ceil(supply.runway) + 's'
      : supply.foodNet < -1e-10
        ? 'Food declining'
        : status === 'housing'
          ? 'Housing full'
          : status === 'food'
            ? 'Waiting for ' + CAMP.arrivalFood + ' food'
            : 'Arrival in ' +
              Math.ceil((CAMP.arrivalMs - camp.arrivalProgressMs) / 1000) +
              's';
  return (
    <details className="elders" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Council of Elders · {pressure}</summary>
      {open && (
        <>
          <p>
            Next {horizon}s · Fixed housing and jobs. Events, spending,
            deliveries and power changes can shift results.
          </p>
          <div className="elder-options">
            <div>
              <b>Stay the course</b>
              <Outlook camp={camp} />
            </div>
            <Experiment camp={camp} />
          </div>
          {status !== 'ready' && (
            <p>
              {status === 'housing'
                ? 'Arrivals need more housing.'
                : 'Arrivals need ' +
                  CAMP.arrivalFood +
                  ' fresh food and a nonnegative balance.'}
            </p>
          )}
          <button onClick={staff}>Review workers</button>{' '}
          {status === 'housing' && (
            <button onClick={house}>Review shelters</button>
          )}
          <Accuracy camp={camp} />
        </>
      )}
    </details>
  );
}
