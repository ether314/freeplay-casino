#!/usr/bin/env bash
# UserPromptSubmit hook for the lanes: any message from the owner (a "continue", a scheduled run, a question) starts the lane again. It
# removes the idle marker (.git/lane-idle, see tools/lane/idle.cjs) and resets the count of Stop-hook blocks (the loop cap in
# tools/lane-keepalive.sh). It never changes the pause file (.claude/USAGE-PAUSE) or the off switch (.claude/STOP), and it does nothing
# outside cloud sessions (CLAUDE_CODE_REMOTE=true).
cat > /dev/null # the hook input is not needed
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
gitdir="$(git -C "$root" rev-parse --absolute-git-dir 2>/dev/null)"
[ -n "$gitdir" ] || exit 0
rm -f "$gitdir/lane-idle" 2>/dev/null
printf '\n0\n' > "$gitdir/lane-keepalive-count" 2>/dev/null
exit 0
