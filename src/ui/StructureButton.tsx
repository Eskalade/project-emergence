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
  onInspect: (pin: boolean, anchor: HTMLElement) => void;
  onBuild: () => void;
}) {
  const maxed = structure.maxCount !== undefined && count >= structure.maxCount;
  const locked = reason?.startsWith('Needs ') && !reason.includes('more');
  return (
    <li className="structure">
      <button
        className="structure-action"
        id={`action-${structure.id}`}
        data-structure-id={structure.id}
        aria-controls="nearby-details"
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
        onMouseEnter={(event) => onInspect(false, event.currentTarget)}
        onFocus={(event) => {
          // Escape/Close restores the originating action without reopening it.
          const from = event.relatedTarget;
          if (
            !(from instanceof Element) ||
            from.closest<HTMLElement>('.floating-inspector')?.dataset
              .anchorId !== structure.id
          )
            onInspect(false, event.currentTarget);
        }}
        onClick={(event) => {
          // On touch, tapping a structure buys it outright, removing the old
          // two-tap flow. A discovery keeps inspecting first so its knowledge
          // cost stays visible before the irreparable research action.
          if (verb === 'Discover' && matchMedia('(pointer: coarse)').matches) {
            onInspect(true, event.currentTarget);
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
        onClick={(event) =>
          onInspect(
            true,
            event.currentTarget.parentElement!.querySelector<HTMLButtonElement>(
              '.structure-action',
            )!,
          )
        }
      >
        i
      </button>
    </li>
  );
}
