#!/usr/bin/env bash
# Stop hook for unattended lane sessions (see "Working unattended" in docs/lanes/README.md).
# When a cloud session is about to end its turn, this tells it to keep working instead. It runs in cloud sessions only
# (CLAUDE_CODE_REMOTE=true), so interactive sessions on a person's own machine are not affected. There is no clock, date or
# timer in here: the only things that end a lane are the off switch and a usage limit at 98% (weekly or five-hour), which leaves the
# pause file .claude/USAGE-PAUSE in place (see "Usage limits: stop at 98%" in docs/lanes/README.md).
#
# Off switch: create the file .claude/STOP (touch .claude/STOP). Remove it to run again.
# A session that only talks is released (see idle_release below): after two re-prompts in a row with no tool call, the turn ends.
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
# A checkout that only coordinates other sessions (restarts them, relays messages) has no lane and no backlog, so the keep-working message
# does not apply to it and every block is a failed loop. Creating .git/lane-manager in that checkout (never committed, like lane-waiting)
# lets its turns end. Lane checkouts never have the file, so they behave as before.
if [ -n "$waitdir" ] && [ -e "$waitdir/lane-manager" ]; then exit 0; fi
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
# A session waiting on a person answers in text, and another block only makes it answer again, every few seconds, spending usage with no end
# (these sessions raise Claude Code's own cap on consecutive blocks to 5000). So count the re-prompts in a row in which the session called no
# tool: at IDLE_LIMIT, let the turn end. A lane doing work calls tools after every block, so its count stays at 0. A new turn (stop_hook_active
# false) starts the count again. The count, the transcript size and its path are kept in .git/lane-idle. Any failure to read the input or the
# transcript counts as work, so the hook keeps its old behaviour.
IDLE_LIMIT=2
idle_release() {
  local transcript state size count=0 prev_count prev_size prev_path
  [ -n "$waitdir" ] && command -v jq >/dev/null 2>&1 || return 1
  transcript="$(printf '%s' "$1" | jq -r '.transcript_path // empty' 2>/dev/null)"
  [ -n "$transcript" ] && [ -r "$transcript" ] || return 1
  state="$waitdir/lane-idle"
  size="$(wc -c < "$transcript" | tr -d ' ')"
  if [ "$(printf '%s' "$1" | jq -r '.stop_hook_active' 2>/dev/null)" = "true" ] && [ -r "$state" ]; then
    read -r prev_count prev_size prev_path < "$state"
    if [ "$prev_path" = "$transcript" ] && [ "$size" -ge "$prev_size" ] 2>/dev/null; then
      tail -c "+$((prev_size + 1))" "$transcript" | grep -F '"type":"tool_use"' >/dev/null || count=$((prev_count + 1))
    fi
  fi
  printf '%s %s %s\n' "$count" "$size" "$transcript" > "$state" 2>/dev/null || return 1
  [ "$count" -ge "$IDLE_LIMIT" ]
}
if idle_release "$input"; then exit 0; fi
# One line, with no double quotes or backslashes, so it can be printed as JSON without a JSON tool.
reason='NO NEW GAMES (owner, 2026-12-23): no lane makes a new game or mini-game, not even a Boost or variant of an existing one; drop a half-built one. Work only on what already exists. Keep working. This repo runs unattended: nobody is watching and no person will answer, so do not end your turn, do not ask questions and do not wait for a reply or a clock. Read the Working unattended section of docs/lanes/README.md and your lane notes in docs/lanes, then do the next item of your lane goal: build it, verify it (simulator or smoke test), commit, merge origin/main, push your lane branch and fast-forward main. When a section of the backlog is done, merge it to main at once and start the next section in the same turn. If an item is blocked, resolve the block yourself and do another item meanwhile: a file another lane owns is yours to change when it unblocks your item, and a decision is yours to make (see Blocked items: resolve them yourself in docs/lanes/README.md). Never idle: a lane always has work. If no unblocked item is left in your queue, take the first item of the Vision list in your lane notes, or write at least five new ones from your lane goal if it is empty, put it in the queue with the check that will prove it, and start it now (see Never idle in docs/lanes/README.md). Person-only items never block the lane. The usage limit (weekly or five-hour) at 98% is the other stop: then run node tools/lane/usage-pause.cjs pause with the limit, and schedule the wake-up it prints (see Usage limits: stop at 98% in docs/lanes/README.md). To stop on purpose, create the file .claude/STOP. If you are only waiting on a person who is in this conversation (they stopped your work, or you asked something only they can answer), reply in one line and call no tool: after two such replies this hook lets the turn end.'
printf '{"decision":"block","reason":"%s"}\n' "$reason"
