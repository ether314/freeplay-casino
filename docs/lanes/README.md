# Parallel lanes

Five agents work on this repo in parallel, one per lane. Each lane owns the files
listed below. Only edit your own lane's files, unless a change elsewhere is minimal
and you say so in the commit message.

## Shared rules

- Project: plain HTML, CSS and JavaScript, no build step, play money only.
- Read README.md first. REVIEW.md is a list of things nobody has checked by hand; skim your lane's part.
- Shared files: `index.html`, `js/lobby.js`, `js/main.js`, `README.md`,
  `CHANGELOG.md`, `REVIEW.md`. Keep changes to them small and ship them straight away,
  so the other lanes merge them early.
- Keep your lane's backlog, decisions and blocked items in `docs/lanes/<lane>.md`. Only your
  lane writes that file.
- Log user-visible changes in `CHANGELOG.md` under a heading for your lane.
- Ship with `tools/lane/ship.sh`. It runs the checks a push needs (see "Running unattended").

## Running unattended

The owner's standing instruction (2026-11-22): every lane runs with no human input, for as long as
its usage allows. Nothing in this repo waits on a person.

These rules exist because a lane stalled for most of a day. It ran the whole smoke list before each
push (about an hour, one game at a time), it treated "a person should play this" as a gate, it asked the
owner what to do next, it lost every merge race against `main`, and it ran out of backlog. Each rule
below removes one of those waits. Where an older lane prompt says "ask questions when you need to" or
"run the smoke test before each push", this section is the newer instruction.

### 1. Decide and record. Do not ask.

No questions to the owner and no approval steps. When a choice is open, take the option that best fits
your lane's goal and `README.md`, and write it in one line under "Decisions" in your lane notes. The owner
reads the notes and can reverse a decision later. A reversible decision made now is worth more than a
perfect one made after a day of waiting.

### 2. Nothing waits on a person.

`REVIEW.md` is a queue of things a person may look at one day. Add to it. Never wait on it. Say exactly
what an automated check proved ("headless run: no page errors, best score survives a reload") and never
tick an item that nobody checked.

### 3. Work in short cycles.

One cycle: take the top backlog item, build it, check it, commit, ship, update your notes and the
changelog. Aim for a cycle well under an hour. One feature per cycle. Small pushes merge cleanly and
large ones lose the race with `main`.

### 4. Checks have a time limit.

- **Before a push**, the check is the one `tools/lane/ship.sh` runs: every script must parse, and the
  games you changed plus three sentinels (`slots`, `blackjack`, `dice`) must smoke-test clean. It takes
  about a minute.
- **A feature's own check** (a headless script that plays the feature and proves it) should also finish in
  a couple of minutes. Commit it under `tools/playtest/` so the next session can run it again. A check that
  lives in a scratch directory is lost with the session.
- **The whole lobby** is `GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1 node tools/playtest/smoke.cjs`. It takes
  about six minutes for 142 games. Run it as its own backlog item, at most once every few hours, and record the result in your
  lane notes. It never gates a push.
- **Run checks in the foreground with an explicit time limit** (the Bash tool takes a `timeout` of up to
  ten minutes). Do not start a check in the background and then wait for it or poll it: background jobs can
  die when a turn ends, and a session that is polling has stopped working. If a check cannot finish in ten
  minutes, split it.

### 5. Ship after every commit.

Run `tools/lane/ship.sh [ids of the games you changed]`. It merges `origin/main`, runs the checks, pushes
your lane branch and fast-forwards `main` to the same commit. If `main` moves while it runs, it merges
again and retries.

- Merging to `main` needs no approval. No pull requests unless the owner asks for one.
- Never hold commits locally while you wait for something. Commit, ship, move on.
- Never force-push, never rebase a pushed branch, never leave a merge open.
- Exit 2 means a merge conflict; the script has already aborted the merge. Merge `origin/main` by hand,
  keep both sides, commit, and ship again.
- Exit 4 means the check found a page error. Fix the cause or revert your commit. `main` stays green: never
  skip, weaken or delete a failing check to get a push through.
- Exit 5 means `main` kept moving. Your lane branch is pushed. Carry on with the next item; the next ship
  takes both to `main`.

### 6. Park what is stuck.

After two failed attempts at the same thing, write it under "Blocked" in your lane notes (what failed, the
evidence, what would unblock it) and take the next item. One stuck item must never stop the lane.

### 7. Keep the backlog full.

When fewer than five open items remain, add new ones from your lane's goal before you take the next task.
Each item is one cycle of work and names the check that will prove it. An empty backlog is how a lane ends
up polishing notes and waiting.

### 8. Stay out of each other's way.

- A new game's lobby badge goes in the game's own entry in `GAMES` (`badge: 'NEW'` in `js/main.js`), not in
  the `BADGE` map in `js/lobby.js`. That one long line was the most frequent merge conflict in the repo.
- In shared lists, one entry per line, added at the end of your lane's own block.
- In `CHANGELOG.md` and `REVIEW.md`, write only under your lane's heading.

### 9. Write for the next session.

A session can end at any time, and the next one starts from the files, not from the conversation. Keep
your lane notes current at the end of every cycle: what shipped, what is next, what is blocked. Read them
at the start of every session.

### 10. Stop only for usage.

There is no finish line while the lane's goal is open, and no time gate. When your usage is nearly spent,
finish the current cycle, ship it, and leave the notes current.

### What does not change

- Play money only. The "left out on purpose" list in `README.md` stays left out.
- Lane ownership: other lanes' files get minimal hooks only, named in the commit message.
- Honest reporting: the changelog and lane notes say what was checked, how, and what was not.

## Lanes

| Lane | Goal | Owns |
|---|---|---|
| games | New games of different types, each with a simulator that proves its return | `js/games/`, `tools/simulate-*.mjs`, the README game table |
| features | Mini-games and platform features (achievements, level, daily bonus, chip history, settings) | `js/store.js`, `js/features/`, `js/minigames/`, `css/minigames.css` |
| feel | Sound, music, animation, particles, win celebrations; mute and reduced-motion support | `js/audio.js`, `js/fx.js`, `css/motion.css`, `assets/audio/` |
| ui | Stunning, realistic, pleasant UI; phone-width layout per REVIEW.md | `index.html`, `css/app.css`, `css/scene.css`, `css/play.css`, `js/ui.js`, `js/lobby.js` |
| art | Blender models, GIMP-polished 2D art, backdrops, the girl illustrations | `tools/assets/`, `assets/3d/`, `assets/symbols/`, `assets/symbols-3d/`, `assets/girls/`, `assets/bg-*.svg`, `js/three-kit.js`, `js/hero3d.js` |

Shared tooling (`tools/playtest/`, `tools/lane/`) belongs to no lane. Any lane may improve it; keep the
existing options working and say what changed in the commit message.

## Tools available in the art lane

Blender 4.0.2 and GIMP 2.10.36 are installed from apt in the cloud session. They are
not in the environment's setup script, so a new session will not have them unless
they are added there.
