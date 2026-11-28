#!/usr/bin/env bash
# Stop hook for unattended lane sessions (see "Working unattended" in docs/lanes/README.md).
# When a cloud session is about to end its turn, this tells it to keep working instead. It runs in cloud sessions only
# (CLAUDE_CODE_REMOTE=true), so interactive sessions on a person's own machine are not affected. There is no clock, date or
# timer in here: the only things that end a lane are the off switch and a usage limit at 98% (weekly or five-hour), which leaves the
# pause file .claude/USAGE-PAUSE in place (see "Usage limits: stop at 98%" in docs/lanes/README.md).
#
# Off switch: create the file .claude/STOP (touch .claude/STOP). Remove it to run again.
# Loop cap: this hook blocks at most LANE_LOOP_LIMIT times (default 10) without new code. The count resets when the lane commits outside
# docs/ and CHANGELOG.md, so a lane that ships keeps being kept working, while a stuck lane stops after the cap. The count is kept in
# .git/lane-keepalive-count (never committed); delete that file to start a new run.
cat > /dev/null # the hook input is not needed
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
[ -e "$root/.claude/STOP" ] && exit 0
[ -e "$root/.claude/USAGE-PAUSE" ] && exit 0
# A background check the lane is waiting for: while the pid written to .git/lane-waiting is alive, let the turn end (its completion notice wakes the
# session). Once the pid has exited, keep the lane working so it reads the result and deletes the file. The file lives in .git/, never committed.
waitdir="$(git -C "$root" rev-parse --absolute-git-dir 2>/dev/null)"
waitfile="$waitdir/lane-waiting"
# Outside a git repo there is no .git/ to read: skip the check rather than read /lane-waiting at the filesystem root.
if [ -n "$waitdir" ] && [ -s "$waitfile" ] && kill -0 "$(cat "$waitfile")" 2>/dev/null; then exit 0; fi
# The loop cap: count the blocks in this checkout's .git directory, and stop blocking once the count reaches the limit.
limit="${LANE_LOOP_LIMIT:-10}"
case "$limit" in ''|*[!0-9]*) limit=10 ;; esac
gitdir="$(git -C "$root" rev-parse --absolute-git-dir 2>/dev/null)"
countfile="${gitdir:-$root/.claude}/lane-keepalive-count"
# The last commit outside docs/ and CHANGELOG.md: new code resets the count.
progress="$(git -C "$root" log -1 --format=%H origin/main..HEAD -- . ':!docs' ':!CHANGELOG.md' 2>/dev/null)"
count=0
stored_progress=""
if [ -s "$countfile" ]; then
  stored_progress="$(sed -n 1p "$countfile" 2>/dev/null)"
  count="$(sed -n 2p "$countfile" 2>/dev/null)"
fi
case "$count" in ''|*[!0-9]*) count=0 ;; esac
[ "$stored_progress" = "$progress" ] || count=0
[ "$count" -ge "$limit" ] && exit 0
printf '%s\n%s\n' "$progress" $((count + 1)) > "$countfile" 2>/dev/null
# One line, with no double quotes or backslashes, so it can be printed as JSON without a JSON tool.
reason='Keep working. This repo runs unattended: nobody is watching and no person will answer, so do not end your turn, do not ask questions and do not wait for a reply or a clock. Read the Working unattended section of docs/lanes/README.md and your lane notes in docs/lanes, then do the next item of your lane goal: build it, verify it (simulator or smoke test), commit, merge origin/main, push your lane branch and fast-forward main. When a section of the backlog is done, merge it to main at once and start the next section in the same turn. If an item is blocked, do another one. The usage limit (weekly or five-hour) at 98% is the other stop: then run node tools/lane/usage-pause.cjs pause with the limit, and schedule the wake-up it prints (see Usage limits: stop at 98% in docs/lanes/README.md). To stop on purpose, create the file .claude/STOP.'
printf '{"decision":"block","reason":"%s"}\n' "$reason"
