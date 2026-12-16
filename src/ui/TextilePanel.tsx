import { useState } from 'react';
import type { HumanCamp, TextileKind } from '../engine/campaign';
import {
  campCapacity,
  campStock,
  campSupply,
  startTextileWork,
  textileCrew,
  textilePreview,
} from '../engine/settlement';
export function TextilePanel({
  camp,
  update,
}: {
  camp: HumanCamp;
  update: (change: (camp: HumanCamp) => HumanCamp) => void;
}) {
  const [batches, setBatches] = useState<1 | 5 | 25>(1);
  if (!camp.discoveries['human.fibre_processing'] && !camp.textileWork)
    return null;
  const job = camp.textileWork,
    supply = campSupply(camp),
    crew = textileCrew(camp);
  return (
    <section aria-label="Textile production" className="camp-firing">
      <h3>Textiles</h3>
      {job ? (
        <>
          <p>
            {job.output} {job.kind === 'spinning' ? 'Yarn' : 'Cloth'} ·{' '}
            {job.workLeft === 0
              ? 'Ready · waiting for storage'
              : crew > 0 && supply.fulfillment > 0
                ? `~${Math.ceil(job.workLeft / (crew * supply.fulfillment))}s remaining`
                : `Paused · assign fed ${job.kind === 'spinning' ? 'Spinners' : 'Weavers'}`}
          </p>
          <p className="hint">
            {crew}{' '}
            {job.kind === 'spinning'
              ? crew === 1
                ? 'Spinner'
                : 'Spinners'
              : crew === 1
                ? 'Weaver'
                : 'Weavers'}{' '}
            working. Materials paid.
          </p>
        </>
      ) : (
        <>
          <label>
            Batch{' '}
            <select
              aria-label="Textile batch"
              value={batches}
              onChange={(event) =>
                setBatches(Number(event.target.value) as 1 | 5 | 25)
              }
            >
              <option value={1}>4 units</option>
              <option value={5}>20 units</option>
              <option value={25}>100 units</option>
            </select>
          </label>
          {(['spinning', 'weaving'] as TextileKind[]).map((kind) => {
            const spinning = kind === 'spinning';
            if (
              !camp.discoveries[
                spinning ? 'human.hand_spinning' : 'human.loom_weaving'
              ]
            )
              return null;
            const p = textilePreview(camp, kind, batches);
            const building = spinning ? 'human.spinning_hut' : 'human.loom';
            return (
              <div key={kind} className="textile-recipe">
                <div className="firing-actions">
                  <button
                    disabled={!p.canStart}
                    onClick={() =>
                      update((current) =>
                        startTextileWork(current, kind, batches),
                      )
                    }
                  >
                    {spinning ? 'Spin' : 'Weave'} {p.outputAmount}{' '}
                    {spinning ? 'Yarn' : 'Cloth'}
                  </button>
                  <span
                    className={
                      campStock(camp, p.input) >= p.inputAmount
                        ? 'cost-ready'
                        : 'cannot'
                    }
                  >
                    {p.inputAmount} {spinning ? 'Fibre' : 'Yarn'}
                  </span>
                </div>
                <p className="hint">
                  {(camp.buildings[building] ?? 0) === 0
                    ? `Build a ${spinning ? 'Spinning Hut' : 'Loom'}.`
                    : p.crew === 0
                      ? `Assign ${spinning ? 'Spinners' : 'Weavers'}.`
                      : supply.fulfillment === 0
                        ? 'Feed assigned workers to start.'
                        : `~${Math.ceil(p.work / (p.crew * supply.fulfillment))}s · ${p.crew} ${spinning ? 'Spinners' : 'Weavers'}`}
                </p>
                {campCapacity(camp)[p.output] - campStock(camp, p.output) <
                  p.outputAmount && (
                  <p className="hint">
                    Expand storage or choose a smaller batch.
                  </p>
                )}
              </div>
            );
          })}
          {!camp.discoveries['human.hand_spinning'] ? (
            <p className="hint">
              Foragers gather Fibre; Hand Spinning opens the next step.
            </p>
          ) : (
            !camp.discoveries['human.loom_weaving'] && (
              <p className="hint">Finish a Yarn batch to discover weaving.</p>
            )
          )}
        </>
      )}
    </section>
  );
}
