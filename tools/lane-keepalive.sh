#!/usr/bin/env bash
# Stop hook for unattended lane sessions (see "Working unattended" in docs/lanes/README.md).
# When a cloud session is about to end its turn, this tells it to keep working instead. It runs in cloud sessions only
# (CLAUDE_CODE_REMOTE=true), so interactive sessions on a person's own machine are not affected. There is no clock, date or
# timer in here: the only things that end a lane are the off switch and the usage limits at 98% (weekly, or the 5-hour window),
# which leave the pause file .claude/USAGE-PAUSE in place (see the usage limit sections in docs/lanes/README.md).
#
# Off switch: create the file .claude/STOP (touch .claude/STOP). Remove it to run again.
cat > /dev/null # the hook input is not needed
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
[ -e "$root/.claude/STOP" ] && exit 0
[ -e "$root/.claude/USAGE-PAUSE" ] && exit 0
# One line, with no double quotes or backslashes, so it can be printed as JSON without a JSON tool.
reason='Keep working. This repo runs unattended: nobody is watching and no person will answer, so do not end your turn, do not ask questions and do not wait for a reply or a clock. Read the Working unattended section of docs/lanes/README.md and your lane notes in docs/lanes, then do the next item of your lane goal: build it, verify it (simulator or smoke test), commit, merge origin/main, push your lane branch and fast-forward main. When a section of the backlog is done, merge it to main at once and start the next section in the same turn. If an item is blocked, do another one. The usage limit at 98% is the other stop, weekly or for the 5-hour window: then write the pause file .claude/USAGE-PAUSE (see the usage limit sections in docs/lanes/README.md). To stop on purpose, create the file .claude/STOP.'
printf '{"decision":"block","reason":"%s"}\n' "$reason"
