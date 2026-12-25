# L6.3 · Changing Council priorities

Owner requested evolving settlement playtests, compact feedback and easier switching, context updates and merge. Test the L6.2 repeat across changing work, preserve shared recovery and manual authority, and check the existing Chronicle on narrow and wide screens. No deployment.

## How to play

The existing Chronicle summary changes to **Iron idle** when the Council has been ready for 45 active seconds without a match. The usual 90 seconds of recovery come first. The label adds **Switch** only when a repeatable option is available. No recurring log entries, popups or new dashboard. Open the Chronicle to see why it is waiting. A different route, a smaller batch, a stalled crew, lack of space or insufficient savings can prevent a match.

- Leave the preference alone to resume when matching work returns.
- Choose **Switch repeat** on a ready option to use it now and reserve similar work. A one-time intervention ends the old preference.
- During recovery, **Change next repeat** appears only if other eligible work exists. Select a new target to change the session preference without spending the decision or restarting recovery. It can finish before the Council is ready. The preference then waits for another matching job.
- Stop at any time. The saved wait remains. Reload clears permission and keeps the last actual intervention. Fuel is always manual.

The 45-second grace period is a tuning choice. It accommodates gaps between runs. An idle label describes current activity, not a prediction that the priority should be abandoned. No automatic reprioritisation.

## What the playtests showed

In two configured 30-minute production runs with ample inputs and capacity, the player started five-batch orders on an idle line, first iron and then lumber from minute ten. The original iron repeat stayed at seven uses through minute thirty. In both runs the new cue first appeared at 11m51s. The run that switched to lumber on that cue finished with 2,132 lumber and 13 uses of the replacement. Staying on iron finished with 2,012 lumber. The extra orders consumed normal inputs. Stock includes ordinary events. This tests attention and throughput in a scripted economy. It cannot measure enjoyment.

The [phone journey](../output/retarget/idle.png) lets a paid river trip end, waits with Chronicle closed and switches directly to woodland recovery. Desktop changes the next repeat during recovery without advancing the work. Tests cover the grace boundary, smaller orders, storage pressure, automatic resumption, cancellation, stale requests, fuel exclusion and unchanged save contents.

## Handoff

See engine/counsel.ts for matching, idleReason and redirect, ui/Chronicle.tsx for compact labels, counsel.test.ts and heritage.spec.ts for regression coverage. Keep the session symbol, shared cooldown and learned-policy gates. No save schema change. Next proposed observation is whether the grace period feels right on intermittent late-game lines with long intervals between orders.
