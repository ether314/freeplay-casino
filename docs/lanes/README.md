# Parallel lanes

Five agents work on this repo in parallel, one per lane. Each lane owns the files
listed below. Only edit your own lane's files, unless a change elsewhere is minimal
and you say so in the commit message, or the change is the one that unblocks one of
your own items (see "Blocked items: resolve them yourself").

## No new games (owner, 2026-12-23)

No lane makes a new game or mini-game, and no variant of an existing one (see `CLAUDE.md` "No new games"). Where a rule below says to add
backlog or Vision items, they are items about games and screens that already exist. `ship.cjs` refuses a new lobby id.

## Shared rules

- Project: plain HTML, CSS and JavaScript, no build step, play money only.
- Read README.md and REVIEW.md first.
- Shared files: `index.html`, `js/lobby.js`, `js/main.js`, `README.md`,
  `CHANGELOG.md`, `REVIEW.md`. Fetch and merge `origin/main` right before you edit them,
  keep changes small, and ship straight after, so the other lanes pick them up early.
- Keep your lane's backlog, decisions and blocked items in `docs/lanes/<lane>.md`. Only your
  lane writes that file.
- Log user-visible changes in `CHANGELOG.md` under a heading for your lane.
- Before each push, run the smoke test on the routes your change touches, plus a few you
  did not touch. `node tools/lane/ship.cjs --smoke dice,slots,<yours>` does this and the push in one
  command (see "Ship with one command"). By hand: `GAMES=dice,slots,<yours> SMOKE_JOBS=6 node tools/playtest/smoke.cjs`.
  Fix anything you broke. Do not run every route before a push.

## Working unattended

Nobody is watching these sessions, and they are meant to run for days at a time. The
owner reads the lane notes and the changelog afterwards. Anything that stops a lane
until a person answers can cost days, so these rules remove the usual reasons a lane
stops or idles.

### Decide, record, continue

- Do not ask the owner a question or wait for approval. Pick the option you would
  recommend, write the decision and the alternative you rejected in your lane notes,
  and keep working. The owner redirects a lane by editing its notes or its goal.
- Merge your own branch to `main` once the smoke test passes. Nobody approves merges.
- Review comments and review questions are yours to answer and act on.
- When your goal is met, do not stop. Take the next item from your lane's backlog. If
  the backlog is empty, add items from the overall vision that fall inside your lane,
  record them in your notes, and start the first one.
- Work in sections. A section is a backlog item, or a group of items that belong together. When a section is done
  (its check passes and its notes and changelog are written), merge it to `main` at once with
  `node tools/lane/ship.cjs --smoke <routes>`, then start the next section in the same turn. Do not wait to batch
  several sections into one merge, and do not stop between sections to report or to ask what comes next.
- Keep moving forward. Each turn ends when the work is merged and the next section is written down, or when a usage limit (weekly or five-hour)
  reaches 98% (see "Usage limits: stop at 98%"). Stopping to summarise is not an ending, and a lane never idles (see "Never idle").

### Blocked items: resolve them yourself

An item that is "blocked" waits on something else changing first. Do not wait for that to happen: find out which of three kinds of block it is, and
take the step that removes it. A lane that sits on a blocked item has stopped, and nobody is coming to unblock it.

1. **It waits on a file another lane owns** (a stylesheet rule, an import in `js/main.js`, a shared helper). Make that change yourself. It is
   yours to make when it is the smallest change that unblocks your item, and when you (a) run the checks that cover what you touched: the smoke
   test on the routes the change reaches, the audit or guard the other lane's notes name, and the whole-lobby smoke test
   (`GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1 node tools/playtest/smoke.cjs`) when the change reaches every route, like an edit to `js/main.js`; (b) start the commit
   message with `cross-lane change for the <lane> lane:` and name the item it unblocks; (c) add one line to `docs/lanes/cross-lane.md` (the
   shared log, since only a lane writes its own notes), so the owning lane finds the change when it next reads; (d) ship it like any other
   section. If a check fails, revert it, and after two failed attempts park the item with the evidence (see below).
