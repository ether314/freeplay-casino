# Games lane: how to add a game (written 2026-12-16 from items 160 to 208)

> **Do not add a game (owner, 2026-12-23: no new games).** The loop below is history. "Making a return exact" and "Pitfalls" still apply when fixing an existing game.

Read this first when you take a new game. It is the short version of what the lane notes say in many places.

## The loop, in order
1. **Pick a new mechanic**, not another dice statistic: the lobby already has several hundred games, many of them dice. What has worked: a decision where each choice has its own exact pay (Three Doors, Four Doors, Treasure Dig, Hot and Cold, Balloon Pump, Pair Flip), a path on a board (Lattice Walk, Ropes and Slides), a draw without replacement (Urn Draw, Tile Match, Card Pair Draw).
2. **Check the names are free**, before writing anything:
   `node tools/lane/new-game.cjs check <id> --prefix <3 letters> --art <ArtName> --artclass <name>`
   It fails if the lobby id, a file, the css prefix, the art function or the art class is taken (item 190 reused an id and overwrote another game).
3. **Copy a template game** (the closest one in shape): `node tools/lane/new-game.cjs copy <fromId> <id> --prefix p --from-prefix q --name "New" --from-name "Old"`.
   Templates: a row of dice or coins with a Calm and a Wild table: `rundice`, `headsrow`; a grid: `latticewalk`; a choice game with pays per choice and no Wild table: `treasuredig`, `balloonpump`, `pairflip`, `threedoors`.
