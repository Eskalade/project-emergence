# P6 implementation contract — 15 December 2026

Owner authorised P6: unique habitat discoveries/progression, smoother learned operation, faster training, and live adoption only after checks. Preserve P1–P5 and no offline progress. This document records the implementation choices before tuning; coefficients remain playtest targets.

## Scope and task brief

Task: distinct expedition progression plus evaluated, reversible learned control. Backlog L3/P6. Approved by owner's 15 December message (D34 to be recorded). Touch points: typed habitat/discovery content, deterministic simulation, save migration/validation, learning/evaluation, background worker, habitat UI and meaningful engine/browser tests. Out of scope: automatic construction/research, mandatory resets, later eras, new dependencies or deployment.

Three tide-specific field surveys require funded expedition effort; basic explorers cannot earn them. All three unlock a player-funded sheltered-lagoon project (initial proposed cost 80 nutrients / 40 energy / 5 biomass). Completion opens a calmer foraging zone, not a free resource payout or a prestige reset. Manual/fixed/learned teams earn surveys under identical accounting; simulated surveys never transfer to the live colony. Existing saves/achievements remain intact.

## Protocol v2 reservation — before tuning

P5 holdout is known. Reserve v2 training IDs 10000–10999, development IDs 20000–20011, and new final holdout IDs 90000–90011. Do not inspect final holdout until selecting settings on development data. Subsequent tuning needs another newly reserved holdout. Record failures and raw outcomes.

Initial smoothing design: learned actions held for 15 seconds; manual overrides remain immediate, spending safeguards run every quarter-second. Previous action is observed when switching has a score cost. Compare against the original fixed policy, a stronger survey-aware fixed baseline, established policy when available, static actions and legacy basic exploration. Fixed controllers retain their existing five-second decision cadence.

Preselected adoption criteria: full versioned evaluation; at least 5% mean objective improvement over both survey-aware fixed and established; discoveries at least as good as both; insight at least 95% of both; interruptions no more than baseline +2 seconds; switches no more than baseline +1; all ending stocks above protected floors; no paired objective collapse exceeding 20% against the stronger baseline. Match current build/team/goal/zone/limits/whole-population context and supported starting supply range at adoption. Reject stale, incomplete, nonfinite, corrupt or failed evidence. Do not relax gates to enable a demo.

A passing relative comparison alone is insufficient when the base colony is unsustainable. Reversion, manual takeover, unknown-state fallback, context change and save/reload must be verified before enabling adoption. No online learning or random exploration while deployed.

## Profiling and execution

Profile v1 before changing its hot paths. Optimize repeated cloning/derived calculations without changing quarter-second economics; verify partitioning, immutability and direct-kernel equivalence. Use a worker if measurements justify it, not timers that merely hide delays. Main UI receives bounded progress/checkpoints, with pause/resume/cancel and no work while hidden/closed. Model tables are immutable during live use and must not be deep-cloned every simulation step. Record end-to-end and CPU timings rather than promising a universal time.

## Evidence and handoff

Run meaningful discovery/payment, project atomicity, zone, save, learning/dwell, comparison, adoption/reversion and performance checks. Preserve old protocol evidence in LEARNING_EXPERIMENT; write current protocol/results separately. Update STATUS, DECISIONS, BACKLOG, DESIGN and RESEARCH. No fun claim without owner playtest; give a short playable sequence and state limitations.

## Outcome and continuation

Implemented under D34; see [P6_RESULTS](P6_RESULTS.md) and [STATUS](STATUS.md). All reference candidates fail qualification, so adoption remains disabled for them. Final v2 IDs are now known. Do not tune against them; reserve a new holdout first. The implementation includes guarded, reversible deployment paths exercised with explicitly synthetic positive evidence, not a shipped qualified model. The lagoon and manual/fixed route are playable independently of learning. Numeric choices remain provisional pending owner playtest.
