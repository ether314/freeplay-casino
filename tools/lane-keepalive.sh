#!/usr/bin/env bash
# Stop hook for unattended lane sessions (see "Working unattended" in docs/lanes/README.md).
# When a cloud session is about to end its turn, this tells it to keep working instead. It runs in cloud sessions only
# (CLAUDE_CODE_REMOTE=true), so interactive sessions on a person's own machine are not affected. There is no clock, date or
# timer in here: the only things that end a lane are the off switch and a usage limit at 98% (weekly or five-hour), which leaves the
# pause file .claude/USAGE-PAUSE in place (see "Usage limits: stop at 98%" in docs/lanes/README.md).
#
# Off switch: create the file .claude/STOP (touch .claude/STOP). Remove it to run again.
# Idle marker: when every open item needs a person or has been tried twice, the lane runs node tools/lane/idle.cjs --lane <name> "<reason>" (it
# checks the Blocked section of the lane notes) and this hook lets the turn end until the
# owner's next message (the marker is .git/lane-idle; tools/lane/continue-hook.sh removes it). That is how a lane with nothing to do stops
# without a loop.
# Loop cap: this hook blocks at most LANE_LOOP_LIMIT times (default 10) without new code. The count resets when the lane commits outside
# docs/ and CHANGELOG.md, so a lane that ships keeps being kept working, while a stuck lane stops after the cap. The count is kept in
# .git/lane-keepalive-count (never committed); delete that file to start a new run.
# A session goal (/goal) is left to its own stop check: while one is set, this hook lets the turn end, because a block here ends the turn as
# "a hook ended the turn" and pauses the goal. The hook reads the goal from the session transcript (see goal_active below).
input="$(cat)" # the hook input (JSON): transcript_path is the session transcript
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
# A session goal is active when the last goal_status attachment in the transcript is not met. The goal writes one with met false each turn
# it is set, and one with met true when it is met or cleared; the goal reads the transcript the same way. Any failure to read it (no jq, no
# transcript, no record) counts as no goal, so the hook keeps its old behaviour.
goal_active() {
  local transcript status
  command -v jq >/dev/null 2>&1 || return 1
  transcript="$(printf '%s' "$1" | jq -r '.transcript_path // empty' 2>/dev/null)"
  [ -n "$transcript" ] && [ -r "$transcript" ] || return 1
  # The newest record is near the end of the file; read the tail first, then the whole file only if the tail has none.
  status="$(tail -c 67108864 "$transcript" 2>/dev/null | grep -F '"attachment":{"type":"goal_status"' | tail -n 1)"
  [ -n "$status" ] || status="$(timeout 5 grep -F '"attachment":{"type":"goal_status"' "$transcript" 2>/dev/null | tail -n 1)"
  [ -n "$status" ] || return 1
  [ -n "$(printf '%s' "$status" | jq -r 'select(.type == "attachment") | .attachment | select((.met or .failed) | not) | .condition // empty' 2>/dev/null)" ]
}
if goal_active "$input"; then exit 0; fi
# The lane has said every open item is blocked (node tools/lane/idle.cjs "<reason>"): let the turn end. The marker is .git/lane-idle (never
# committed). The owner's next message removes it (tools/lane/continue-hook.sh), so a "continue" or a scheduled run starts the lane again.
if [ -n "$waitdir" ] && [ -s "$waitdir/lane-idle" ]; then exit 0; fi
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
reason='Keep working. This repo runs unattended: nobody is watching and no person will answer, so do not end your turn, do not ask questions and do not wait for a reply or a clock. Read the Working unattended section of docs/lanes/README.md and your lane notes in docs/lanes, then do the next item of your lane goal: build it, verify it (simulator or smoke test), commit, merge origin/main, push your lane branch and fast-forward main. When a section of the backlog is done, merge it to main at once and start the next section in the same turn. If an item is blocked, resolve the block yourself and do another item meanwhile: a file another lane owns is yours to change when it unblocks your item, and a decision is yours to make (see Blocked items: resolve them yourself in docs/lanes/README.md). Only when every open item needs a person, or has been tried twice, write each one in the Blocked section of your lane notes as Person-only or Tried, ship the notes, then run node tools/lane/idle.cjs --lane with your lane name and a one-line reason: this hook then lets the turn end until the owner writes again. The usage limit (weekly or five-hour) at 98% is the other stop: then run node tools/lane/usage-pause.cjs pause with the limit, and schedule the wake-up it prints (see Usage limits: stop at 98% in docs/lanes/README.md). To stop on purpose, create the file .claude/STOP.'
printf '{"decision":"block","reason":"%s"}\n' "$reason"
