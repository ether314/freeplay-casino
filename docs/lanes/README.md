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
- Before each push, run `node tools/playtest/smoke.cjs` and fix anything you broke.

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
