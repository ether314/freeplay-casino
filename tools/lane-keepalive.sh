#!/usr/bin/env bash
# Stop hook for unattended lane sessions (see "Working unattended" in docs/lanes/README.md).
# When a cloud session is about to end its turn, this tells it to keep working instead. It runs in cloud sessions only
# (CLAUDE_CODE_REMOTE=true), so interactive sessions on a person's own machine are not affected. The only clock in here is the
# reset time of a usage pause: the things that end a lane are the off switch and a usage limit at 98% (weekly or five-hour), which
# leaves the pause file .claude/USAGE-PAUSE in place (see "Usage limits: stop at 98%" in docs/lanes/README.md). When the window in
# that file has reset, the hook sends the lane back to work and asks it to read the figures first.
#
# Off switch: create the file .claude/STOP (touch .claude/STOP). Remove it to run again.
cat > /dev/null # the hook input is not needed
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
[ -e "$root/.claude/STOP" ] && exit 0
# A usage pause (see "Usage limits: stop at 98%" in docs/lanes/README.md). While it is in force the turn may end. It ends by itself when the window
# it names has reset: the time on its reset: line, or five hours after its stopped: line when the display gave no reset time. No readable time keeps
# the pause in force. After the reset the turn is blocked once, with a note to read both figures and clear the file only if every limit is below 98%.
pause="$root/.claude/USAGE-PAUSE"
if [ -e "$pause" ]; then
  now=$(date -u +%s)
  reset=$(sed -n 's/^reset: *//p' "$pause" | head -n 1)
  stopped=$(sed -n 's/^stopped: *//p' "$pause" | head -n 1)
  resume=""
  [ -n "$reset" ] && [ "$reset" != unknown ] && resume=$(date -u -d "$reset" +%s 2>/dev/null)
  if [ -z "$resume" ]; then
    started=$(date -u -d "$stopped" +%s 2>/dev/null)
    [ -n "$started" ] && resume=$((started + 5 * 3600))
  fi
  if [ -z "$resume" ] || [ "$now" -lt "$resume" ]; then exit 0; fi
  reason='The usage window has reset: the reset time in .claude/USAGE-PAUSE has passed. Read both usage figures now. If a figure is not visible, work as usual. If every limit is below 98%, delete .claude/USAGE-PAUSE, commit the deletion to main and continue from the lane notes. If a limit is still at 98%, keep the file, update its stopped and reset lines, schedule a wake-up at the new reset time and end the turn.'
  printf '{"decision":"block","reason":"%s"}\n' "$reason"
  exit 0
fi
# A background check the lane is waiting for: while the pid written to .git/lane-waiting is alive, let the turn end (its completion notice wakes the
# session). Once the pid has exited, keep the lane working so it reads the result and deletes the file. The file lives in .git/, never committed.
gitdir="$(git -C "$root" rev-parse --absolute-git-dir 2>/dev/null)"
waitfile="$gitdir/lane-waiting"
if [ -n "$gitdir" ] && [ -s "$waitfile" ] && kill -0 "$(cat "$waitfile")" 2>/dev/null; then exit 0; fi
# One line, with no double quotes or backslashes, so it can be printed as JSON without a JSON tool.
reason='Keep working. This repo runs unattended: nobody is watching and no person will answer, so do not end your turn, do not ask questions and do not wait for a reply or a clock. Read the Working unattended section of docs/lanes/README.md and your lane notes in docs/lanes, then do the next item of your lane goal: build it, verify it (simulator or smoke test), commit, merge origin/main, push your lane branch and fast-forward main. When a section of the backlog is done, merge it to main at once and start the next section in the same turn. If an item is blocked, do another one. The usage limit (weekly or five-hour) at 98% is the other stop: then write the pause file .claude/USAGE-PAUSE (see Usage limits: stop at 98% in docs/lanes/README.md). To stop on purpose, create the file .claude/STOP.'
printf '{"decision":"block","reason":"%s"}\n' "$reason"
