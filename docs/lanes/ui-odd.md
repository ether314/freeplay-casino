# UI lane: odd-route session notes

Owner: the ui session that takes the odd-numbered routes (`node tools/ui/audit.cjs list`, lines 1, 3, 5 and so on).
The other ui session keeps `docs/lanes/ui.md` and the even routes.

## Decision (2026-12-07, recorded by this session)
- Set numbers: this session takes set numbers from 700 upward in this file, so it never reuses a number from `ui.md`.
- Routes: this session runs only the odd-numbered routes (142 of 283). The other session runs the even ones.
- Fetch and merge `origin/main` before each set and before each ship.
- Rejected: stopping one session (the owner has not asked for that). Also rejected for now: a shared `ui.md` block, because both sessions append at the end of that file and every ship conflicts.
- This decision is this session's own, taken under the lane rule "decide, record, continue". A cross-session message relayed a default; it came from another session, not from the user.

## Set 700 (2026-12-07)
- Item 1 PASS: `node tools/ui/audit.cjs --widths 320,390 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0. The odd route list is every second line of `audit.cjs list`, starting at line 1. Output: scratchpad `odd700.txt`.

## Queue for set 701 (three items, each with its check; start item 1 next)
1. Odd routes at 1280 px: `node tools/ui/audit.cjs centre --ids <odd routes>` exits 0.
2. Odd routes at 360 and 412 px: `node tools/ui/audit.cjs --widths 360,412 --ids <odd routes>` exits 0.
3. Odd routes at 768 px: `node tools/ui/audit.cjs --widths 768 --ids <odd routes>` exits 0.

- Next: item 1 of set 701 (odd routes at 1280 px, `audit centre`).

## Set 701 (2026-12-07)
- Item 1 PASS: `audit centre --ids <odd routes>` printed `CENTRE: clean (142 screens at 1280 px; 124 against their controls, 15 against their game column, 3 not measured: no game section)`, exit 0 (scratchpad `odd701a.txt`).
- Item 2 PASS: `audit --widths 360,412 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd701b.txt`).
- Item 3 PASS: `audit --widths 768 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd701c.txt`).

## Queue for set 702 (three items, each with its check; start item 1 next)
1. Odd routes at 1024 px: `node tools/ui/audit.cjs --widths 1024 --ids <odd routes>` exits 0.
2. Odd routes with keyboard focus: `node tools/ui/audit.cjs keyboard --ids <odd routes>` exits 0 (if `--ids` is not accepted, record that and run the full keyboard audit instead).
3. Odd routes at 1440 px: `node tools/ui/audit.cjs centre --ids <odd routes>` exits 0 at 1440 (if that width is not accepted, record it and use 1280).

- Next: item 1 of set 702 (odd routes at 1024 px).

## Set 702 (2026-12-07)
- Item 1 PASS: `audit --widths 1024 --ids <odd routes>` printed `AUDIT: clean (142 game screens and the lobby)`, exit 0 (scratchpad `odd702a.txt`).
- Item 2 PASS: `audit keyboard --ids <odd routes>` printed `KEYBOARD: clean (142 screens)`, exit 0 (scratchpad `odd702b.txt`). `--ids` is accepted by the keyboard audit.
- Item 3 PASS, with a correction to the check as written: `audit centre --widths 1440` ignores `--widths` and measures at 1280 px. The run printed `CENTRE: clean (142 screens at 1280 px; 124 against their controls, 16 against their game column, 2 not measured: no game section)`, exit 0 (scratchpad `odd702c.txt`). So this is a 1280 px result, not a 1440 px one. Recorded, not re-run at 1440.

## Queue for set 703 (three items, each with its check; start item 1 next)
1. Odd routes at 340 and 375 px: `node tools/ui/audit.cjs --widths 340,375 --ids <odd routes>` exits 0.
2. Odd routes at 414 and 428 px: `node tools/ui/audit.cjs --widths 414,428 --ids <odd routes>` exits 0.
3. Odd routes at 1366 px: `node tools/ui/audit.cjs --widths 1366 --ids <odd routes>` exits 0.

- Next: item 1 of set 703 (odd routes at 340 and 375 px).