2. **It waits on a decision** (a layout, a copy choice, a budget). Make the decision: pick the option you would recommend, record it and the
   alternative you rejected in your lane notes, and do the work. A budget may be changed only with the measured figures and the cause written next
   to it, never to hide a regression the lane caused.
3. **It waits on a person**: a thing only a person can do, such as listening to the sound, trying a real phone, or granting a permission. Write it in
   your notes starting `Person-only:` and add it to `REVIEW.md`. It never blocks your other items.

A lane never resolves these itself: permission settings or anything the harness refused, force-pushes and history rewrites on `main`, secrets and
credentials, the owner's off switch (`.claude/STOP`) and the usage pause (`.claude/USAGE-PAUSE`). These are the existing rules, restated.

Write each blocked item in the "Blocked" section of your lane notes (the bullets before any `###` subheading) as one bullet that holds either
`Person-only:` (kind 3) or `Tried:` (what you did, and the evidence it failed, twice for kinds 1 and 2). A blocked item never stops the lane:
take the next item, or the next Vision item (see "Never idle").

### Never idle

A lane always has work, because its goal is never finished. Its notes hold two lists: the **queue** (concrete items, each with the check that will
prove it) and the **Vision** list (ideas drawn from the lane goal that are not yet in the queue). When the queue has no unblocked item, do not wait,
do not report and do not stop: take the first Vision item, move it to the queue with its check, and start it in the same turn. If the Vision list is
empty, write at least five new ones from your lane goal first (never a new game): look at the product as a player would, at a phone width and at a desktop width, and list
what would make it more stunning, beautiful, realistic or fun inside your lane's files. An item is concrete when it names the files it changes and
the check that proves it, and when it ships something a player or the next agent can see. Person-only items go in `REVIEW.md` and never block anything
else. The only stops are the off switch (`.claude/STOP`), the usage limit at 98%, a background check you are waiting on, and the Stop hook releasing a session that is waiting on a person (see "The Stop hook").

### Keep moving: merge at every section

- A section is a group of backlog items: a lane's standing-work list, or a named block of work in its notes.
  When a section's checks pass, merge it to `main` straight away (`node tools/lane/ship.cjs --smoke <routes>`),
  record it in your lane notes, and start the next section in the same turn.
- Do not hold finished work locally, and do not end a turn between sections. Each item is committed and shipped as
  soon as its check passes; at the latest, a section is shipped before the next one starts.
- When every section is done, write the next sections into your lane notes and start the first one. The notes
  must always say what is next, so the next session can pick it up from the files.
- Ending a turn is safe only when the work is merged and the next section is written down. The Stop hook then
  starts the next section; you do not need to wait for anyone.

### Usage limits: stop at 98%

