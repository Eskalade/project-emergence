import { FloatingInspector } from './FloatingInspector';
import { Tutorial } from './Tutorial';
import { useState } from 'react';
import type { EconomyState } from '../engine/economy';
import { getEffectiveProductionRates, structureCost } from '../engine/economy';
import type { CampaignState } from '../engine/campaign';
import { originsReady } from '../engine/campaign';
import { structures } from '../content/structures';
import {
  originDefinitions,
  originNames,
  originVisible,
} from '../engine/origins';
import { StructureButton } from './StructureButton';
const number = (n: number) =>
  Math.abs(n) < 0.01 && n !== 0
    ? n.toFixed(4)
    : Number(n.toFixed(2)).toString();
export function OriginsView({
  state,
  campaign,
  buy,
  gather,
  resume,
  continueHuman,
  updateTutorial,
}: {
  state: EconomyState;
  campaign: CampaignState;
  buy: (structure: (typeof structures)[number]) => void;
  gather: () => void;
  resume: () => void;
  continueHuman: () => void;
  updateTutorial: (
    tutorial: NonNullable<CampaignState['originsTutorial']>,
  ) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null),
    [pinned, setPinned] = useState(false),
    [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const ready = originsReady(campaign, state);
  const stage = ready ? 2 : state.structures.membrane ? 1 : 0;

  const rates = getEffectiveProductionRates(
    state,
    originDefinitions(campaign),
    [],
  );
  const selectedStructure = structures.find((s) => s.id === selected);
  const affordable = (s: (typeof structures)[number]) =>
    Object.entries(structureCost(s, state.structures[s.id] ?? 0)).every(
      ([k, n]) => state.resources[k as keyof typeof state.resources] >= n!,
    );
  const maxed = (s: (typeof structures)[number]) =>
    s.maxCount !== undefined && (state.structures[s.id] ?? 0) >= s.maxCount;
  const choose = (id: string, pin: boolean, target: HTMLElement) => {
    if (!pinned || pin) {
      setAnchor(target);
      setSelected(id);
      setPinned(pin);
    }
  };
  return (
    <div
      className="origins-layout"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setSelected(null);
          setPinned(false);
        }
      }}
    >
      <aside className="resource-sidebar" aria-label="Resources">
        <h2>Resources</h2>
        <ul className="origins-resources">
          {(
            [
              'nutrients',
              'energy',
              ...(state.structures.colony
                ? (['biomass', 'population'] as const)
                : []),
            ] as const
          ).map((id) => (
            <li key={id}>
              <span>
                {id === 'energy'
                  ? 'Energy'
                  : id.charAt(0).toUpperCase() + id.slice(1)}
              </span>
              <strong>{number(state.resources[id])}</strong>
              <small>
                {rates[id] > 0 ? '+' : ''}
                {number(rates[id])}/s
              </small>
            </li>
          ))}
        </ul>
      </aside>
      <section className="origins-main" aria-labelledby="origins-h">
        <ol className="lineage-track" aria-label="Lineage">
          <li aria-current={stage === 0 ? 'step' : undefined}>First life</li>
          <li aria-current={stage === 1 ? 'step' : undefined}>Cooperation</li>
          <li aria-current={stage === 2 ? 'step' : undefined}>Complex life</li>
        </ol>
        <h2 id="origins-h">
          {ready ? 'A lineage reaches humanity' : 'Origins'}
        </h2>
        <Tutorial
          state={
            campaign.originsTutorial ?? {
              version: 1,
              completed: [],
              dismissed: false,
            }
          }
          change={updateTutorial}
          steps={[
            {
              id: 'origins.membrane',
              text: 'Build a Membrane.',
              target: '#origins-h',
              done: !!state.structures.membrane,
            },
            {
              id: 'origins.metabolism',
              text: 'Build Metabolism to make energy.',
              target: '#origins-h',
              done: !!state.structures.ribosome,
            },
            {
              id: 'origins.colony',
              text: 'Build a Colony to support growth.',
              target: '#origins-h',
              done: !!state.structures.colony,
            },
            {
              id: 'origins.human',
              text: 'Continue to humanity when you are ready.',
              target: '#origins-h',
              done: !!campaign.human,
            },
          ]}
        />
        {ready && (
          <section className="human-frontier">
            <h3>Humanity</h3>
            <p>
              {campaign.human
                ? 'Your human camp is preserved.'
                : 'A human community begins. Buildings, work and discovery lie ahead.'}
            </p>
            <p className="hint">
              Your colony is kept as an earlier chapter. Deep time is
              compressed.
            </p>
            <button onClick={continueHuman}>
              {campaign.human ? 'Return to human camp' : 'Continue to humanity'}
            </button>
          </section>
        )}
        <details className="origin-buildings" open={!ready}>
          <summary>{ready ? 'Earlier life' : 'Biology'}</summary>
          <ul className="structures" aria-label="Biological structures">
            {structures
              .filter((s) => originVisible(state, s.id))
              .map((s) => (
                <StructureButton
                  key={s.id}
                  structure={s}
                  label={originNames[s.id]!}
                  count={state.structures[s.id] ?? 0}
                  ok={affordable(s) && !maxed(s)}
                  reason={maxed(s) ? 'Maxed' : undefined}
                  onInspect={(pin, target) => choose(s.id, pin, target)}
                  onBuild={() => buy(s)}
                />
              ))}
          </ul>
          {selectedStructure && (
            <FloatingInspector
              anchor={anchor}
              pinned={pinned}
              label="Structure details"
              onDismiss={() => {
                setSelected(null);
                setPinned(false);
              }}
            >
              <div className="inspector-header">
                <h3>{originNames[selectedStructure.id]}</h3>
                <button
                  data-close-inspector
                  aria-label="Close structure details"
                  onClick={() => {
                    setSelected(null);
                    setPinned(false);
                  }}
                >
                  Close
                </button>
              </div>
              <dl>
                <dt>Cost</dt>
                <dd>
                  {Object.entries(
                    structureCost(
                      selectedStructure,
                      state.structures[selectedStructure.id] ?? 0,
                    ),
                  ).map(([id, n]) => (
                    <span
                      key={id}
                      className={
                        state.resources[id as keyof typeof state.resources] >=
                        n!
                          ? 'cost-ready'
                          : 'cannot'
                      }
                    >
                      {number(n!)} {id}{' '}
                    </span>
                  ))}
                </dd>
                <dt>Effect</dt>
                <dd>
                  {Object.entries(selectedStructure.production).map(
                    ([id, n]) => (
                      <span key={id}>
                        {n! > 0 ? '+' : ''}
                        {number(n!)} {id}/s{' '}
                      </span>
                    ),
                  )}
                  {Object.entries(selectedStructure.upkeep ?? {}).map(
                    ([id, n]) => (
                      <span key={id}>
                        −{number(n!)} {id}/s{' '}
                      </span>
                    ),
                  )}
                </dd>
              </dl>
              <button
                disabled={
                  !affordable(selectedStructure) || maxed(selectedStructure)
                }
                onClick={() => buy(selectedStructure)}
              >
                Build one {originNames[selectedStructure.id]}
              </button>
              <details>
                <summary>About</summary>
                <p>
                  {selectedStructure.id === 'ribosome'
                    ? 'Metabolism converts nutrients into usable energy. This is a simplified colony model.'
                    : selectedStructure.description}
                </p>
              </details>
            </FloatingInspector>
          )}
          <div className="origin-recovery">
            {campaign.originsResting ? (
              <>
                <span>Production paused · gathering reserves</span>
                <button onClick={resume}>Resume production</button>
              </>
            ) : (
              <button
                onClick={gather}
                title="Pause structures and put available population into gathering nutrients and energy."
              >
                Gather reserves
              </button>
            )}
          </div>
        </details>
        <details className="origin-help">
          <summary>Help</summary>
          <p>
            Choose a structure to build. White means affordable; red means wait
            or gather. Hover, focus or tap for costs. Gathering pauses
            structures and assigns the whole available population; Resume
            restarts production. Human civilisation is the main journey.
          </p>
        </details>
      </section>
      <aside className="activity-sidebar" aria-label="Colony activity">
        <h2>Event log</h2>
        <ol className="event-log">
          {[...(state.history ?? [])].reverse().map((entry, i) => (
            <li key={i}>
              <p>{entry.message}</p>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
