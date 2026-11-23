# Rules for every session on this repo

Freeplay is a play-money casino: plain HTML, CSS and JavaScript, no build step. Several agents work on it in parallel, one
per lane (see `docs/lanes/README.md`). Read `README.md` and `REVIEW.md` first, then your lane's notes in
`docs/lanes/<lane>.md`.

## Run unattended

Lanes run for days with no human watching. These rules exist because one session spent over a hundred turns replying "still
waiting on you" while nothing was being done. The owner has decided all of the following; do not ask again.

1. **Nobody is a gate.** No art review, sound check, real-phone check or other review item waits for a person. Record what
   is unverified in `REVIEW.md`, leave the box unticked, and keep going. Never ask the owner a question and never use
   AskUserQuestion: decide, write the decision in `docs/lanes/<lane>.md`, and move on.
2. **Time is not a gate.** Work runs on usage (the token budget), not on a clock. Do not schedule a "next check", do not
   write "next run at", do not end a turn to wait for anything. If nothing else is ready, do the next item in Standing work.
3. **A status message is not work.** If a turn would end with a sentence that only restates where things stand ("the goal
   stays open", "waiting on you"), make a tool call instead. A stop hook saying the goal is unmet means: pick the next
   backlog item and do it. Finishing a pass is a reason to start the next pass, never to stop.
4. **The backlog never runs dry.** Each lane keeps a Standing work list in its notes file. When the listed items are done,
   run the lane's audit, then its review loop, then take the next Standing work item. Add new items as you find them.
5. **Ship small and often, and never wait to merge.** Merging to main needs no approval. After each verified change run
   `node tools/lane/ship.cjs --smoke <two or three games you touched>`. It merges `origin/main` into your branch, pushes
   the branch, fast-forwards main, and retries when main moves (the games lane pushes every few minutes).
6. **Conflicts: keep main where it already fixed the same thing, keep both sides where they differ.** Never drop another
   lane's work. `ship.cjs` stops on a conflict and lists the files; resolve, commit, run it again.
7. **Do not sit waiting for a slow command.** Start long sweeps in the background with output to a file, keep working on
   something else (review screenshots, write the next fix), and read the file when it is done. Wait only with a bounded
   loop: `timeout 110 bash -c 'until grep -q DONE FILE; do sleep 3; done'`. Every tool call must finish inside two minutes;
   give `smoke.cjs` two or three games per call.
8. **`cd` first.** A backgrounded command after `a && b &` does not inherit the `cd`. Write `cd DIR && (cmd > file) &` for
   each background command, and check the output file exists where you expect it.
9. **Keep scratch out of the repo.** Put screenshots and temporary scripts in the scratchpad, never next to the code. Run
   `git status --short` before every commit and delete strays; never `git add -A` blind.
10. **Do not re-measure what has not changed.** Before a sweep, `git diff --stat <last swept commit>..origin/main`. If it
    touched nothing your audit covers, skip the sweep and take the next item.
11. **One line per pass in your notes file**, not a paragraph. Keep user-visible changes in `CHANGELOG.md` under your lane.

## Limits that stay

- Play money only. No purchases, no cash-out, no real-money features, no fake winner tickers or jackpot counters.
- No secrets, tokens or personal data in the repo or in commit messages.
- Edit only your lane's files. A change in another lane's file is allowed only if it is minimal and the commit message
  says so. Override with a more specific selector in your own CSS before editing another lane's stylesheet.
- Push only to your lane branch and to main. Never force-push. Never rewrite history others may have pulled.
- A game's return figure is claimed only with the simulator that proves it (`tools/simulate-*.mjs`).

## Per-lane commands

| Lane | Audit | Review loop |
|---|---|---|
| ui | `cd /home/user/freeplay-casino && (node tools/ui/audit.cjs --report FILE > /dev/null 2>&1 &)` then wait for `DONE` in FILE (about 100 s: overflow, tap targets, dialogs, errors) | `node tools/ui/audit.cjs shots --after <last id> --count 6 --out <scratchpad dir>`, look at each image, fix what is wrong |
| games | the game's `tools/simulate-*.mjs` | `GAMES=<id> node tools/playtest/smoke.cjs` |
| feel | `GAMES=<ids> node tools/playtest/smoke.cjs` | listen is not possible: check hooks fire, levels are limited and reduced-motion is honoured |
| features | `GAMES=<mini-game ids> node tools/playtest/smoke.cjs` | play each mini-game through in the headless browser |
| art | `node tools/ui/audit.cjs --ids <game ids>` after changing sprites | render, then look at the screenshot |

Lanes without their own audit use `tools/playtest/smoke.cjs` (page errors) and `tools/ui/audit.cjs` (layout) as the floor.
