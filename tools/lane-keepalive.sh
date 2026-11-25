#!/usr/bin/env bash
# Stop hook for unattended lane sessions (see "Working unattended" in docs/lanes/README.md).
# When a cloud session is about to end its turn, this tells it to keep working instead. It runs in cloud sessions only
# (CLAUDE_CODE_REMOTE=true), so interactive sessions on a person's own machine are not affected. The only clock in here is the `reset:`
# line of the usage pause file .claude/USAGE-PAUSE (UTC): once that time has passed, the pause is over and the lane keeps working. The off
# switch, and a pause with no parseable reset time (`reset: unknown`), still end a lane (see "Usage limits: stop at 98%" in docs/lanes/README.md).
#
# Off switch: create the file .claude/STOP (touch .claude/STOP). Remove it to run again.
# Loop cap: this hook blocks at most LANE_LOOP_LIMIT times per checkout (default 10). After that it lets the turn end. The count is
# kept in .git/lane-keepalive-count (never committed); delete that file to start a new run.
cat > /dev/null # the hook input is not needed
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
[ -e "$root/.claude/STOP" ] && exit 0
# A usage pause holds the lane until the UTC time on its `reset:` line has passed. After that the pause is over, and the lane is asked to
# read both usage figures, delete the file and carry on. A pause with `reset: unknown`, or with no parseable reset line, holds until the file is removed.
pause="$root/.claude/USAGE-PAUSE"
expired=""
if [ -e "$pause" ]; then
  reset="$(sed -n 's/^reset: *//p' "$pause" | head -n 1)"
  resetts=""
  [ -n "$reset" ] && resetts="$(date -u -d "$reset" +%s 2>/dev/null)" || resetts=""
  if [ -n "$resetts" ] && [ "$(date -u +%s)" -ge "$resetts" ]; then expired=1; else exit 0; fi
fi
# A background check the lane is waiting for: while the pid written to .git/lane-waiting is alive, let the turn end (its completion notice wakes the
# session). Once the pid has exited, keep the lane working so it reads the result and deletes the file. The file lives in .git/, never committed.
waitfile="$(git -C "$root" rev-parse --absolute-git-dir 2>/dev/null)/lane-waiting"
if [ -s "$waitfile" ] && kill -0 "$(cat "$waitfile")" 2>/dev/null; then exit 0; fi
# The loop cap: count the blocks in this checkout's .git directory, and stop blocking once the count reaches the limit.
limit="${LANE_LOOP_LIMIT:-10}"
case "$limit" in ''|*[!0-9]*) limit=10 ;; esac
gitdir="$(git -C "$root" rev-parse --absolute-git-dir 2>/dev/null)"
countfile="${gitdir:-$root/.claude}/lane-keepalive-count"
count=0
if [ -s "$countfile" ]; then count="$(cat "$countfile" 2>/dev/null)"; fi
case "$count" in ''|*[!0-9]*) count=0 ;; esac
[ "$count" -ge "$limit" ] && exit 0
echo $((count + 1)) > "$countfile" 2>/dev/null
# One line, with no double quotes or backslashes, so it can be printed as JSON without a JSON tool.
reason='Keep working. This repo runs unattended: nobody is watching and no person will answer, so do not end your turn, do not ask questions and do not wait for a reply or a clock. Read the Working unattended section of docs/lanes/README.md and your lane notes in docs/lanes, then do the next item of your lane goal: build it, verify it (simulator or smoke test), commit, merge origin/main, push your lane branch and fast-forward main. When a section of the backlog is done, merge it to main at once and start the next section in the same turn. If an item is blocked, do another one. The usage limit (weekly or five-hour) at 98% is the other stop: then write the pause file .claude/USAGE-PAUSE (see Weekly usage limit in docs/lanes/README.md). To stop on purpose, create the file .claude/STOP.'
if [ -n "$expired" ]; then
  reason='The usage pause has reached its reset time, so the lane resumes. Read both usage figures first. If every limit the pause file names is below 98%, or a figure is not visible (say so at the top of your lane notes log), delete .claude/USAGE-PAUSE, commit the deletion to main with node tools/lane/ship.cjs, and continue from your lane notes. If a figure is still at 98%, keep the pause in place and end the turn. Do not ask questions and do not wait for a reply.'
fi
printf '{"decision":"block","reason":"%s"}\n' "$reason"
