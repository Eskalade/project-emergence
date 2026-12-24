import type { View } from './settlementLayout';

export function SettlementTabs({
  views,
  active,
  select,
  counts,
}: {
  views: View[];
  active: View;
  select: (view: View) => void;
  counts: Record<View, number>;
}) {
  const describe: Record<View, string> = {
    City: 'affordable buildings',
    Research: 'affordable discoveries',
    Industry: 'active jobs',
    People: 'unassigned workers',
    Trade: 'active routes',
    Policies: 'active rules',
    Space: 'missions in flight',
  };
  return (
    <div role="tablist" aria-label="Settlement" className="settlement-tabs">
      {views.map((view, i) => (
        <button
          key={view}
          type="button"
          role="tab"
          aria-label={view}
          aria-description={counts[view] + ' ' + describe[view]}
          title={counts[view] + ' ' + describe[view]}
          aria-selected={view === active}
          id={'tab-' + view}
          aria-controls={'panel-' + view}
          tabIndex={active === view ? 0 : -1}
          onClick={() => select(view)}
          onKeyDown={(e) => {
            const index = (
              {
                ArrowLeft: i - 1,
                ArrowRight: i + 1,
                Home: 0,
                End: views.length - 1,
              } as Record<string, number>
            )[e.key];
            if (index === undefined) return;
            e.preventDefault();
            const next = views[(index + views.length) % views.length]!;
            select(next);
            document.getElementById('tab-' + next)?.focus();
          }}
        >
          {view}
          <span aria-hidden="true">{counts[view]}</span>
        </button>
      ))}
    </div>
  );
}