- Two usage limits stop a lane, besides the off switch: the weekly limit and the five-hour limit (the session's usage window). Read both
  usage figures at the start of every session and before each new section, and again before each push.
- Below 98% on both: work as usual.
- The figures come from the session's usage display. If a session cannot see a figure, it does not guess one and does not stop on a
  guess: it works as usual, writes "weekly figure: not visible" (or "five-hour figure: not visible") at the top of its lane notes' log,
  and stops at 98% only once that figure is visible.
- At 98% on either limit, start nothing new. Finish the step in hand, or stop at a point where nothing is half-committed, then:
  1. Write your lane notes: what shipped, what is next (the backlog as it stands) and what was in flight.
  2. Run `node tools/lane/usage-pause.cjs pause --limit five-hour` (or `weekly`, or `"five-hour weekly"`; add `--reset <time>` with the
     reset the usage display gives). It writes `.claude/USAGE-PAUSE` in the format below and prints the wake-up time and message.
     The file's first line names each limit at 98%: `limit: five-hour`, `limit: weekly`, or `limit: five-hour weekly`. Then the time
     you stopped, then the reset time (`reset: <time>`). If the display gives no reset time, the script takes five hours after the stop.
  3. Commit the notes and the pause file and merge them to `main` with `node tools/lane/ship.cjs`. Nothing that runs has changed,
     so no `--smoke` is needed.
  4. Schedule the restart: the session asks for its own wake-up (`send_later`, or `create_trigger` with `run_once_at`) at the time the
     script printed (the reset time). The message is the one the script prints: "Usage window reset: run node tools/lane/usage-pause.cjs
     check; if it exits 0, read both figures; delete .claude/USAGE-PAUSE only if every limit it names is below 98%; then continue from
     the lane notes." Since 2026-11-25 the message says more: at the wake-up, a five-hour pause is cleared by `clear` once its reset has
     passed (see below). `check` exits 0 once the reset has passed and 1 while the window is still open. The Stop hook has no clock, so
     the check is run by the session, not by the hook. If no wake-up can be scheduled, the lane's next scheduled run restarts it.
  5. End the turn. The Stop hook lets a turn end while the file exists, so the lane waits.
- While `.claude/USAGE-PAUSE` exists, do no work: no checks, no backlog items, no polling. Wait for the reset.
- When the reset has come and every limit the file names is below 98%, delete `.claude/USAGE-PAUSE`, commit the deletion to `main`
  and continue from the lane notes. A session that starts with the file present reads both figures first, and deletes the file only
  when every limit it names is below 98%. A five-hour pause that ends with the weekly figure still at 98% stays in place.
- A five-hour pause clears at its reset without a figure (the owner's rule, 2026-11-25; item 198 of the feel lane). `node tools/lane/usage-pause.cjs clear`
  removes `.claude/USAGE-PAUSE` once the reset has passed. The lane cannot read the usage display, so the reset time stands in for the figure, and
  the session then commits the deletion to `main` and continues. A pause that names weekly is never cleared by the script: its figure is read by hand.
- Every lane follows this rule. It is in the shared rules that every lane reads (and `CLAUDE.md` imports them), and in
  `tools/lane-keepalive.sh`. The pause reaches the other lanes through `main`: a lane that merges `main` while paused
  stops too, and whichever lane resumes first removes the file for everyone.

### Never sit waiting on a test

On 2026-11-22 the features lane ran the whole route list one route at a time before each push, put
those hour-long runs in the background and polled them. The background jobs were killed three times
when a turn ended, and the lane shipped nothing for hours. The rules below come from that.

- While a background check runs, do not poll it. Arm one wait for its exit: a background Bash command with an
  `until ! kill -0 <pid>; do sleep 30; done` loop (or a Monitor) sends a single notice when the check ends, and the lane
  ends its turn. Write the pid to `.git/lane-waiting` (`git rev-parse --absolute-git-dir`, then `/lane-waiting`), which is
  never committed, so the Stop hook lets the turn end while that pid is alive. A status check every few seconds costs a
  turn of tokens and shows nothing new. When the notice comes, read the output file once, act on it, and delete
  `.git/lane-waiting`.
- Play several routes at once. `SMOKE_JOBS=6` gives the same report as one at a time (measured on six
  routes: 51 seconds against 3 minutes 28). The routes you touched take about a minute.
- The whole lobby is `GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1 node tools/playtest/smoke.cjs`: about six
  minutes for 142 routes. Run it as its own backlog item, at most once every few hours, and record the
  result in your lane notes. It does not gate a push.
- Run any check that fits in ten minutes in the foreground, with an explicit time limit longer than the
  run (the Bash tool takes a `timeout` of up to ten minutes). A background check is waited on with one wait
  for its exit (see the bullet on background checks above), never polled: a session that polls has stopped working.
- Only a run that cannot fit in ten minutes goes in the background, with `PROGRESS=<file>` so each
  route's result is written as it finishes. Work on the next backlog item while it runs, and read the
  result when it ends.
- Do not wrap a run in a timeout shorter than the run. The smoke test prints its report
  only at the end, so a run that is killed has told you nothing.
- A run that writes no new progress line for ten minutes is hung. Kill it and rerun the
  remaining routes in smaller batches. Do not keep polling it.
- Commit a feature's own check (a headless script that plays the feature and proves it) under
  `tools/playtest/`, and keep it to a couple of minutes. A check that lives in a scratch directory is
  lost with the session, and the next session cannot rerun it.

### Keep up with `main`

- `main` moves quickly. Before you edit a shared file, and again before you merge,
  fetch and bring your branch up to date with `origin/main`.
- In a conflict on a shared file, keep `main`'s version and reapply only your lane's
  lines. In `CHANGELOG.md`, keep every lane's entries.
- Ship after every commit. Small pushes merge cleanly; a branch that holds a day of work loses the
  race with `main` every time. Never hold commits locally while you wait for something.
- A lobby badge goes in the game's own entry in `GAMES` (`badge: '...'` in `js/main.js`),
  not in the `BADGE` map in `js/lobby.js`. That one long line conflicted on nearly every merge. In any
  shared list, add one entry per line at the end of your lane's own block.

### Ship with one command

`node tools/lane/ship.cjs --smoke <routes>` does all of this for you. Give it the routes you touched plus two you did
not. From your lane branch, with everything committed, it merges `origin/main` into your branch, checks that every
script parses, smoke-tests those routes on the merged tree (six at once, about a minute), pushes the branch and
fast-forwards `main`. If `main` moved while the checks ran, it merges the new commits and pushes straight away without
checking again, because the games lane pushes every few minutes and a slow "merge, then push main" is usually rejected.
It never force-pushes, never checks `main` out and never leaves a merge open. Run it in the foreground with a time limit
of a few minutes.

- Exit 0: shipped. Your branch and `main` are at the same commit.
- Exit 2: not ready. Commit your work first, and run it from your lane branch.
- Exit 3: merge conflict. The script has already aborted the merge and the tree is clean. Merge `origin/main` by hand
  as described under "Keep up with `main`", commit, and ship again.
- Exit 4: a script does not parse, or the smoke test found a page error. Fix the cause or revert your commit. `main`
  stays green: never skip, weaken or delete a failing check to get a push through.
- Exit 5: `main` kept moving. Your lane branch is pushed. Carry on with the next item; the next ship takes both to `main`.

### Shell habits that lose hours

- `cd DIR && (cmd > file) &` puts only the first command in DIR. In `cd DIR && a & b > file`, `b` starts in the old
  directory and writes its file there, which then looks like a stray file in the repo. `cd` inside each background command
  and check the output file exists where you expect it.
- Keep screenshots, sweep output and scratch scripts in the scratchpad, not in the repo. Run `git status --short` before
  every commit, name the files you add, and do not `git add -A` blind.
- Before re-running a sweep, `git diff --stat <last swept commit>..origin/main`. If nothing it covers changed, skip it.
- Write one line per pass in your lane notes. A paragraph per pass makes the file unreadable within a day.
- A check piped into `tail` or `head` exits 0 whatever it found: `node tools/ui/audit.cjs ... | tail -1 && git commit` commits on a failing audit. Run the check on its own, read its exit code, and only then commit or ship.

### Layout audit (any lane)
- A lobby cover (any `assets/tables/` or `assets/dice/` picture) must not upscale at 2x on a phone or at 2x on desktop beyond the current count: `bash tools/lane/art-checks.sh` runs the floors (`lobby-cover-boxes` at 390 px, and `lobby-desktop-floor` at 1280 px), and a rise fails it.
- Before a push that adds a game stylesheet with a `.xx-board` class, run `python3 tools/assets/board-panels.py --check`. If it reports a board not in the list, run `--write` and log it in `docs/lanes/cross-lane.md` (the art gate caught three such boards on main on 2026-12-16).


- `node tools/ui/audit.cjs` checks the lobby at six widths and every game screen at 320 and 390 px for sideways
  scroll, undersized tap targets, clipped dialogs, page errors, a 16px side gutter (the game column or the lobby hero,
  at phone widths up to 533 px), a lone pill on the last row of an odds row (`.ck-pays`) or a pick row (`.lt-picks`, `.mb-picks`), at widths up to 768 px and an
  arcade stat value that wraps (`.mg-stat strong`, at phone widths up to 480 px), and exits 1 on a finding. It takes about 100 seconds,
  so run it in the foreground with a time limit of three minutes or more. `--report FILE` also writes the findings to a
  file, which ends in `DONE` when the run is complete.
- `--ids a,b` limits it to routes; `--widths 320,360,390` checks in-between widths (two widths run at a time: four at once
  overloaded the page loads); `list` prints every route id;
  `shots --after <id> --count 6 --out DIR` writes screenshots for a review loop. Accepted limits live in `KNOWN_LIMITS`
  in the script, each with its reason.
- `node tools/ui/audit.cjs contrast --report FILE` checks text against WCAG AA (4.5:1, or 3:1 for large text) on the
  pixels actually behind it, at 390 and 1280 px, for the lobby and every game screen. It takes about four minutes, so run it
  in the background. A line is reported only if it fails on a second measurement. Art and decoration (anything under
  `aria-hidden`, punctuation with no letters, gradient-filled text, and text under an open overlay or modal that is not
  inside it, since a covered control cannot be used) are exempt, and so are the accepted exceptions in `CONTRAST_EXEMPT`,
  each with its reason. Run it after any colour change.
- `node tools/ui/audit.cjs all --report FILE` runs the layout, contrast and keyboard checks in turn and exits 1 on any
  finding. It takes about eight minutes, so run it in the background, then read the report file.
- `node tools/ui/audit.cjs keyboard --report FILE` presses Tab through every screen at 1280 px and reports any visible
  control that Tab never reaches, and any focused control with no outline (about two minutes; run it in the background).
- `node tools/ui/return-text.cjs` compares each game screen's header return ("102% return") with the return its note states, at the header's own precision, on every route. `--paytable` does the same with each game's Paytable dialog, and `--lobby` with each lobby tile's "N% return". It exits 1 on a mismatch; a fix is a copy change in the game's file, named in the commit.
- `node tools/ui/fold-check.cjs` opens every route at 390 by 844 px and prints each game whose main action button ends below the fold, and each stage whose gap above it is outside 8 to 24 px. `node tools/ui/title-sizes.cjs` counts the game titles' font sizes per width (at most two per width).
- `node tools/ui/frame-spill.cjs [--widths N,N] [--ids a,b]` plays a round on each route and exits 1 when a card, die or tile reaches more than half way into a rendered frame
  (a `border-image`: wood rim, brass rail). About five minutes a width, so give it one width per foreground run.
- `node tools/ui/focus-return.cjs` opens "Your numbers" and each Paytable at 390 px, closes each with Escape, and checks that focus is back on the control that opened it. It exits 1 on any.
- `node tools/ui/name-check.cjs` checks that every game screen's heading and Paytable title name the game its lobby tile names. It exits 1 on a mismatch.
- `node tools/ui/small-text.cjs [--below 11]` counts the visible text under that size at 390 px on every route, and names the classes and sizes that account for it. It is a measurement and exits 0.
- `node tools/ui/landscape-check.cjs [--viewports 320x568]` opens every route at 844 by 390 and 667 by 375 px (a phone held sideways; `--viewports` sets other sizes) and prints sideways scroll, a main action button below the viewport, and a dialog whose Close button cannot be reached. The button count is a height limit, recorded rather than fixed.
- `node tools/ui/text-widows.cjs` counts the one-word last lines in each screen's paragraphs and hints, the lobby's text, and the titles, at 390, 1280 and 320 px. The lobby's three-word titles are a recorded limit (section 104).
- `node tools/ui/title-check.cjs` checks that every game route's browser tab title names the game its lobby tile names. It exits 1 on a mismatch.
- `node tools/ui/dialog-widows.cjs` counts the paragraphs in "Your numbers" and each game's Paytable at 390 px whose last line holds one word. It exits 1 on any.
- `node tools/ui/picture-gap.cjs [--min 10]` measures the gap above and below each game's picture at 390 px on every route
- `node tools/ui/focus-contrast.cjs [--width N --height N]` checks each focus ring's colour against the background beside it (WCAG 1.4.11, 3:1); it exits 1 on any. Every route, about five minutes.
- `node tools/ui/tap-gap.cjs [--width N --height N --gap 8 --small 44]` counts pairs of small controls (shorter side under 44 px) that sit under 8 px apart without touching; it is a measurement and exits 0.
- `node tools/ui/clip-scan.cjs [--width N --height N --control]` finds visible text clipped by its own overflow-hidden box, measured on the text's own rectangle; it exits 1 on any. `--control` plants a clipped label to prove the scan sees one.
- `node tools/ui/audit.cjs contrast --dialogs [--widths N --height H]` also opens "Your numbers" and each Paytable and checks their text against WCAG AA (set 1742); a clean run prints how many dialogs it measured.
  that has one, and exits 1 when any is closer than `--min` px. It is a measurement, not part of `all`; it takes about a minute.
- `node tools/ui/style-diff.cjs dump OUT.json "route@WIDTH[:dlg]" ...` writes one hash per element of its computed style (75 properties; `-` is the lobby, `:dlg` opens the Paytable); `compare A.json B.json [NOISE.json]` exits 1 when an element differs between two builds. Dump the older build from a `git worktree`, and the newer one twice: the second is the noise reference (clouds that drift, 3D tiles that draw late). For a change that reorders or moves stylesheets, such as a game's sheet loaded on demand (`js/style-on-demand.js`).
- `node tools/ui/arcade-hud.cjs [--widths 320,390] [--control]` checks the nine arcade mini-games' stat boxes: each label and value
  must sit inside its box (measured by text extent, so a value that runs out of its box is seen), and the start card must not print
  "null". It exits 1 on any. `--control` makes one value too wide on purpose and passes only if the check reports it.

### What still needs a person

- Checks only a person can do, such as listening to the sound or trying a real phone,
  go in `REVIEW.md` as unchecked items, with a line in your notes. They do not block
  your goal, and you do not tick them yourself.
- If the harness refuses a command, do not work around the refusal and do not change
  permission settings. Reach the result another way, or note what was blocked.
- Do not force-push, delete branches or rewrite history on `main`. A normal commit
  cannot undo these, so "decide and continue" does not cover them.

### Every run ships work

- A scheduled run, or a "continue" from the owner, ends with a real improvement to your
  lane's own files, pushed and merged: something a player or the next agent can see,
  with its check passing. Fetching and reporting "no new work" is not a run, and neither
  is a notes-only commit. On 2026-11-22 the art lane's hourly runs did exactly that more
  than ten times in a row, because its notes said the lane was done.
- Keep at least three open, concrete items in your lane's backlog, so a run always has
  somewhere to start. Each item is one cycle of work and names the check that will prove it.
  If the first item is blocked, note why and take the next one.
- After two failed attempts at the same thing, park it under "Blocked" in your lane notes (what
  failed, the evidence, what would unblock it) and take the next item. One stuck item never stops
  the lane.
- Every finished section is merged to `main` before the next one starts (see "Keep moving: merge at every section").
- Nothing stops or pauses on a date, a waiting window or a count of check-ins. A
  scheduled run restarts a lane that has stopped; it is not the pace of the work. While
  the backlog has open items, keep working in the same turn. The one pause is a usage limit (weekly or five-hour) at 98%
  (see "Usage limits: stop at 98%").
- A session can end at any time, and the next one starts from the files, not from the
  conversation. Bring your lane notes up to date at the end of every cycle: what shipped, what is
  next, what is blocked. Read them at the start of every session.

### The Stop hook

- `.claude/settings.json` runs `tools/lane-keepalive.sh` as a Stop hook. In a cloud session that is about to end its
  turn, it tells the session to keep working and take the next backlog item. It never touches interactive sessions on a
  person's own machine, and it has no clock or date in it.
- If an item is blocked, resolve the block yourself (see "Blocked items: resolve them yourself") and take the next item meanwhile. A lane never
  idles: with no unblocked item left, take the first Vision item (see "Never idle"). The hook has no limit on a session that is working, because
  a lane always has work.
- A session that only talks is released. After two re-prompts in a row in which it called no tool, the hook lets the turn end: it is waiting on
  a person, and more prompts only spend usage (these sessions set `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP` to 5000, so Claude Code's own cap does not
  stop the loop). The count is kept in `.git/lane-idle`, a new turn starts it again, and `node tools/lane/keepalive-test.cjs` proves it (owner,
  2026-12-24).
- Off switch: `touch .claude/STOP` (delete the file to run again). Each session has its own checkout, so commit the file
  to stop every lane.
- A usage limit at 98% (weekly or five-hour) is the other stop. The hook checks for the pause file `.claude/USAGE-PAUSE` after the off
  switch, and lets the turn end while it exists (see "Usage limits: stop at 98%").
- While `.git/lane-waiting` names a live pid, the hook lets the turn end: the lane is waiting for one background check,
  and its completion notice wakes it. Once that pid has exited, the hook keeps the lane working, so it reads the result
  and deletes the file.
- A checkout that only coordinates other sessions (a manager that restarts lanes and relays messages) has no lane, so the
  keep-working message is a failed loop there. `touch "$(git rev-parse --absolute-git-dir)/lane-manager"` in that checkout
  lets its turns end. The file lives in `.git/`, is never committed, and a lane checkout never has it.
- With a session goal set (`/goal`), the hook lets the turn end and the goal's own stop check keeps the session working until
  its evaluator confirms the goal is met. A block from the hook during a goal ends the turn as "a hook ended the turn" and pauses
  the goal, so the hook does not block then. The hook reads the goal from the session transcript: the last `goal_status` record
  with `met` false means a goal is set. Clearing a goal, or meeting it, writes one with `met` true, and the hook blocks again.
- A session reads hooks when it starts, so one that began before this hook existed needs a restart to pick it up.

## Lanes

| Lane | Goal | Owns |
|---|---|---|
| games | The existing games stay correct: bugs, money safety, return proofs, phone layout. **No new games** (owner, 2026-12-23) | `js/games/`, `tools/simulate-*.mjs`, the README game table |
| features | The existing mini-games and platform features (achievements, level, daily bonus, chip history, settings). No new mini-games | `js/store.js`, `js/features/`, `js/minigames/`, `css/minigames.css` |
| feel | Sound, music, animation, particles, win celebrations; mute and reduced-motion support | `js/audio.js`, `js/fx.js`, `css/motion.css`, `assets/audio/` |
| ui | Stunning, realistic, pleasant UI; phone-width layout per REVIEW.md | `index.html`, `css/app.css`, `css/scene.css`, `css/play.css`, `js/ui.js`, `js/lobby.js` |
| art | Hyper-realistic Blender assets for the casino (owner, 2026-12-23: this lane's sole job), with their GIMP finishing | `tools/assets/`, `assets/3d/`, `assets/symbols/`, `assets/symbols-3d/`, `assets/girls/`, `assets/bg-*.svg`, `js/three-kit.js`, `js/hero3d.js`, `js/wheelart.js`, `js/backdrop.js`, `js/keeperart.js` |

Shared tooling (`tools/playtest/`, `tools/lane/`, `tools/lane-keepalive.sh`) belongs to no lane. Any lane
may improve it; keep the existing options working and say what changed in the commit message.

## Tools available in the art lane

Blender 4.0.2 and GIMP 2.10.36 are installed from apt in the cloud session. They are
not in the environment's setup script, so a new session will not have them unless
they are added there.
