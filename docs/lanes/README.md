# Parallel lanes

Five agents work on this repo in parallel, one per lane. Each lane owns the files
listed below. Only edit your own lane's files, unless a change elsewhere is minimal
and you say so in the commit message.

## Shared rules

- Project: plain HTML, CSS and JavaScript, no build step, play money only.
- Read README.md and REVIEW.md first.
- Shared files: `index.html`, `js/lobby.js`, `js/main.js`, `README.md`,
  `CHANGELOG.md`, `REVIEW.md`. Pull and rebase right before you edit, keep changes
  small, and rebase again before you push.
- Keep your lane's backlog and goal changes in `docs/lanes/<lane>.md`. Only your
  lane writes that file.
- Log user-visible changes in `CHANGELOG.md` under a heading for your lane.
- Before each push, run the smoke test on the routes your change touches, plus two you
  did not touch: `GAMES=dice,slots,<yours> node tools/playtest/smoke.cjs`. Fix anything
  you broke. Do not run every route before a push: there are over a hundred, and the
  test takes about a minute per route.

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

### Never sit waiting on a test

- Start any run longer than a couple of minutes in the background, with
  `PROGRESS=<file>` so each route's result is written as it finishes. Work on the next
  backlog item while it runs, and read the result when it ends.
- Do not wrap a run in a timeout shorter than the run. The smoke test prints its report
  only at the end, so a run that is killed has told you nothing.
- A run that writes no new progress line for ten minutes is hung. Kill it and rerun the
  remaining routes in smaller batches. Do not keep polling it.

### Keep up with `main`

- `main` moves quickly. Before you edit a shared file, and again before you merge,
  fetch and bring your branch up to date with `origin/main`.
- In a conflict on a shared file, keep `main`'s version and reapply only your lane's
  lines. In `CHANGELOG.md`, keep every lane's entries.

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
  somewhere to start. If the first item is blocked, note why and take the next one.
- Nothing stops or pauses on a date, a waiting window or a count of check-ins. A
  scheduled run restarts a lane that has stopped; it is not the pace of the work. While
  the backlog has open items, keep working in the same turn. Only the usage budget ends
  the work.

## Running unattended

Every lane runs with no human input, for a week or longer. Only the usage budget ends a lane.

- **No person gates.** Nothing waits for a reply. Never ask the user a question (no `AskUserQuestion`). Decide review
  questions from the evidence and record the decision in your lane notes or `REVIEW.md`. Items in `REVIEW.md` that say a
  person should check something are open notes, not blockers; leave their boxes unticked until someone checks.
- **No time gates.** Nothing stops or pauses on a date, a week, a waiting window or a count of check-ins. Do not idle,
  poll or sleep on a timer: when an item is done, start the next one in the same turn.
- **Merge without asking.** After each verified commit: fetch, merge `origin/main` into your lane branch, parse-check
  `js/main.js` and `js/lobby.js`, push the branch, then fast-forward `main` to it. If `main` moved and the push is
  rejected, merge again and retry.
- **If something is blocked, do something else.** Note what is stuck in your lane notes, then take the next item.
- **Enforcement.** `.claude/settings.json` has a Stop hook (`tools/lane-keepalive.sh`). In a cloud session that is about
  to end its turn, it tells the session to keep working. It does not touch interactive sessions on a person's own
  machine. Off switch: `touch .claude/STOP` (delete the file to run again). Each session has its own checkout, so
  commit the file to stop every lane. A session reads hooks when it starts, so one that began before this file
  existed needs a restart to pick it up.

## Lanes

| Lane | Goal | Owns |
|---|---|---|
| games | New games of different types, each with a simulator that proves its return | `js/games/`, `tools/simulate-*.mjs`, the README game table |
| features | Mini-games and platform features (achievements, level, daily bonus, chip history, settings) | `js/store.js`, `js/features/`, `js/minigames/`, `css/minigames.css` |
| feel | Sound, music, animation, particles, win celebrations; mute and reduced-motion support | `js/audio.js`, `js/fx.js`, `css/motion.css`, `assets/audio/` |
| ui | Stunning, realistic, pleasant UI; phone-width layout per REVIEW.md | `index.html`, `css/app.css`, `css/scene.css`, `css/play.css`, `js/ui.js`, `js/lobby.js` |
| art | Blender models, GIMP-polished 2D art, backdrops, the girl illustrations | `tools/assets/`, `assets/3d/`, `assets/symbols/`, `assets/symbols-3d/`, `assets/girls/`, `assets/bg-*.svg`, `js/three-kit.js`, `js/hero3d.js` |

## Tools available in the art lane

Blender 4.0.2 and GIMP 2.10.36 are installed from apt in the cloud session. They are
not in the environment's setup script, so a new session will not have them unless
they are added there.
