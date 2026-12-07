# Keeper notes

The keeper is not a lane. Its one job (the owner's instruction, 2026-11-29) is to keep two sessions working and to
resolve what blocks them. It takes no lane backlog items and ships nothing to `main`.

| Session | Lane | Branch | Stall after |
|---|---|---|---|
| Slot machine visual enhancement (`session_012jwT7qZy3RQnN8L9j4cBrQ`) | art | `claude/festive-wright-aizz9r` | 75 min |
| Casino-themed UI redesign (`session_012jwT7ncos1Gh3heyV8ffsx`) | ui | `claude/lucid-wright-h5lqqn` | 45 min |

## How it waits (and why it costs almost nothing)

A working lane pushes a commit every few minutes (measured 2026-11-29: art mean 3.7 min, longest gap 35; ui mean 1.5,
longest gap 7). So the keeper watches git, not the sessions:

```bash
cd /home/user/freeplay-casino && exec bash tools/lane/keeper-watch.sh claude/festive-wright-aizz9r:75 claude/lucid-wright-h5lqqn:45
```

Run it as one background command with the longest background time limit (2 hours). It writes its pid to
`.git/lane-waiting`, so the Stop hook lets the turn end, and the keeper spends no tokens until the watcher exits.

- Exit 0 (no stall in 110 minutes): start it again, reply in one line, end the turn.
- Exit 3 (a branch stalled): `get_session` on that session only. If it is idle or waiting on a lane decision, send it one
  message (priority `next`) to continue its queue. If it waits on the owner, tell it to park the item as `Person-only:`
  and continue. Then start the watcher again with `KEEPER_SINCE=$(date +%s)` so the lane gets a full window. If the same
  branch stalls again after a nudge, tell the owner and do not nudge a third time.
- Exit 5 (fetch failed six times): check the network once, then start it again.
- A `STOP` or `USAGE-PAUSE` file on `main` pauses the lanes on purpose. The watcher reports no stall then, and the keeper
  touches neither file.

## Safety net

One scheduled task ("Keeper: slot and UI sessions", every three hours) fires into the keeper session. If the pid in
`.git/lane-waiting` is alive it answers "watch alive" and ends; if the container restarted and the watcher is gone, it
starts the watcher again.

## Open for the owner

- The finance-sheet request pasted into the slot session (2026-11-29 18:36 UTC) needs the report figures and edit access
  to the sheet. It is not done. The keeper told the session to record it as `Person-only:`; as of 18:52 UTC that line
  is not on `main` yet.
- The numbered lane sessions 1 to 5 hold a local `.claude/STOP`. The keeper leaves the off switch alone.
- The slot session (`session_012jwT7qZy3RQnN8L9j4cBrQ`) is disconnected and idle on `claude/festive-wright-aizz9r`
  (tip `ab8e4fe0e`, 08:14 UTC on 2026-12-05). It stalled again at 09:29 UTC after the one nudge, so the keeper has not
  nudged it a third time. It needs the owner to reconnect the session in the Claude app. Its status still reads
  "pin probes running", which a disconnected worker cannot finish.

## Stall log

- 2026-12-03 21:58 UTC: slot branch stalled while the session was disconnected and waiting on a 1440x900 sweep. One
  nudge; the branch committed at 04:09 on 2026-12-04.
- 2026-12-04 05:29 UTC: slot branch stalled again during a background band run. A one-off 120-minute watcher covered
  that run only; the standard 75-minute limit was restored after it passed.
- 2026-12-05 08:09 UTC: slot branch idle 78 of 75 minutes. Session disconnected, reporting "1366x768 grid probes
  running". One nudge; it committed the merge at 08:14.
- 2026-12-05 09:29 UTC: slot branch idle 75 of 75 minutes again. The session is disconnected with no unpushed work.
  Because the stall came after the nudge, the owner was told and the slot branch was not nudged again. The watcher was
  not restarted with `KEEPER_SINCE` for the slot branch, since that would hide the stall. The UI branch is watched on its
  own.
- 2026-12-07 04:20 UTC: UI branch idle 45 of 45 min (tip `c25ddf3a5`, 03:34). The session is disconnected with status
  `need_input`: it waits for a token budget to be restored, then a "continue" from the owner, to resume item 2. It was
  not nudged, because a nudge would have it spend tokens the owner has not restored. Owner action needed: restore that
  budget or tell the session to continue, and reconnect the slot session. Neither branch is watched until then.
- 2026-12-07 07:23 UTC: safety-net trigger found the watcher dead (no live pid in `.git/lane-waiting`). It was not
  restarted: both branches are already past their limits on owner action (UI idle since 03:34, slot since 12-05 08:14),
  so a watcher would exit 3 at once with nothing new to report. Restart it with the command above, with no
  `KEEPER_SINCE`, once the owner reconnects the slot session or restores the UI budget. Until then the safety net only
  records "dead".
- 2026-12-07 07:40 UTC: both heads unchanged (slot `ab8e4fe0e`, UI `c25ddf3a5`). The session list shows the slot session
  as `review_ready` (its goal is reported met, so it may need a review rather than a restart) and the UI session as
  blocked with the owner's next step: "restore token budget, then say continue to resume item 2 from cursor dicerun".
  Nothing was sent to either session.
