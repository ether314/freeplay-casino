#!/usr/bin/env bash
# Stop hook for unattended lane sessions (see "Working unattended" in docs/lanes/README.md).
# When a cloud session is about to end its turn, this tells it to keep working instead. It runs in cloud sessions only
# (CLAUDE_CODE_REMOTE=true), so interactive sessions on a person's own machine are not affected. There is no clock, date or
# timer in here: the only things that end a lane are the off switch and a usage limit at 98% (weekly or five-hour), which leaves the
# pause file .claude/USAGE-PAUSE in place (see "Usage limits: stop at 98%" in docs/lanes/README.md). A five-hour pause resumes by itself at
# its restart time (tools/lane/usage-pause.cjs resume, run from here).
#
# Off switch: create the file .claude/STOP (touch .claude/STOP). Remove it to run again.
cat > /dev/null # the hook input is not needed
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
[ -e "$root/.claude/STOP" ] && exit 0
# A usage pause: a five-hour pause ends at its restart time, so a lane whose window has reset carries on by itself (item 198). The
# script removes the file only then; a pause that names weekly, or a five-hour pause before its restart time, stays in place and the turn ends.
if [ -e "$root/.claude/USAGE-PAUSE" ]; then
  if CLAUDE_PROJECT_DIR="$root" node "$root/tools/lane/usage-pause.cjs" resume >/dev/null 2>&1; then
    printf '{"decision":"block","reason":"The five-hour usage window has reset, so .claude/USAGE-PAUSE was removed. Commit the deletion (git rm .claude/USAGE-PAUSE), ship it with node tools/lane/ship.cjs, and continue from the lane notes: take the next backlog item."}\n'
  fi
  exit 0
fi
# A background check the lane is waiting for: while the pid written to .git/lane-waiting is alive, let the turn end (its completion notice wakes the
# session). Once the pid has exited, keep the lane working so it reads the result and deletes the file. The file lives in .git/, never committed.
waitfile="$(git -C "$root" rev-parse --absolute-git-dir 2>/dev/null)/lane-waiting"
if [ -s "$waitfile" ] && kill -0 "$(cat "$waitfile")" 2>/dev/null; then exit 0; fi
# One line, with no double quotes or backslashes, so it can be printed as JSON without a JSON tool.
reason='Keep working. This repo runs unattended: nobody is watching and no person will answer, so do not end your turn, do not ask questions and do not wait for a reply or a clock. Read the Working unattended section of docs/lanes/README.md and your lane notes in docs/lanes, then do the next item of your lane goal: build it, verify it (simulator or smoke test), commit, merge origin/main, push your lane branch and fast-forward main. When a section of the backlog is done, merge it to main at once and start the next section in the same turn. If an item is blocked, do another one. The usage limit (weekly or five-hour) at 98% is the other stop: then write the pause file .claude/USAGE-PAUSE (see Weekly usage limit in docs/lanes/README.md). To stop on purpose, create the file .claude/STOP.'
printf '{"decision":"block","reason":"%s"}\n' "$reason"
