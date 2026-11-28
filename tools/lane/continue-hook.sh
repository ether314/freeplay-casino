#!/usr/bin/env bash
# UserPromptSubmit hook for the lanes: when the owner sends a message with "continue" in it (for example "continue with the /goal"), the
# lane gets a fresh budget of Stop-hook blocks (the loop cap in tools/lane-keepalive.sh). It only resets that count. It never changes the
# pause file (.claude/USAGE-PAUSE) or the off switch (.claude/STOP), and it does nothing outside cloud sessions (CLAUDE_CODE_REMOTE=true).
input="$(cat)"
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
case "$input" in *[Cc]ontinue*) ;; *) exit 0 ;; esac
root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
gitdir="$(git -C "$root" rev-parse --absolute-git-dir 2>/dev/null)"
[ -n "$gitdir" ] || exit 0
printf '\n0\n' > "$gitdir/lane-keepalive-count" 2>/dev/null
exit 0
