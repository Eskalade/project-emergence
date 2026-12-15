import type { StructureDefinition } from '../content/structures';
export function StructureButton({
  structure,
  count,
  verb = 'Build',
  showCount = true,
  label = structure.name,
  ok,
  reason,
  onInspect,
  onBuild,
}: {
  structure: Pick<StructureDefinition, 'id' | 'name' | 'maxCount'>;
  count: number;
  verb?: 'Build' | 'Discover';
  showCount?: boolean;
  label?: string;
  ok: boolean;
  reason?: string | undefined;
  onInspect: (pin: boolean) => void;
  onBuild: () => void;
}) {
  const maxed = structure.maxCount !== undefined && count >= structure.maxCount;
  const locked = reason?.startsWith('Needs ') && !reason.includes('more');
  return (
    <li className="structure">
      <button
        className="structure-action"
        data-state={
          maxed
            ? 'maxed'
            : locked
              ? 'locked'
              : ok
                ? 'affordable'
                : 'unaffordable'
        }
        aria-disabled={!ok}
        aria-label={`${verb} ${label}${!ok ? `: ${maxed ? 'Maxed' : locked ? reason : 'Not affordable'}` : ''}`}
        onMouseEnter={() => onInspect(false)}
        onFocus={() => onInspect(false)}
        onClick={() => {
          if (matchMedia('(pointer: coarse)').matches) {
            onInspect(true);
            return;
          }
          if (ok) onBuild();
        }}
      >
        <span className="structure-name">{label}</span>
        {showCount && (
          <span className="structure-count">{`×${count}${maxed ? ' ✓' : ''}`}</span>
        )}
      </button>
      <button
        className="inspect-action"
        aria-label={`Inspect ${label}`}
        onClick={() => onInspect(true)}
      >
        i
      </button>
    </li>
  );
}
