#!/usr/bin/env bash
# Stop hook for unattended lane sessions (see "Working unattended" in docs/lanes/README.md).
# When a cloud session is about to end its turn, this tells it to keep working instead. It runs in cloud sessions only
# (CLAUDE_CODE_REMOTE=true), so interactive sessions on a person's own machine are not affected. There is no clock, date or
# timer in here: the only things that end a lane are the off switch and a usage limit at 98% (weekly or five-hour), which leaves the
# pause file .claude/USAGE-PAUSE in place (see "Usage limits: stop at 98%" in docs/lanes/README.md).
#
# Off switch: create the file .claude/STOP (touch .claude/STOP). Remove it to run again.
# Loop cap: this hook blocks at most LANE_LOOP_LIMIT times per checkout (default 10). After that it lets the turn end. The count is
# kept in .git/lane-keepalive-count (never committed); delete that file to start a new run.
cat > /dev/null # the hook input is not needed
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
[ -e "$root/.claude/STOP" ] && exit 0
# A pause at the usage limit: the five-hour window resets by itself, so a pause that names only the five-hour limit is lifted
# here once its reset time has passed and the lane keeps working. A pause that names the weekly limit, or whose reset has not
# come yet, stays in place and lets the turn end (see tools/lane/usage-pause.sh).
pause="$root/.claude/USAGE-PAUSE"
if [ -e "$pause" ]; then
  bash "$(dirname "$0")/lane/usage-pause.sh" lift "$pause" >/dev/null 2>&1 || exit 0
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
reason='Keep working. This repo runs unattended: nobody is watching and no person will answer, so do not end your turn, do not ask questions and do not wait for a reply or a clock. Read the Working unattended section of docs/lanes/README.md and your lane notes in docs/lanes, then do the next item of your lane goal: build it, verify it (simulator or smoke test), commit, merge origin/main, push your lane branch and fast-forward main. When a section of the backlog is done, merge it to main at once and start the next section in the same turn. If an item is blocked, do another one. The usage limit (weekly or five-hour) at 98% is the other stop: then write the pause file .claude/USAGE-PAUSE (see Usage limits: stop at 98% in docs/lanes/README.md). To stop on purpose, create the file .claude/STOP.'
printf '{"decision":"block","reason":"%s"}\n' "$reason"
