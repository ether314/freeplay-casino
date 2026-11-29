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
