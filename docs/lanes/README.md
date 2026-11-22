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

## Running without a person

The lanes run for a week at a time with no human input. The full rules are in `CLAUDE.md` at the repo root, which
every session loads. In short:

- No person gates: never ask, never wait for a reply. Decide, record the decision in your lane file, keep working.
- No time gates: nothing pauses on a date or a check-in. Only the usage budget ends the work.
- Every run ships a real improvement to the lane's own files. A fetch-and-report is not a run.
- A lane is never done: keep at least three open, concrete items in the lane's backlog.
- Merge to `main` yourself, after the smoke test.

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
