import type { EconomyState } from '../engine/economy';
import { discoveryCount } from '../engine/habitat';
import { structures } from '../content/structures';
import { gatheringBalance, openingAdvice } from './openingAdvice';
export function OpeningGuide({
  state,
  inspect,
  showPolicies,
}: {
  state: EconomyState;
  inspect: (id: string) => void;
  showPolicies: () => void;
}) {
  const advice = openingAdvice(state),
    balance = gatheringBalance(state);
  const steps = [
    ['Nutrient supply', !!state.structures.membrane],
    ['Energy supply', !!state.structures.membrane && balance.energy >= 0],
    ['Three surveys', !!state.habitat && discoveryCount(state.habitat) === 3],
    ['Sheltered lagoon', !!state.habitat?.progress?.lagoonUnlocked],
  ] as const;
  const structure = structures.find((s) => s.id === advice.structure);
  return (
    <section className="opening-guide" aria-label="Opening guide">
      <ol className="opening-steps">
        {steps.map(([label, done]) => (
          <li key={label} data-complete={done}>
            <span aria-hidden="true">{done ? '✓' : '○'}</span> {label}
            <span className="sr-only">{done ? ' complete' : ' pending'}</span>
          </li>
        ))}
      </ol>
      <div className="opening-focus">
        <div>
          <h2>{advice.title}</h2>
          <p>{advice.text}</p>
        </div>
        {advice.target === 'policies' ? (
          <button onClick={showPolicies}>Compare policies</button>
        ) : (
          <a
            href={
              advice.target === 'habitat'
                ? '#habitat-h'
                : advice.target === 'allocations'
                  ? '#allocations-h'
                  : '#structures-h'
            }
            onClick={() => {
              if (structure) inspect(structure.id);
            }}
          >
            {structure
              ? `Show ${structure.name}`
              : advice.target === 'habitat'
                ? 'Show habitat'
                : 'Show allocations'}
          </a>
        )}
      </div>
    </section>
  );
}
