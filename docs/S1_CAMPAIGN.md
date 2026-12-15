# S1 campaign compatibility and transition

Implemented under D43 on15 December2026. This is the save/chapter foundation, not completed settlement gameplay or the final Evolve-inspired evolution sequence. S2 presents the shorter origins; S3 supplies human simulation/buildings. No deployment is included.

S2 update: [S2_ORIGINS](S2_ORIGINS.md) adds optional route metadata and protects pre-S2 schema2 originals. Existing campaigns retain legacy access; new/reset ones use the short route. The notes below record S1's original foundation and verification.

## Contract

- Canonical exports/writes use schema2. Schema1 files still validate and migrate through the same loader; they become Legacy origins and may explicitly continue without satisfying the new three-structure gate. Unsupported versions and invalid nested human/model data are rejected before replacement.
- Keep `economy` as the complete biological EconomyState. Add `campaign` with activeChapter, originRoute, originsComplete and nullable human state. Biological resource IDs, habitat/progress/history, unknown earned content IDs and learned/previous policy slots are preserved. Existing optional-map/history/time normalisation remains in effect. Nothing is relabelled into human resources.
- Fresh schema2 campaigns use the standard route. Membrane+Ribosome+Colony ownership qualifies for the transition; completion is recorded in saves. Existing legacy saves qualify immediately. The player chooses Continue; no load automatically enters humanity.
- Human initial state is a separate typed camp:6 people,60 food,20 wood,0 stone/knowledge, housing6,2 foragers/1 woodcutter with3 unassigned. Worker slots, counters, tutorial fields and quarter-step remainder are validated. These are saved starting values from the proposed plan; S1 does not simulate them or claim tested human balance.
- Returning to an existing camp reuses its saved state. Rapid clicks, reload, full-campaign import and repeated returns do not add starter resources. Archived biology is untouched by the transition itself.
- Human chapter is explicitly labelled unfinished: no production/construction. Biological ticking stops there and the mounted lab worker is terminated; its last acknowledged saved checkpoint is retained and resumes only by explicit user action after returning. Chapter switching resets the monotonic clock boundary, so there is no catch-up. No human policy adoption exists.

## Storage and recovery

The storage/Web Lock identity remains `emergence/economy/v1` deliberately, despite payload schema2. Changing that identity would let old and new tabs write different supposed current saves. Existing tabs continue to serialize ownership through the same lock. Older code rejects schema2 rather than reading it as an old colony.

| Key                                    | Behavior                                                                               |
| -------------------------------------- | -------------------------------------------------------------------------------------- |
| emergence/economy/v1                   | Validated current full campaign                                                        |
| emergence/economy/v1/backup            | Previous valid full save, or old-format save until next rotation                       |
| emergence/economy/v1/schema-1-original | Exact original raw bytes, written before replacing a legacy primary                    |
| same original prefix /2, /3, etc.      | Distinct old files imported later; identical bytes reuse their archive                 |
| emergence/economy/v1/before-reset      | Whole campaign immediately before confirmed reset                                      |
| emergence/economy/v1/rejected/...      | Preserved corrupt/unsupported primary before explicit backup recovery                  |
| emergence/rehearsal/v1, /v2, /v3       | Kept through migration/transition/import; cleared only by explicit reset/discard rules |

Original-format archives are never rotated by autosave or reset. Export original save downloads the first original exactly, including while a corrupt primary blocks play; later archived raw versions remain stored under their indexed keys. Current exports and the pre-reset download include both chapters. Unfinished rehearsal jobs remain separate from campaign exports, as before.

All inputs and known-good backups are validated before the first write. Commit operations snapshot affected keys, write protective copies before the primary and roll back completed operations when storage throws. If rollback itself fails, do not replace the newest pre-reset/original safety copies with older data; keep open progress/export access and report the failure. This is best-effort recovery across browser-storage failures, not a multi-key database transaction or a crash-proof/cloud backup guarantee.

A failed migration/archive leaves the raw primary in place and the live colony exportable. Failed transition keeps the current chapter. Failed imports retain current campaign and backup. Explicit recovery keeps rejected bytes and the valid backup. No error falls back to silently saving a new colony over damaged progress.

## Verification and limitations

Meaningful tests cover all three fresh gates, legacy bypass without extra grinding, repeat-safe camp creation, exact raw archive/export, multiple originals, rich qualified-policy and previous-slot/history retention, schema rejection, worker conservation, full-campaign import/export/reset/recovery, quota/partial rollback failures, paused biology/training and browser lock transfer into a human save. New assertions account for pre-existing default-field normalisation instead of treating added empty history/zero clock as progress loss.

A real measured v3 sustainable policy from the existing holdout artifact is used for preservation tests; it is not retrained or requalified on new data. No trial reward leaks into human stocks and no learner/accounting/content balance has changed. The worker bundle remains unchanged.

Exact final check results and branch handoff are in STATUS and the PR. S1 browser captures are separate from historical P7 captures; generated overwrites of historical images are restored. No existing user browser save was used for tests.

## Next package

S2: present a brief Evolve-inspired evolution sequence culminating in people, with most content after that transition; compact buttons and short contextual prompts. Keep legacy access and canonical schema2 contracts. S3: implement the human camp kernel against this saved foundation; add actual flow/cap/arrival rules and tests rather than treating initial worker assignments as functioning production. Further schema defaults must be migrated, not inferred by relabelling archived biology.
