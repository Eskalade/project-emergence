# L6.4 · Intermittent production

Owner requested testing the Council grace period on changing late-game production, refining idle cues, context updates and merge. Compare recurring work with genuine stalls and switches. Preserve session-only consent, shared recovery, player priorities and save behaviour. No deployment.

## Player experience

The Council still recovers in 90 seconds. The 45 seconds after recovery remain the earliest idle cue. For a manufacturing repeat with no matching order, the Chronicle now allows the longest of the last three intervals between successful uses of that repeat, plus 20 seconds. Intervals over four minutes are ignored. The reminder is capped at four minutes from the last use. Switching priorities starts with no timing history. The timing rule is a heuristic, separate from the Guild learner.

A met matching stock target stays quiet until there is demand, unless matching work is queued. A production queue or outstanding target can wait up to four minutes if the line is busy. Once the normal grace expires, actionable problems on a free line use the workshop's own reasons, including a pause or missing inputs. A running order with full output storage reports that constraint before checking staffing. Existing switches, costs and authorisation rules remain unchanged. Other kinds of repeat keep their original timing.

## Measured sessions

Configured late-game settlements had sufficient inputs and storage for five-batch runs. The script placed paid orders at specified intervals and sampled the existing Chronicle signal every active second. An alert gap means at least one idle cue before the planned next order. Count and duration are separate.

| Order spacing           | Original gaps flagged | Revised gaps flagged | Original seconds visible | Revised seconds visible |
| ----------------------- | --------------------- | -------------------- | ------------------------ | ----------------------- |
| Boosters every 180s     | 10 of 10              | 1 of 10              | 450                      | 45                      |
| Circuits every 150–190s | 11 of 11              | 1 of 11              | 355                      | 15                      |

A separate, more irregular half-hour booster run with 142–223s spacing still flagged three of ten gaps for 48 seconds total. The first long gap has no prior timing evidence. Sudden slowdowns can exceed the allowance. These are simulated schedules, not measurements of human attention.

The delayed-line test checked that a 230-second interval did not suppress a real queue shortage or a paused workshop. With no further orders the cue returned exactly at 240 seconds. Switching to circuits restored the original 135-second threshold. A 25-batch run exposed a completed order incorrectly reported as stalled when storage was full. Storage now takes precedence.

Chromium exercised two villages with identical booster output. At 20 of 20 the desktop summary stayed quiet. At 20 of 30 the [phone view](../output/cadence/blocked.png) reported missing steel. Unit tests also cover demand returning and automatic resumption.

## Handoff

See src/engine/counsel.ts, counsel.test.ts and tests/e2e/heritage.spec.ts. The three timings stay inside session-only Council consent. No persistent fields, new controls, policy gate changes or offline progress. Next proposed check is how often players prefer an immediate priority switch when a fulfilled target stays quiet and another line needs help.
