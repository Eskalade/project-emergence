export interface TutorialState {
  version: 1;
  completed: string[];
  dismissed: boolean;
  replay?: boolean;
}
export interface GuideStep {
  id: string;
  text: string;
  target: string;
  done: boolean;
}
export function Tutorial({
  state,
  steps,
  change,
  warning,
}: {
  state: TutorialState;
  steps: GuideStep[];
  change: (state: TutorialState) => void;
  warning?: string;
}) {
  const completed = [
    ...new Set([
      ...state.completed,
      ...steps.filter((s) => s.done).map((s) => s.id),
    ]),
  ].slice(0, 100);
  const next = steps.find((s) => !s.done);
  return (
    <>
      {!state.dismissed && (warning || next) && (
        <aside className="tutorial" aria-label="Tutorial">
          <p role={warning ? 'status' : undefined}>
            <a href={warning ? '#human-workers' : next!.target}>
              {warning ?? next!.text}
            </a>
          </p>
          <button
            onClick={() =>
              change({ ...state, completed, dismissed: true, replay: false })
            }
          >
            Skip tutorial
          </button>
        </aside>
      )}
      {state.dismissed && warning && (
        <p role="status" className="cannot">
          {warning} <a href="#human-workers">Workers</a>
        </p>
      )}
      <details className="tutorial-help">
        <summary>Tutorial help</summary>
        <button
          onClick={(event) => {
            event.currentTarget.closest('details')?.removeAttribute('open');
            change({ ...state, completed, dismissed: false, replay: true });
          }}
        >
          Replay tutorial
        </button>
        <p>
          Guidance follows your current progress. Purchases and assignments are
          always yours.
        </p>
      </details>
    </>
  );
}