4. **Write the math first** (`js/games/<id>-math.js`) and the simulator (`tools/simulate-<id>.mjs`), and run the simulator until every table prints exactly 96.0000% and 102.0000%. The simulator needs a second, independent method (a formula, a DP, a hand count), not a second run of the same code.
5. **Fix the screen text** (the copy still describes the template), the playtest (`tools/playtest/<id>.cjs`, derived from the template's) and the Paytable text. The playtest must check the game's own math against what the page shows and the wallet change.
6. **Register**: `node tools/lane/new-game.cjs register <id> --name ... --art-file <file with export const art<Name>> ...` (see the header of the tool). It writes the lobby entries, the stylesheet link, the art, the picture count, `new-games.sh`, the README rows and the CHANGELOG heading in one go.
7. **Check, reading each exit code** (never chain with `;` and ship on a failure): `check-unique`, the simulator, your playtest, `leave-check.cjs --ids <id>,<id>boost` (and again with `--close`), `audit.cjs --ids <id>,<id>boost`, `landscape-check.cjs --ids <id>,<id>boost`, `fold-check`, `name-check`, `title-check`, `new-game-art`, `dialog-widows`.
8. **Ship**: commit, then `node tools/lane/ship.cjs --smoke <id>,<id>boost,<a game of the same family>,dice,slots`. A CHANGELOG conflict is resolved by keeping both sides.

## Making a return exact (the part that takes the time)
- Count the outcomes first (enumerate and also derive by a formula). Total return is `0.96 x outcomes x 100` hundredths for Calm and Wild, `1.02 x ...` for Boost.
- Pays are whole hundredths, so each band's contribution is `count x pay`; the sum must be exactly the total. Search small grids for the pays and let the band with the fewest outcomes absorb the remainder (a one-outcome band can take any remainder, so look for it first).
- **Residue walls**: when every count shares a factor with the total, some pays are forced onto odd hundredths (Lattice Walk's top pay ends in 1; Tightrope cannot zero its two commonest bands). Search with the real constraint instead of guessing round numbers.
- **Boost** is a delta of `0.06 x outcomes` put on a few bands; **Wild** zeroes the commonest band and moves its money to the rest.
- **Per-choice games** (stay or switch, which square, how many pumps): set each choice's pay to `0.96 x outcomes / winning outcomes`; check it is an exact hundredth (Balloon Pump works only for the six targets whose 24 - k divides 2304; that is why its menu is those six).

## Pitfalls that cost time
- **Never compute a payout from something the animation fills** (Keno paid nothing for nine hours on 2026-12-23: matches counted from `hits` before the draw
  was shown). Count from the drawn result. `node tools/playtest/late-payout-check.cjs` catches it; `leave-check.cjs --money` compares each result line with the
  wallet.
- A typed apostrophe inside a single-quoted JS string breaks the file (`node --check` shows it): reword without apostrophes.
- Do not set `dataset.band` or `dataset.isle` on a board: `js/theme.js` overwrites them. Use `rank`, `route`, `final`.
- **Leaving mid-round must never lose the stake** (2026-12-23: 111 of 261 routes did, by `await`ing an animation and then `if (dead) return;` before paying). Use `js/games/owed.js`: once the stake is taken and the result drawn, before the first `await`, `owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); })`; call `owed.pay()` where you would have paid; in `unmount` call `owed.close()` (it also pays on `pagehide`, for a closed or reloaded tab). A decision still open: pay what the neutral choice would (stand, keep, the dealt hand), cash-out games their current cash-out; refund the stake only if nothing is revealed and every choice has the same return. Never pay more than playing could.
- Names: do not use another company's game name (Chutes and Ladders, Let's Make a Deal, ...). Rules and looks may follow a real game; the name, art and text may not.
- Pick buttons and tiles must be at least 44 px tall; the Deal button must end above y = 844 at 390 px wide and above 375 px at 667 by 375 landscape.
- The lobby's picture check (`new-game-art.cjs`) now accepts the art lane's rendered covers (`.art-*-cover-*`) as well as a game's own SVG.
- Run heavy checks (audit, landscape-check, the regression pass, the whole-lobby smoke) one at a time: under load they print false failures (empty bands, NO-BUTTON, "no return on screen").
- The regression pass is `node tools/simulate-all.mjs` then `bash tools/playtest/new-games.sh` (about 25 minutes together); the whole-lobby smoke is its own task (about 25 minutes); neither gates a push.
- `simulate-gumdropfalls.mjs` fails in `simulate-all` on a README-versus-quick-run mismatch: it is another session's Monte Carlo slot, not a games-lane game.
- Do not run `register` (it edits `js/main.js`, `index.html` and `tools/playtest/new-games.sh`) while `new-games.sh` or the whole-lobby smoke is running: the run serves or reads those files live (item 214: bash read a half-new `new-games.sh` and ended with "unexpected EOF"). Write the math, simulator, screen and playtest while a long run goes, and register after it ends.
- Commit work in progress to the lane branch (`git push origin claude/games-packrip`, never `main`) when the Stop hook complains about uncommitted files; ship to `main` only after the checks.

## Mechanic ideas that gave exact returns (2026-12-16, items 212 to 217)
- **A pick among players of unequal strength** (Bracket Pick): a die, a coin and a final coin give 24 outcomes with wins 8, 4, 6, 6; pay 23.04 / w.
- **A race with unequal wheels and dead heats losing** (Track Pick): search die-size triples where every win count divides 96 x outcomes; 5, 8, 10 works (30, 120, 200 wins of 400).
- **Buying information** (Hint Shop): a hint that leaves s faces pays 0.96 x s; the simulator enumerates every strategy (a guess per hint value), not only one.
- **A decision after a card is seen** (Next Card): only offer calls whose win count divides the pay numerator (a four-rank deck: counts 1, 2, 3 give 3.84 / c).
- **Take or press** (Press Your Win): chain pays so each stage keeps pay x chance = 0.96 (1.92 at 1/2, 3.84 at 1/4, 11.52 at 1/12).
- **A menu of propositions over two results** (Twin Wheels): pick propositions whose win counts divide 1152 / 96 = 12 and the pay is 11.52 / w.
- **A real casino table with skill** (Video Poker, 2026-12-23): use the real paytable and let an exact solver state its return with the best play; check the solver against a published figure (9/6 Jacks or Better 99.5439%) and against brute force on a few deals.
- **The browser's Back button** can bring a left screen back from its back/forward cache. The reload takes a moment on a slow line, and the old page is live meanwhile: a tap, or a deal still running, could pay the round again. So a page that paid on `pagehide` calls `store.freeze()` and reloads when restored (`owed.js` and `gumdropfalls.js` do; `tools/playtest/leave-back-check.cjs` holds the reload back to prove it, `--control` shows the double pay without the freeze). Playwright cannot reach a page whose reload is pending: script the old page from an init script.
- **Card tables on a phone**: a result line that repeats what the table shows, or a subtitle that wraps, pushes Deal below the screen. On a sideways phone (max-height 430px) use two columns: the table and message on the left, the bets and the bet bar on one line on the right (`css/videopoker.css`, `css/andarbahar.css`).

