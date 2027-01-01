# Feel lane: notes and backlog

## Goal (set 2026-11-21)

Make the casino feel alive: sound effects, music loops, animations, particles, win celebrations and transitions.
Prefer procedural Web Audio over sound files, since there's no build step. Any audio or media file goes in
`assets/audio/` with its licence in a credits note. Games get one-line fx hooks in `js/games/`.

Done when each major game has a sound and an animation for its win, loss and spin events, with a mute toggle
and reduced-motion support.

## Usage limits (the lane's rule, set by the owner on 2026-11-23)

- Both the five-hour limit and the weekly limit stop this lane at 98%, as the shared rule "Usage limits: stop at 98%" in
  `docs/lanes/README.md` says. Nothing new starts at 98%: the step in hand is finished, the lane notes are written, and
  `.claude/USAGE-PAUSE` is created with `limit: five-hour` (or `limit: weekly`), the time stopped, and the reset time.
- The restart is automatic (item 198, the owner's request of 2026-11-25). `tools/lane/usage-pause.cjs pause` writes the pause with its
  reset time and prints the one-shot wake-up at that time. At the wake-up the session runs `check`, and then `clear`: a five-hour pause is
  removed once its reset has passed, without a figure (the lane cannot see the display). A weekly pause waits for its figure, read by hand.
  The Stop hook keeps its design (no clock); `tools/lane/usage-pause-test.cjs` checks the script, 16 cases.
- Usage figures this session: weekly figure: not visible; five-hour figure: not visible.
- Paused by the owner at 2026-11-24 17:23Z, until after the reset. The owner did not name the limit, so `.claude/USAGE-PAUSE` says
  `limit: five-hour`; correct it if it was the weekly limit. Shipped before the pause: 90eaf321 (items 177 to 179: every lobby route
  has a decided loop, Rock Paper Scissors has the Hand Game, Random Walk has the Ladder Walk). In flight: item 180 (Two From the Bag
  gets the Bag Draw loop). `js/audio.js` (the `bag` track, gain 0.7, measured 0.255 by `tracks.cjs --all`, and the `twobag` family
  rule) and `tools/playtest/routetracks.cjs` (the lounge exception list emptied) are uncommitted; a lobby sweep was running when the
  pause began, and its result was not read. On resume: read the sweep result (`routetracks.cjs`; it may fail if the lobby changed, and
  any new route on Velvet Table needs a family), commit item 180 with its changelog line ("Two From the Bag: its own loop, the Bag Draw"),
  and ship with `--smoke twobag,twobagboost,dice,slots`. Open items at the pause: 94, 169, 180. The session's usage display is not in its
  context, so it does not guess a figure, and it works as usual until a figure is visible.
- Correction (2026-11-24, after the owner said "keep going"): the pause was NOT lifted. `.claude/USAGE-PAUSE` on `main` now comes from the
  UI lane's own pause (commit 32e0a674, "pause until after the reset"), and this lane merged it in. This session cannot see the usage
  figures, so it does not delete a file another lane's pause created. Commit 025c3f9d's message says "pause lifted", which is wrong: it
  only tried to remove the file, and the merge brought it back. While the file exists, this lane does no work and does not ship to `main`.
  The owner decides: delete `.claude/USAGE-PAUSE` once the reset has come and both figures are below 98%, or confirm that it may go.
  Resolved (2026-11-24): another lane removed the file from `main`, so this lane merged `main` and resumed. The owner had said keep going.
  In flight, unchanged: item 180. The sweep result (`routetracks-8.json`, 275 routes) says four routes from the games lane are on Velvet
  Table and need families: Edge Walk and its boost (the Ladder Walk, as a walk from zero), Let It Ride and its boost (Poker Face, three cards).

## Owned files

`js/audio.js`, `js/fx.js`, `css/motion.css`, `assets/audio/`. Shared-file edits (`index.html`) are kept to one line.

## State (as of 2026-11-23, after items 104 to 114 were opened)

Before this lane started: a procedural audio engine, four music tracks, a Sound panel (music, effects, volume; muted by
default), reel spin and stop sounds, win and loss sounds, coin showers, a big-win banner, and reduced-motion checks.

Now in place:
- **Music:** 28 loops in `TRACKS`, one per game family or route group (the list is in `trackFor` and `TRACK_FOR`). Each loop's
  gain is set from a full-loop mean in a fresh page (items 85 to 89). All 28 sit between 0.2 and 0.35; the lobby is 0.30 (reference).
  The first click starts the lobby loop; no sound plays before it (item 100).
- **Results:** every win, loss, bust, big win, coin rattle and cash-out pulses the game view, whether or not the game pays through the
  store (`onSfx` in `js/audio.js`, the pulse in `js/fx.js`). A game with its own glow keeps it. Big wins (10x and 30x) get the shower and
  banner, once.
- **Coverage:** the full lobby, 196 routes, has a round sound, a result sound and an animation over six rounds (item 111). Exempt, with
  reasons: pachinko (no win or loss by design), coin pusher (its animation is a canvas effect the class count cannot see).
- **Mini-games and arcade:** a round start chip, score pops and penalty buzzes, a new-best fanfare, a memory match chime and glow, a stack
  drop thud, a stacked block's glow, a reaction chime and buzz, a catch-lives buzz, a lottery miss sound, a marble loss, a gem swap's match glow.
- **Mute:** the Sound toggle silences every cue, the new ones included; the sound log still records each call (items 18, 101).
- **Navigation:** click sounds on tiles, filters, progress controls, achievement rows, the lobby banner, shelf steps, See all and
  search clear, the lobby's Jump back in chips and Jump to the games; a chime and sparkles on achievement unlocks; a coin on daily token and XP claims and on the lobby's Add button.
  A level-up has one cue, the level-up flourish, 2.6 s after the level: the level-up card itself is silent. A route change within
  those 2.6 s cancels it, and so does a level reached on leaving a round (accepted trade-off, see CHANGELOG).
- **Reduced motion:** every visual is off, the result pulse's animation included (item 97); the sounds still play.
- **Vault bonus:** the entry keeps the game's fanfare, and the end plays one payout rattle; the bonus music plays while BONUS shows (item 107).
- **Checks:** see the Checks index below. Smoke: the full lobby, 196 routes, no errors, after the last sound change (the fourth full run).

Open:
- Item 210: time the runner's five parts (51 checks): parts 1 to 3 are timed; parts 4 and 5 are not yet.
- Item 169: each session records its usage figures before it starts a section.
- Item 199: a real usage pause ends with the lane resumed at its restart time: record it at the next pause (`usage-pause.cjs`).
- Item 156 (this list is its check): every OPEN item in the Backlog is listed here, and no finished item is.

Not done or not verifiable here: a person listening to the sound and judging the loudness and the new cues (`REVIEW.md`). The
three-coin coin-pusher pulse is not driven (its physics decides it). Pachinko has no result cue, by decision. Bingo's completed line has its glow and coin burst now (item 185); its big-win fanfare was already there.

## Checks index (run from the repo root)

One command runs the 51 quick checks below: `bash tools/playtest/feelall.sh` (exits 1 on any failure). Timed on 2026-11-25 with 48 checks in four parts (`FEELALL_PART=1` to `4`, 12 checks each, all PASS): part 1 took 4 min 58 s, part 2 2 min 15 s, part 3 1 min 57 s, part 4 2 min 50 s.

Each row is a feel-lane script in `tools/playtest/`. Other scripts there belong to other lanes or are shared (`smoke.cjs`), and are not listed.

| Script | Command | What it proves | Time |
|---|---|---|---|
| `tracks.cjs` | `node tools/playtest/tracks.cjs` | each dice and card route starts its own loop, and the two loudness lines | about 30 s |
| `tracks.cjs --all` | `TRACKS_PART=1 node tools/playtest/tracks.cjs --all`, then `TRACKS_PART=2` (or without `TRACKS_PART` for all 28) | every loop's mean over one full loop, fresh page, seeded; exits 1 outside 0.2 to 0.35 (the lobby is reported only) | about 4 min a half, foreground |
| `mutecues.cjs` | `node tools/playtest/mutecues.cjs` | the loop, the chime and the coin rattle are heard with sound on, silent with it off, and logged | about 25 s |
| `sealpitch.cjs` | `node tools/playtest/sealpitch.cjs` | each sin's seal chime rings its own note: the seven notes are the first seven of PENTA, all different | about 10 s |
| `chipburst.cjs` | `node tools/playtest/chipburst.cjs` | a 3x round throws a burst of coins, 1.5x and 10x do not, reduced motion throws none, and the coins are gone after 2 s | about 20 s |
| `sealforce.cjs` | `node tools/playtest/sealforce.cjs` | on each sin machine, a forced spin of three seals and no line rings one chime with that sin's own index, and no other win sound | about 40 s |
| `repeatrolltrack.cjs` | `node tools/playtest/repeatrolltrack.cjs` | Repeat Roll and its boost start the Dice Hall loop, and it is audible | about 10 s |
| `lobbybatch.cjs` | `node tools/playtest/lobbybatch.cjs 1 2`, then `2 2` | the whole lobby, in two batches of about 130 routes, each under ten minutes, with no errors (not in the runner: it takes two calls) | about 6 min each |
| `routetracks.cjs` | `node tools/playtest/routetracks.cjs` | every lobby route starts a music loop, and none starts Velvet Table (the lounge loop) unless it is in the decided list (in the runner: about one minute) | about 1 min |
| `arcadeburst.cjs` | `node tools/playtest/arcadeburst.cjs` | Lucky Numbers throws a burst of coins on a draw of three or more matches, not on a loss, and not with reduced motion (the draw is forced) | about 30 s |
| `marbleburst.cjs` | `node tools/playtest/marbleburst.cjs` | the marble race throws a burst of coins when the backed marble (Blue) wins, and a race it loses throws none; races run until one of each (three runs: 78 s, 35 s, 46 s; by hand, not in the runner, as its time varies) | 35 to 80 s in the runs so far; up to about 6 min |
| `memoryburst.cjs` | `node tools/playtest/memoryburst.cjs` (and `REDUCED_MOTION=1`) | clearing Gem Pairs throws one burst of coins at the end, none part-way, and the board ends on its result; reduced motion throws none | about 15 s each |
| `bingoline.cjs` | `node tools/playtest/bingoline.cjs` (and `REDUCED_MOTION=1`) | Bingo's completed line glows and throws a burst of coins, with none before it (the caller runs until a line completes); reduced motion throws none | about 50 s each |
| `coinpusherpush.cjs` | `node tools/playtest/coinpusherpush.cjs` | a push of three coins pulses the view (the one coin-pusher cue; not in the runner, see item 187: about one push in a thousand drops) | 1 to 3 min |
| `lockpickburst.cjs` | `node tools/playtest/lockpickburst.cjs` (and `REDUCED_MOTION=1`) | a Lockpick crack glows and throws ten coins, a wrong guess throws none, and reduced motion throws none (the code is seeded) | about 15 s each |
| `rapidburst.cjs` | `node tools/playtest/rapidburst.cjs` | ten 3x rounds 200 ms apart throw ten bursts (one each) and leave no coin layer or coin behind after 3.5 s | about 10 s |
| `tools/lane/usage-pause-test.cjs` | `node tools/lane/usage-pause-test.cjs` | the usage pause: pause writes the reset, check waits and then passes, clear removes a five-hour pause after its reset and never a weekly one (16 cases) | seconds |
| `forcewin.cjs` | `node tools/playtest/forcewin.cjs` | the forced-win pass: one forced win on each of 42 routes (the major games, the seven sins, the newer table games with their boosts, and the arcade free-play wins): each shows a win glow or the coin burst, and a win sound. Six routes at a time (`FORCEWIN_JOBS`); in part 2 of the runner (about 60 s) | about 60 s |
| `matchsparkle.cjs` | `node tools/playtest/matchsparkle.cjs` (and `REDUCED_MOTION=1`) | a found Gem Pairs pair sparkles on its card (one sparkle layer), and reduced motion shows none | about 10 s each |
| `bonusend.cjs` | `node tools/playtest/bonusend.cjs` | on `vaultrush` and `vaultboost`: the Hold & Win payout rattle plays once when the bonus ends, not on entry or repeat, and the bonus music plays | about 10 s |
| `pulsesound.cjs` | `node tools/playtest/pulsesound.cjs` | with the sound off, a win and a loss still light the game view (the pulse is visual) | about 10 s |
| `matchpulse.cjs` | `node tools/playtest/matchpulse.cjs` | a memory match glows both cards for about 900 ms, and none stays lit | about 10 s |
| `climbtick.cjs` | `node tools/playtest/climbtick.cjs` | the crash flight ticks once at each milestone passed (2x, 5x, 10x ...), never as a loop | about 15 s |
| `spinsound.cjs` | `node tools/playtest/spinsound.cjs` | one spin sound per press on the six slot machines | about 20 s |
| `hovertick.cjs` | `node tools/playtest/hovertick.cjs` | hovering over tiles and focusing the search box play nothing; pressing a tile clicks | about 10 s |
| `stopcount.cjs` | `node tools/playtest/stopcount.cjs` | one stop sound per reel after each spin, on the six slot machines | about 40 s |
| `one-song-check.cjs` | `node tools/playtest/one-song-check.cjs` | one song at a time (in one tab and across two), one effect at a time by priority, the song dipped under it, the packs installed | about 20 s |
| `arcade-songs.cjs` | `node tools/playtest/arcade-songs.cjs` | the arcade pop pack (`js/songs/arcade.js`): which routes play its songs, each audible, never two at once | about a minute |
| `sfx-length.cjs` | `node tools/playtest/sfx-length.cjs` | every effect is audible and silent by 2 s on its own, whatever its argument | about a minute |
| `roulette-sfx.cjs` | `node tools/playtest/roulette-sfx.cjs` | a roulette spin is a short launch effect and a short drop as the ball lands, 3D and flat | about 30 s |
| `stackdrop.cjs` | `node tools/playtest/stackdrop.cjs` | each Space press on the stack route drops one block with one sound; a held key adds none | about 10 s |
| `bigwin.cjs` | `node tools/playtest/bigwin.cjs` | a 10x round shows BIG WIN and a 30x round MEGA WIN, each once, with one fanfare | about 15 s |
| `plinko-multiball.cjs` | `node tools/playtest/plinko-multiball.cjs` | with other Plinko balls in the air, a five-times ball gets its own coin cue and small family layer, also when it lands in the same task as a zero ball; the first ball at twice its stake gets none | about 10 s |
| `plinkocoins.cjs` | `node tools/playtest/plinkocoins.cjs` | on the plinko route a five-times round plays one coin cue and a four-times round none | about 10 s |
| `roundglow.cjs` | `node tools/playtest/roundglow.cjs` | a push shows no glow or banner; a loss glows the view once; a small win glows once and no banner | about 15 s |
| `dailycoins.cjs` | `node tools/playtest/dailycoins.cjs` | the daily tokens COLLECT plays one coin shower and the button goes | about 10 s |
| `quietchime.cjs` | `node tools/playtest/quietchime.cjs` | with quiet toasts on, an achievement unlock plays no chime and shows no toast; with them off, one each | about 15 s |
| `sfxlevels.cjs` | `node tools/playtest/sfxlevels.cjs` | each sound effect's peak level: none saturates (0.9 or more), none is silent (under 0.02) | about 40 s |
| `controlsound.cjs` | `node tools/playtest/controlsound.cjs` | a bet amount press plays one click; the M key turns the sound off and on with one toast each | about 10 s |
| `storerounds.cjs` | `node tools/playtest/storerounds.cjs` | two big wins 100 ms apart show one banner and one fanfare; a round adds bet and win to the chip ledger | about 10 s |
| `showerclean.cjs` | `node tools/playtest/showerclean.cjs` | the coin shower's canvas is removed within six seconds; none is drawn under reduced motion | about 15 s |
| `showertaps.cjs` | `node tools/playtest/showertaps.cjs` | the coin shower's canvas passes taps through (pointer-events none), so a tap reaches the control beneath | about 10 s |
| `choicestick.cjs` | `node tools/playtest/choicestick.cjs` | the music and sound-effect choices survive a reload | about 10 s |
| `duckdialog.cjs` | `node tools/playtest/duckdialog.cjs` | the sound is ducked while the break or limit dialog is open, and returns when it closes | about 10 s |
| `levelchime.cjs` | `node tools/playtest/levelchime.cjs` | a round that raises the level and unlocks an achievement plays the fanfare and the chime once each | about 10 s |
| `levelup-check.cjs` | `node tools/playtest/levelup-check.cjs` | a level-up card is silent (the flourish is the one cue); quiet toasts show no card; a route change within 2.6 s cancels the flourish | about 20 s |
| `topup-sound.cjs` | `node tools/playtest/topup-sound.cjs` | the purse's Add and the lobby claim card's Add each play one coin when they add tokens | about 15 s |
| `nav-click.cjs` | `node tools/playtest/nav-click.cjs` | each press of the banner, shelf, See all, search clear and an Arcade card plays one click; hovering plays none | about 20 s |
| `jump-chip-click.cjs` | `node tools/playtest/jump-chip-click.cjs` | each press of a Jump back in chip or Jump to the games (390 by 844) plays one click; hovering plays none | about 20 s |
| `idlequiet.cjs` | `node tools/playtest/idlequiet.cjs` | the lobby plays no sound for ten seconds with no input | about 15 s |
| `reducedsparks.cjs` | `node tools/playtest/reducedsparks.cjs` | an achievement unlock adds sparkles with normal motion and none under reduced motion | about 10 s |
| `bannerduck.cjs` | `node tools/playtest/bannerduck.cjs` | the music steps back to 30% under a big-win banner and returns | about 10 s |
| `turbospeed.cjs` | `node tools/playtest/turbospeed.cjs` | a Turbo spin takes about 0.44 of a normal one (the README says about half) | about 20 s |
| `loopfade.cjs` | `node tools/playtest/loopfade.cjs` | a new loop fades in from silence over about 0.7 s, and the old loop fades out when the route changes and is removed | about 10 s |
| `gemtunes.cjs` | `node tools/playtest/gemtunes.cjs` | Gem Rush plays a different tune on different opens (ten opens, at least two titles) | about 40 s |
| `eqbars.cjs` | `node tools/playtest/eqbars.cjs` | the Sound button's bars move with the output level while sound is on, and hold still with it off | about 10 s |
| `feelcover.cjs` | `GAMES=<ids> SMOKE_JOBS=12 node tools/playtest/feelcover.cjs` (batches of about 40; `SAVE=`, `COMPARE=` for a baseline) | each route makes a round sound, a result sound and an animation; exempt routes are listed with reasons | about 2 to 3 min a batch |
| `pulsemotion.cjs` | `node tools/playtest/pulsemotion.cjs` | the result pulse's animation is off under reduced motion | about 10 s |
| `sfxnames.cjs` | `node tools/playtest/sfxnames.cjs` | every sound name called exists in the SFX table; none unused (no browser) | under 1 s |
| `gesture.cjs` | `node tools/playtest/gesture.cjs` | no music before the first click, the lobby loop after it, without the autoplay exemption | about 10 s |
| `routeloop.cjs` | `GAMES=all node tools/playtest/routeloop.cjs` (batches) | no game route plays the lobby loop by mistake | about 2 min a batch |


## Backlog

- [x] Result glow and loss dim on a game's stage (`resultGlow` in `js/fx.js`, `css/motion.css`).
- [x] Spin shimmer while a round runs (`spinning` in `js/fx.js`).
- [x] Hook each game's result point to `resultGlow` (f60b5f8). Roulette verified in a real round (losing spin shows the dim).
- [x] Spin events for games without reels: plinko (a tick per peg), keno (a tick per draw), horses (spin at start), crash (new climb tick every 0.4 s).
- [x] Reduced motion in a headless browser: roulette glow animation is `none`, class still applied; sound not gated.
- [ ] Credits note for any file added to `assets/audio/` (none so far: all sound is synthesized).

## Smoke runs

- f60b5f8, full run (23 routes): no page or console errors. Roulette got 0 clicks and the `sins` route is not a real
  route (use `pride`), so neither result hook was exercised. Pushed before the run finished, on the owner's instruction.
- 2026-11-23, after the result pulse (40d7988): the whole lobby, 196 routes, in five foreground batches of 40 at 12 jobs with
  `SMOKE_STRICT=1`: no page or console errors. The fourth full run; the three before it are above and in the changelog.
- 2026-11-23, after items 144 to 150 (tree at 0d47c22): the whole lobby, 196 routes, five batches at 12 jobs, `SMOKE_STRICT=1`: no errors.
- 2026-11-24, after the chip burst and the seal checks (tree at f458453): the whole lobby now has 261 routes, not 196. One run of all 261
  at 12 jobs passed the ten-minute limit (590 s, killed): 225 routes finished with no errors, and the 36 cut off were rerun in a second
  foreground batch (`SMOKE_JOBS=6`, `SMOKE_STRICT=1`, 209 s, exit 0, 36 clean). Together: 261 routes, 261 clean.
- 2026-11-24, after item 175 (tree at 75a3f141): the whole lobby, 263 routes, in two calls with `tools/playtest/lobbybatch.cjs`: batch 1
  of 2, 132 routes clean in 382 s; batch 2 of 2, 131 routes clean in 329 s. Both under ten minutes.

## Glow pass (headless, about 10 rounds per route, 22 routes)

- Win glow seen: dice, coinflip, blackjack.
- Loss glow seen: chuckaluck, dragontiger, horses, keno, plinko, wheel, scratch, crash, mines, slots, slotsboost,
  gem3d, gemhd, vaultrush, vaultboost, boostdice, pride.
- Not seen: hilo (one click only), roulette (no bets in this script; its loss was checked by hand earlier).
- Win glow not yet seen on: 15 routes. The slot machines are high-volatility, so 10 spins is short.
- Not routed here: the 3D Vault (`vault3d.js`) has no route id in this pass.
- No page errors on any route.
- The observer counts each element once, so the figures show that a class appeared, not how often.

## Reduced motion pass (headless, 12 rounds per route, 21 routes)

- Every glow that appeared computes to animation `none` under `prefers-reduced-motion: reduce`. Seen with reduce:
  wheel, gem3d and boostdice (win); dice, coinflip, chuckaluck, dragontiger, horses, keno, plinko, scratch, hilo,
  blackjack, crash, mines, slots, slotsboost, gemhd, vaultrush, vaultboost and pride (loss).
- No page errors. Roulette's reduced-motion loss was checked separately.

## Win hunt (headless, up to 60 rounds per route, stop at the first win glow)

- Win glow seen (any pass): dice, coinflip, blackjack, chuckaluck, dragontiger, plinko, scratch, hilo, mines,
  boostdice, horses, slotsboost, pride, wheel and gem3d (the last two in the reduced-motion pass).
- Win glow NOT seen in up to 60 rounds: keno, slots, gemhd, vaultrush, vaultboost, crash. The `vault3d` module runs on
  the `vaultrush` route, so it is covered there.
- Loss glow seen on every route except roulette, which was checked by hand earlier.
- Roulette win glow: not seen. Its losing spin was checked by hand in a real round.
- Still open for the goal: the win glow on the six routes above, and any listening check of the sounds (the audio
  is synthesized and has not been heard by a person).

## Forced-random pass (test-only, outside the repo)

A headless init script replaced `crypto.getRandomValues` with a zero-filled source, so every `randInt` returns 0.
No repo file was changed.

- Keno: win glow seen (first win on that route).
- Slots: loss only. Each reel's stop is 0 but the reel strips differ, so no payline forms.
- Crash: loss only.
- Gem Rush HD, Vault Rush, Vault Rush Boost: timed out after 7 minutes with no result. The zero source probably loops
  forever in those games' bonus logic. Not investigated yet.
- Still missing a win glow: slots, crash, gemhd, vaultrush, vaultboost. Roulette's win glow is still unseen.

## Forced-win results (test-only, no repo file changed)

Every route now has a win glow seen at least once, with the forcing noted:

- Roulette: `crypto.getRandomValues` set to 1, red bet placed. Result 1 (red) paid; win glow seen.
- Slots: every random draw set to 36 (a five-lemon middle-row payline). Win glow seen.
- Crash: random draw set to 999999999 (crash point far above any cash-out). Win glow seen.
- Gem Rush HD, Vault Rush, Vault Rush Boost: the first five draws of each spin set to 36, later draws cycle 0 to 15 so
  the face-picking loop ends. Win glow seen on each (one spin each).
- Keno: win glow seen with all draws set to 0.

A constant random value hangs Gem Rush HD and the Vault routes (the face-picking loop never ends). That is why the
spin-start forcing exists. The game code is unchanged.

## 3D spin and sound checks (no one has looked or listened; these are measurements and screenshots)

- Gem Rush 3D HD (forced spin): screenshots at 0.9 s and 6.9 s. Mid-spin the reels are blurred and moving, with
  "Spinning…" in the status line. After the spin the reels show a topaz payline with the glow, a win banner, and a
  coin shower. Looked at by the agent, not by a person.
- Sound levels (analyser RMS over 1.5 s per effect, headless): every effect renders, none clips (peak below 0.7).
  Loudest: stop 0.68 peak; win 0.46; big 0.47; bust 0.54; coins 0.46. Quietest: click 0.02, tick 0.02, card 0.02,
  scratch 0.04. The short effects may be too quiet; that is not known until a person listens.

## Status against the narrowed goal (2026-11-22)

- Win and loss sound and animation: every major game has a glow on win and loss (headless, forced where needed), and a
  sound on each. Slot machines (Gem Rush, the Sins, Vault Rush) now play the lose sound on a losing spin (ddb7db2).
- Spin sound and animation: reel games (slots, Gem Rush, Vault Rush) use the spin sound with the reel animation. The
  other games use their own sound (tick, flip, card, wheel, spin) with their own motion.
- Mute toggle: the Sound panel controls effects and music.
- Reduced motion: glows compute to `none`; coin shower and sparkles check `reducedMotion()`.
- Smoke: the full run on merged `main` passed (22 routes, no page errors).
- Not part of this goal: the listening review (stays with the user, REVIEW.md).

## Broader goal (the original lane brief), progress

- Screen transitions: done. The view fades and rises in on each route change (`js/fx.js`, `css/motion.css`); off under
  reduced motion; checked headlessly with normal and reduced motion. Smoke on dice, slots, blackjack, roulette and crash
  with no errors.
- Music loops, particles, win celebrations: already in place (four tracks, sparkles and the coin shower, the big-win banner).
- Win sparkles: a burst of 12 sparkles from the stage on each real win (`winSparkles` in `js/fx.js`). Checked with a forced
  roulette win (12 sparks seen); off under reduced motion. Smoke on five routes, no errors.
- Music: one new track, Paddock Gallop (`js/audio.js`), for the Horse Race. Routes that had no music mapping now play one (Chuck-a-luck and Dragon Tiger: lounge; Gem Rush HD: gem). The horse override in `js/main.js` (a one-line change) now points to paddock. Checked headlessly: each route reports its track; smoke on five routes, no errors.
- Not started: a dedicated track per game beyond those.

## Running without people in the loop (2026-11-22)

- This lane's work does not wait on a person. Decisions are made in the lane, recorded here, and merged to `main`.
- Not removable from the lane: the listening review (REVIEW.md) needs a human's ears. The harness permission checks
  are the user's controls; the lane does not change them.
- Open broader items, worked without sign-off: more music beyond the four tracks, and new particle effects.

## Rules change for unattended running (2026-11-22)

The owner asked for the repo's rules to stop lanes waiting. This lane spent most of one session idle on long smoke runs
and on questions to the owner. Changes, all on `main`:

- `docs/lanes/README.md`: a "Working unattended" section (decide and record instead of asking, merge your own work,
  never sit waiting on a test, keep up with `main`, what still needs a person). The smoke rule now covers the routes a
  change touches plus two others, because a full run is over a hundred routes at about a minute each.
- `CLAUDE.md` (new): points every session at those rules.
- `tools/playtest/smoke.cjs`: `PROGRESS=<file>` appends one line per finished route, and an unset `GAMES` is now an
  error (it used to "test" one empty route and report no errors).

What the rules cannot do: keep a session alive. That depends on the harness and on usage, not on the repo.

## Backlog (next, in order)

1. DONE (2026-11-22): the result glow for every game now comes from `js/fx.js` watching the store (`subscribe`,
   `getSession`): when a round finishes it compares what was staked and returned and glows `#main`. Games that call
   `resultGlow` themselves are left alone (a 300 ms guard). Checked with an `animationstart` counter on 7 routes: exactly
   one glow per round, no doubles (dice and slots hook themselves; acefirst, baccarat, sicbo and twodice do not).
   The first count showed 2x because the mutation observer saw two class records per glow; measure animations, not
   class changes.
2. DONE (2026-11-23): every game that finishes a round has a win and a loss sound (the only grep misses are `playmode.js`,
   a helper, and `slots.js` and `vaultrush.js`, which play theirs through shared helpers).
3. DONE (2026-11-23): music by game family. `trackFor(id, track)` in `js/audio.js` splits the shared lounge track (101 of
   140 games) into Card Room (card games) and Dice Hall (dice and coin games); the rest keep Velvet Table. Horse Race has
   Paddock Gallop. One-line change in `js/main.js`. Mean levels 0.24 to 0.27 against 0.28 to 0.35 for the older tracks.

Open, in order:

4. DONE (2026-11-23): mini-games. `js/fx.js` watches the shared frame's `.mg-score` and `.mg-overlay`
   (`js/minigames/frame.js`): points up plays a coin sound and pops the score, points down plays the lose sound and
   flashes it red, and the result overlay plays the finish sound (cashout if scored, lose if not). No edit to any
   mini-game. Checked headlessly on whack (16 pops, 4 penalty flashes in one round) and catch (2 pops); memory, reaction
   and stack ran with no errors but my scripted clicks did not score there (memory's score only drops after extra
   attempts). Smoke on all five mini-game routes, no errors.
5. DONE (2026-11-23): big wins. `js/fx.js`'s store watcher shows the coin shower and "BIG WIN" banner for any round that
   returns ten times the stake or more, unless a game already showed one (`lastBigAt`, set by both `coinShower` and
   `winBanner`). `coinFountain` (`js/fx-fountain.js`, used by Let It Ride and Edge Walk) does not set `lastBigAt`, so a
   level-up card is not held back behind a fountain win under ten times the stake. Known gap, not yet fixed. Checked with store rounds on the dice route: a 20x round shows one banner, a small round shows none, and
   a game that calls `winBanner` itself gets exactly one. The six games named here have not been played to a big win
   (too rare to force); the watcher does not depend on the game.
6. DECIDED (2026-11-23): no gain change for the lobby track. `audio.js` runs the master through a compressor before the
   analyser, so the 1.0 reading is the compressed RMS and the output is limited. Its mean (0.35) is above the other
   tracks (0.28 to 0.35); a change would be a listening decision, so it stays as it is.
7. DONE (2026-11-23): navigation sounds on the lobby and the progress page. `js/fx.js` plays a soft tick on mouse hover
   over a lobby tile and a click on a tile or a progress-page control. Only those elements, so game screens keep their own
   sounds. Measured headlessly with music off: silence 0.02, hover 0.07, click 0.07 (the analyser level, quiet by design).
   Mouse hover only, so a tap plays one click.
8. DONE (2026-11-23): mini-game checks by scripted play. Stack: 14 drops, score 0 to 4, four pops, the round ends with the
   overlay. Memory: all eight pairs matched by picture; the score holds at 120 (memory does not pop while attempts are
   cheap), and the finish sound peaks at 0.42. Reaction: a tap at the right moment took the score from 600 to 534, and the
   watcher counted that drop as a penalty (red flash and lose sound). Whack and catch were checked earlier.
9. DONE (2026-11-23), interim: a drop in a mini-game's score is now a neutral click, with no red flash and no lose sound
   (`js/fx.js`). Reaction's slow taps and whack's bombs cannot be told apart from the score alone. Whack's bombs and
   catch's misses lose their red flash until those games mark a penalty. Follow-up, in the features lane's files:
   a `data-penalty` attribute on `.mg-score` set by whack and catch on a penalty, which the watcher can read.
10. DONE (2026-11-23): the lobby's category filter buttons play a click (`js/fx.js`, the same delegated listener as the tiles).
    Measured: silence 0.02, click 0.085. No hover sound on them: only tiles get the hover tick.

11. DONE (2026-11-23): daily tokens. A click on the COLLECT button plays the coin sound and a 60-coin shower (`js/fx.js`).
    Measured on a stand-in button with the same classes: sound peak 0.23, shower present. The real button did not appear
    in headless runs: the store writes today's claim back on load, so no saved state reaches COLLECT. Real-button check
    still open, see 13.
12. DONE (2026-11-23): achievement unlocks. `js/fx.js` watches the page for an unlock toast (text starting "Achievement
    unlocked") and plays a chime with 14 sparkles over it. Measured by showing that toast: chime peak 0.30, 14 sparks;
    a plain toast stays silent (0.02). The real unlock comes from `features/achievements.js`, which shows that same text.
13. DONE (2026-11-23): the real COLLECT button. The store saves its state in a timer, so a state written after load is
    overwritten. Seeding the saved state before the page loads (an init script) gives a claimable day. The real click moved
    the balance from 2000 to 10000, the coin sound peaked at 0.21 and the shower appeared.
14. DONE (2026-11-23): reduced motion. With `prefers-reduced-motion: reduce`, whack gives no score pops, no sparkles and no
    coin shower. A big-win banner still shows (it carries the amount), without its shake or its animation. The view
    transition was checked under reduced motion earlier and does not run.

15. DONE (2026-11-23): loudness audit (analyser level, one short window per effect, sound on, no music):
    win 0.46, big 0.46, cashout 0.36, bust 0.35, chime 0.31, flip 0.28, coin 0.15, lose 0.14, coins 0.13, tick 0.06,
    card 0.04, click 0.02, chip 0.02. The hierarchy is intended: wins loudest, the new coin and chime sit well below
    them, UI clicks and ticks quietest. No level changed, since whether a click is too quiet needs a listening check.
16. DECIDED (2026-11-23): keep the pop on each reaction tap. The score rises with each tap, which is positive feedback, and
    the score only goes down when the average slows, which is now a neutral click (item 9).
17. DONE (2026-11-23), checked loosely: when the race ends and a lane takes the `winner` class, `js/fx.js` plays a bell
    and 10 sparkles on that lane (the result sound follows, as before). One race run: sound peak 0.89 during the race,
    0.59 after it, sparkles seen. The winner class is cleared when the round resets, so the exact moment of the bell is
    not measured separately.
18. DONE (2026-11-23): the Sound toggle covers the new sounds. With sound off, the unlock chime measures 0.02; with it on,
    0.39. Every new effect goes through `sfx`, which checks the setting.
19. CLOSED (2026-11-23): Gem Rush and the Sins have no bonus round (`cfg.bonus` is set only on the Vault). The star scatter
    pays on the ordinary win sound. The Vault's Hold & Win plays the bonus sound already (`vault3d.js`, `vaultrush.js`).
20. DONE (2026-11-23): a soft tick on mouse hover over an achievement row (`.pg-ach`), like the lobby tiles. Measured on a
    real row: tick peak 0.065 against a silent baseline near 0.02.
21. DONE (2026-11-23): an XP claim on the progress page (the daily bonus or today's challenge) plays a coin and 8 sparkles.
    Checked on the real "Claim 25 XP" button: coin peak 0.29, 8 sparks.
22. DONE (2026-11-23): mini-game overlays fade and rise in when they appear (`css/motion.css`, the `[hidden]` attribute
    removed). Normal motion: the overlay animates; reduced motion: none. Checked on whack's start overlay.
23. DONE (2026-11-23): a scatter pay plays one bell instead of the win fanfare. One line each in `js/games/slotkit.js` and
    `js/games/gem3d.js` (games lane, noted in the commit): when every win in the round is a scatter, play `chime`. Forced
    three stars on the slots route: before, the fanfare peaked at 0.43; after, the bell peaks at 0.12. The bell is quieter
    by design, and whether it is too quiet needs a listening check (see REVIEW.md).
24. DONE (2026-11-23): a music loop for the Sins. A new track, Seven Chorale (F# minor, 98 bpm, a slow chorale), in
    `js/audio.js`; the seven sin machines play it through `js/main.js` (one line, the Sins mapping, changed from gem).
    Checked: pride, envy and lust start Seven Chorale and slots still starts Gem Rush; the track measures mean 0.33, peak
    0.77. Smoke on pride and slots, no errors.
25. DONE (2026-11-23): the lobby search box plays a soft tick when it gets focus (`js/fx.js`, focusin on `.game-search`).
    Measured: focus tick peak 0.065 against silence near 0.02.
26. DONE (2026-11-23): a bonus loop for Vault Hold & Win, without a games-lane hook. The spin button reads `BONUS` while the
    bonus runs (vaultrush.js and vault3d.js set it); `js/fx.js` watches that text and switches to Hold and Win, a faster copy
    of Vault Heist (140 bpm, `js/audio.js`), then back to Vault Heist on a vault route. Checked: Vault Heist, then Hold and
    Win while the button reads BONUS, then Vault Heist again. No game file changed.

27. DONE (2026-11-23): a full smoke run on the current `main`: 177 routes (every lobby route plus the Sins), no page or console
    errors. Run with `GAMES=all SMOKE_JOBS=12 PROGRESS=<file>`.
    (The older text followed.) Full-run item below. The last full run covered 22 routes; routes added since are untested by
    the smoke test, so run them in batches with `PROGRESS` and record any errors here.
28. DONE (2026-11-23): a new best in a mini-game plays the win fanfare, not the cash-out (`js/fx.js` reads the result
    overlay's heading). Checked on a first stack round, which ends with "New best!" (the heading is read; the sound
    choice follows from it).
29. DONE (2026-11-23): coin showers clean up. Four showers at once showed four canvases, and all four were gone 6 s later.
30. DECIDED (2026-11-23): no count-up tick. `winBanner` starts the big-win fanfare, which lasts about two seconds and covers the
    count. A tick every 150 ms under it was measured as one burst, so it adds nothing. The fanfare is the celebration.
31. DONE (2026-11-23): memory card flips. A flip was measured at the silence floor (0.02); it now plays the card sound (`js/fx.js`, the delegated click on `.gp-card`). Measured: flip peak 0.08.
32. DONE (2026-11-23): round starts. Reaction's pad chimes the moment it turns green (peak 0.44 against a silent 0.02). Every
    mini-game's round start plays a chip (`js/fx.js`, the overlay watcher). Memory's start was silent (peak 0) and now
    measures 0.15.
33. DONE (2026-11-23): level up. `js/fx.js` plays the win fanfare and 16 sparkles on `.pg-level` when its number
    rises (the lobby's progress card). The detector was checked by changing the level text to "Level 2" (fanfare and 16
    sparks). The real path did not show it: after a round that took XP from 24 to 25, the card still read "Level 1".
34. DONE (2026-11-23): the real XP path. The card was fine: seeding the XP after load was overwritten by the app's own save. Seeded
    before load (an init script), one finished round took the level from 1 to 2 (XP 24 to 35 with an achievement). Sparks peaked
    at 30: the level-up's 16 plus the achievement's 14.
35. DONE (2026-11-23), narrower than first planned: a line that the crown wild pays by itself (five crowns, `w.symbol ===
    'crown'`) plays the bonus sound instead of the win fanfare, in `js/games/slotkit.js` and `js/games/gem3d.js` (one line each,
    games lane, noted in the commit). A line that a wild only fills in (say, lemons with a crown on one reel) still plays
    the win sound; the win record does not say which cells were wilds. Measured: a forced five-crown win peaked 0.50 before
    and 0.51 after, because that win is worth over ten times the stake and the big-win fanfare plays over it. The change
    matters on small crown-paid wins, which were not forced here. Smoke on slots and gem3d, no errors.
36. DONE (2026-11-23): item 35 on a small crown win. Stops 19, 12, 9, 0, 0 give three crowns paying 2.5x the stake, a single
    win. With the bonus sound it peaks at 0.57. The win sound measured 0.46 and the bonus 0.51 in the earlier audits, so the
    change is in the sound's character, not its level. Judging whether the bonus sound fits a small win needs a listening check.
37. DONE (2026-11-23): sound cues under reduced motion. With `prefers-reduced-motion: reduce`, the level-up fanfare peaks at
    0.51 and the unlock chime at 0.34, so the sounds play; only the sparkles are removed.
38. DONE (2026-11-23): touch. With the sound-event log (item 39), a tap on a lobby tile plays one `click` and no tick; a mouse
    click plays a hover `tick` and then the `click`. Both as designed.
39. DONE (2026-11-23): a sound-event log for tests. `window.__sfxLog = []` in a page records each `sfx` call (name and time) in
    `js/audio.js`; off by default, so a player sees no change. Add an opt-in list in `js/audio.js` (off by default, `window.__sfxLog` when a test turns it
    on) that records each `sfx` name and time. Tests can then count sounds per event, which closes item 38.
40. DECIDED (2026-11-23): keep both. The hover tick fires when the pointer enters a tile; the click fires on press. In
    automation the two came 54 ms apart, because the move and press are instant. A person takes well over 100 ms between
    entering and pressing, so the two read as separate feedback (enter, then press), not a double. The tick is soft (peak
    about 0.07, against 0.07 for the click); both stay.41. DONE (2026-11-23): keno hits. A drawn ball that is one of your picks rings a chime (`js/fx.js`, watching `.kn-ball.hit`
    being added). A played round: 20 draw ticks and 2 hit chimes, the rest silent beyond the tick.
42. DONE (2026-11-23): keno has its own loop, Lucky Draw (E-flat major, 92 bpm, a vibes lead), in `js/audio.js`, mapped by one
    line in `js/main.js`. Checked: keno starts Lucky Draw, plinko keeps Gem Rush. The track's mean level is 0.38, a little
    above the others (0.24 to 0.35); whether that is too loud needs a listening check.
43. DONE (2026-11-23): the scratch card reveal. A card revealed in full plays a scratch sound for each square, then the lose
    sound for a card with no win (checked with the sound log: 9 scratches, then `lose`). A winning card ends on the win sound
    by the same code path, checked by reading `js/games/scratch.js`.
44. DONE (2026-11-23): plinko's landing. A round that pays five to ten times the stake on the plinko route plays a coin sound
    on top of the bin's cash-out (`js/fx.js`, the store watcher, scoped to `#/plinko`). Checked with the sound log: a 6x round
    plays `coins`; a 2x round does not. The 10x-and-up case keeps the big-win shower and banner.

45. DONE (2026-11-23): mines. A mine hit (forced: all draws zero, first cell clicked) plays six or more safe ticks, then one
    `bust`. No lose sound doubles it: the store watcher only glows on a loss. The one `chime` after the bust is an achievement
    toast (mines.js plays no chime, and the other chime callers do not apply here).
46. DECIDED (2026-11-23): a push keeps the soft click. A push is neither a win nor a loss: the stake comes back, so a chime
    would suggest a win. The click acknowledges the round without a result cue.
47. DONE (2026-11-23), with a limit: a big win and an achievement toast at once read the meter at its cap (1.0). The meter is
    a loudness measure (RMS times 3.2, capped at 1), not a sample peak, and the compressor sits before it, so the output is
    held inside the compressor's limit. So the stack is loud, not measured as clipping. Whether it is too loud needs a
    listening check: that is for REVIEW.md, not this lane.
48. DONE (2026-11-23): the crown wild in a mixed line, from the page, not the slot code. A win whose reel images include the
    wild (crown, or the sins' halo) and another symbol plays one coin cue per spin (`js/fx.js`, reading `.reel img.win`). Checked
    with a forced spin where crowns fill a topaz line: the win sound plus one `coins`. Wild-only wins keep their bonus sound.

49. DONE (2026-11-23): whack's bombs read as penalties again, from the page, not the whack file. A tap on a hole with a bomb in it
    sets a 400 ms penalty window (`js/fx.js`); a score drop inside it plays the lose sound and the red flash. Other drops stay a
    neutral click. Checked with a round of taps: three bomb taps gave three red flashes and three lose sounds. Catch's misses are
    covered by the lives buzz (item 73).

50. DONE (2026-11-23): Crash has its own loop, Rocket Climb (B major, 118 bpm, a quick bass and a brass lead), mapped by one
    line in `js/main.js`. Checked: crash starts Rocket Climb, slots keeps Gem Rush, keno keeps Lucky Draw. Mean level 0.24,
    peak 0.77 (within the other tracks' range).
51. DONE (2026-11-23): Mines has its own loop, Minefield (D minor, 84 bpm, a sparse pulse and a low bell), mapped in
    `js/main.js` with one line. Checked: mines starts Minefield; blackjack keeps Card Room. Mean level 0.12, peak 0.41: it is
    quiet by design, a sparse background. Whether that is too quiet needs a listening check.
52. DONE (2026-11-23): the scratch card has its own loop, Lucky Scratch (G major, 108 bpm, marimba and a shaker), mapped by one
    line in `js/main.js`. Checked: scratch starts Lucky Scratch; the wheel and the Vault keep Vault Heist. Mean 0.25, peak 0.61.
53. DONE (2026-11-23): the wheel has its own loop, Wheel Spin (F major, 100 bpm, a marimba lead over a ticking pulse). The
    engine counts 16 steps to a bar, so this is a carousel feel, not a true 3/4 waltz. Mapped by one line in `js/main.js`.
    Checked: the wheel starts Wheel Spin; the Vault keeps Vault Heist. Mean 0.12 (sparse, quiet by design), peak 0.64.
54. DONE (2026-11-23): roulette has its own loop, Red and Black (B-flat major, 100 bpm, a swing tune with vibes and a walking
    bass), mapped by one line in `js/main.js`. Checked: roulette starts Red and Black; blackjack keeps Card Room; dice keeps Dice
    Hall. Mean 0.37, peak 0.99: the loudest track so far. Whether it is too loud needs a listening check (REVIEW.md).
55. DONE (2026-11-23): Baccarat and Dragon Tiger have their own loop, Banker Waltz (E major, 90 bpm, a soft piano and a vibes
    lead). Mapped in `js/main.js`: one line for Dragon Tiger, and Baccarat's existing `lounge` line (set by another lane
    later in the file) changed to `banker`. Checked: both start Banker Waltz; blackjack keeps Card Room. Mean 0.26, peak 0.74.
56. DONE (2026-11-23): dice families. Two-dice rolls (twodice, twodiceboost, diceduel, dicerun, dicerunboost, sixsymbols,
    sixsymbolsboost, sixcount) play Dice Rally (D major, 120 bpm, vibes, gain 0.6), a new rule ahead of the general dice rule. Mean
    level 0.263 against Dice Hall's 0.249 in `tools/playtest/tracks.cjs`, which also checks each route's track (12 of 12 pass).
    Dice Hall keeps the seven true dice games: item 81. Coin games: Heads or Tails. Total games: Total Roll. Face-matching dice (all different,
    any pair, big die, doubles and the like): Pattern Dice (A major, 100 bpm), with gain 0.9. Routes checked: anypair, bigdie and
    alldiff start Pattern Dice; dice keeps Dice Hall. Pattern Dice's level readings were noisy (0.18 to 0.37 across gains 0.85
    to 1.0, one 5-second window each), so the gain is a judgement, not a measured balance. The earlier note follows.
    Earlier: (any id with coin, heads or tails) now play their own loop, Heads or Tails (A-flat
    major, 116 bpm), through a new first rule in `trackFor` in `js/audio.js`; no game file changed. Checked: coinflip, pickcoin
    and headsred start Heads or Tails; dice keeps Dice Hall; blackjack and acefirst keep Card Room. Mean 0.24, peak 0.93.
    Also done: the total games (over or under, lucky seven, high total, and the like) now play Total Roll (G minor, 104 bpm), a
    second rule in the same function. Checked: overunder, luckyseven and hightotal start Total Roll; dice keeps Dice Hall;
    coinflip keeps Heads or Tails; acefirst keeps Card Room. Mean 0.29, peak 0.85. Still open: the dice rolls that are not
    totals (about thirty) keep Dice Hall; split them further if a clear type shows up.
57. DONE (2026-11-23): the music cross-fade. Lobby to Paddock Gallop (horses): the level stays between 0.21 and 0.24 across the
    switch, with no silent samples, and the track changes as it should. The fade is built in: a 0.7 s ramp in `startTrack`,
    and `fadeOut` for the old track.
58. DECIDED (2026-11-23): no dice rattle. The roll already ticks fourteen times over its duration while the number tumbles
    (`js/games/dice.js`), which is the lead-in. Nothing added.
59. DONE (2026-11-23): MEGA WIN. A round that returns thirty times the stake or more shows "MEGA WIN" with 150 coins, as the slot
    machines already did; ten to thirty times shows "BIG WIN" with 80 (`js/fx.js`, the store watcher). Checked with store
    rounds: 30x shows MEGA WIN, 12x shows BIG WIN.
60. DONE (2026-11-23): Gem Rush HD has its own anthem, Gem Rush HD Anthem (the Gem Rush pattern at 134 bpm), mapped in
    `js/main.js` (one changed line). Checked: gemhd starts Gem Rush HD Anthem; gem3d and slots keep Gem Rush Anthem. Mean 0.29,
    peak 0.83.
61. DONE (2026-11-23): the progress page has its own calm loop, Your Progress (C major, 80 bpm, a soft piano and a marimba lead),
    mapped by one changed line in `js/main.js` (it had been the lobby track). Checked: progress starts Your Progress; dice keeps
    Dice Hall.
62. DONE (2026-11-23): a mini-game new best also sparkles on the score (14 sparks), so it shows as well as sounds (`js/fx.js`).
    Checked on a first stack round, which ends with "New best!": 14 sparks.
63. DONE (2026-11-23): roulette's green zero has its own chime (`js/fx.js`, watching `.rl-result` for the change into 0, once per
    spin). Checked with a forced zero spin and a forced 1: the zero run had one chime more than the 1 run (4 against 3; the
    rest are achievement unlocks, which also chime).
64. DONE (2026-11-23): a blackjack natural has a chime of its own (`js/fx.js`, watching `.bj-message` for "Blackjack! Pays 3 to 2.",
    once per appearance). Checked by writing the message in and out: two appearances, two chimes. A forced natural deal was not
    set up; the watcher reads the same text the game writes.
65. DONE (2026-11-23): music loudness balance. A track can set `gain` (`js/audio.js`, `startTrack` uses `def.gain ?? 1`). Red and
    Black 0.75, Lucky Draw 0.8, Minefield 1.5. Means before and after: Red and Black 0.37 to 0.23, Lucky Draw 0.38 to 0.25,
    Minefield 0.12 to 0.17. Most tracks now sit at 0.25 to 0.27; the lobby (0.33) is left as it is, since it is the first screen.
66. DONE (2026-11-23): the poker-style card games (three card, five card, suit and flush games, aces) play Poker Face (A-flat major,
    96 bpm, a vibes lead) through a new rule in `trackFor` (`js/audio.js`), placed before the general card rule. Checked:
    threecard, fivecard and samesuit start Poker Face; blackjack keeps Card Room; baccarat keeps Banker Waltz. The level reads
    0.32 at gain 1 and 0.34 at gain 0.8: the gain made no clear difference, so it stays at 0.8 without a measured reason.
67. DONE (2026-11-23): a second full smoke run over every lobby route (177 routes, `GAMES=all SMOKE_JOBS=12`), no page or
    console errors. It started on the main that had the blackjack natural chime. The loudness gains, Pattern Dice and Poker
    Face landed while it ran; each has its own route check (anypair, bigdie, alldiff, threecard, fivecard, samesuit, blackjack),
    but not a full run of their own.
68. DONE (2026-11-23): stack's drop has a sound. Each press (Space, or a tap on the board) on the stack route plays a `stop`
    thud, and a slab that scores adds the coin from the score pop. Checked with the sound log: two drops, two stops (plus a coin
    each, for the scores).
69. DONE (2026-11-23): a big score jump (25 points or more, whack's crown is 30) rings the chime, a small one keeps the coin
    (`js/fx.js`, the mini-game score watcher). Checked by setting the score: a gem step of 10 plays `coin`, a crown step of 30
    plays `chime`.
70. DONE (2026-11-23): memory's matched pair rings a chime (`js/fx.js`, watching the `match` class that memory.js adds to both
    cards; one chime per pair). Checked: one pair gave `card`, `card`, then one `chime`. The score does not move on a match
    in memory, so before this a match had no sound at all.
71. DONE (2026-11-23): a mismatched memory pair plays one soft card sound as it turns back over (`js/fx.js`, the `up` class
    removed without `match`, one sound per pair). Checked: a mismatch gave card, card (the flips), then one card (the flip back).
72. DONE (2026-11-23): a too-early tap in Quick Draw plays a `bust` buzz (reaction.js sets class `early` on the pad; `js/fx.js`).
    Checked with a tap before the green: `bust`, and the pad reads `qd-pad early`.
73. DONE (2026-11-23): losing a life in Gem Catch plays a `bust` buzz (`js/fx.js`, the hearts count in `.gc-lives` falling). Checked
    by removing a heart from the page: one `bust`. Before this, a missed gem or a bomb that cost a life made no sound.
77. DONE (2026-11-23): confetti for a MEGA WIN. A new particle effect (`confetti` in `js/fx.js`): coloured paper falls for
    3 seconds, beside the coins. Checked: a 20x round shows two canvases (coins and confetti) while they fall, none after; with
    reduced motion there are none, and the banner still shows.
78. DONE (2026-11-23): streamers for a BIG WIN, a different shape from the confetti: thin ribbons that spray from the centre and
    fade over 2.2 s (`js/fx.js`). Checked with a 6x-stake round: two canvases while they run (coins and streamers), none after;
    with reduced motion, none, and the banner still shows.
79. DONE (2026-11-23): a star-only win (three or more scatter stars, or a sin's seal) sparkles over the cabinet, 16 sparks
    (`js/fx.js`, reading the winning reel images). Checked by marking three star cells as winning: 16 sparks. The scatter already
    plays its chime (item 23). Not done: a separate sound per sin's seal, which would need the sin's name in the win record.
80. DONE (2026-11-23): a third full smoke run over every lobby route (177 routes, `GAMES=all SMOKE_JOBS=12`) on the branch at dc0ea41:
    no page or console errors. It covers the mini-game cues, the confetti and streamers, the music families and the Hold & Win
    loop, all of which landed before it started.
81. DONE (2026-11-23): five of the twelve routes on Dice Hall were three-coin or three-card games whose names matched the dice rule.
    Exactly Two and Exactly Two Boost now play Heads or Tails (the coin rule takes `exactlytwo`); Face Cards, Odd Three and Rising
    Three play Card Room (anchored names in the card rule). Dice Hall keeps the seven true dice games: boostdice, chuckaluck, craps,
    dice, fourdice, fourdiceboost, sicbo. No new track. Check: `node tools/playtest/tracks.cjs`, 20 routes, none failed; Dice Hall 0.242, Dice Rally 0.259.
82. DONE (2026-11-23), a duplicate of item 12: the achievement chime and sparkles already live in `js/fx.js` (the toast watcher).
    Nothing changed. Dropped from the open list.
83. DONE (2026-11-24): each sin's seal rings its own chime. Each sin machine passes its index (`sinIndex` in `js/games/sins.js`), and
    `js/games/slots.js` plays a seal (an all-scatter win) as `chime` with that index; other wins sound as the kit does. The seven notes are
    distinct (item 171), and a forced seal win on each machine rings one chime with its own index (item 173). Correction (2026-11-24): an
    earlier note said the chime table had five notes, so two sins shared a pitch. It has eight.
84. DONE (2026-11-23): the Hold & Win bonus ends with a payout rattle. When the spin button's text leaves BONUS, `js/fx.js` plays
    one `coins` (16), once. The entry keeps the game's own `bonus` fanfare, so nothing doubles there. The first version planned a
    second `bonus`; dropped, because the start already plays one. Check: `node tools/playtest/bonusend.cjs` (entry 0, end 1, repeat 0).
85. DONE (2026-11-23): a loudness guard. `node tools/playtest/tracks.cjs --all` measures each of the 28 tracks in `TRACKS` in a
    fresh page, with `Math.random` seeded, over one full loop (capped at 14 seconds to fit the run). It exits 1 for a mean outside
    0.2 to 0.35; the lobby is reported, not judged (item 89). It took several rounds to get a measure that holds: short windows
    sampled one section of an eight-bar loop; a loop switched after another read that loop's reverb and delay tails; and the
    reverb and noise buffers are random, so each page differed. The earlier numbers in this item and in item 87 came from the
    in-sequence method, and they were wrong.
86. DONE (2026-11-23): the new cues obey the mute (`node tools/playtest/mutecues.cjs`: sound on, loop 0.47, chime 0.29, coin
    rattle 0.10; sound off, 0.02, 0, 0). With sound off (the M key), the Hold & Win payout rattle, the achievement chime and a
    family loop's start (Dice Rally, Card Room) make no sound: `getLevel()` stays at 0 through each. Check: a headless run that
    turns sound off, triggers the three, and reads the level after each. Mute was measured earlier on the unlock chime (item 18:
    0.02 with sound off, 0.39 on), so this extends that check to the new cues.
    The first run read the loop at 0.56 with sound off. The check itself had turned music back on, so the fix was in the check;
    `setSoundOn` (the M key) turns music and sound effects off together.
87. DONE (2026-11-23, corrected): the gains. The gains set earlier were calibrated on in-sequence readings, which read high. They
    are set again from fresh-page full-loop means (seeded): Dice Hall 0.75 (reads 0.31), Wheel Spin 1.9 (0.32), Minefield 2 (0.23),
    Your Progress 1.7 (0.33), Pattern Dice 1.35 (0.35), Vault Heist 0.75 (0.32), Hold and Win 0.65 (0.31), Dice Rally 0.42 (0.22).
    Crown Rush 0.7 (0.30) and Jackpot Swing 0.55 (0.27) are the art lane's tunes; the feel lane set their gains as a minimal change.
    The lobby is 0.65 (item 89). Poker Face, Red and Black, Lucky Draw and Heads or Tails kept their gains and are in band.
88. DONE (2026-11-23): the guard repeats. Two seeded runs in a row, after the gain fixes: the largest change in a loop whose gain
    did not change was 0.04. Item 88's earlier claim (a spread of 0.022) was for the in-sequence method and is withdrawn. Run-to-run
    noise is about 0.04, which is why a loop is rerun before its gain is changed.
89. DONE (2026-11-23), revised: the lobby. Item 6 kept its gain; the first pass here set `gain: 0.85` from an in-sequence reading of
    0.34. A fresh-page full-loop reading at 0.85 is 0.36, so the lobby is now 0.65, which reads 0.30, the middle of the game loops
    (0.25 to 0.33). Check: `--all` prints the lobby at 0.28 to 0.30, and no loop outside 0.2 to 0.35.
90. DONE (2026-11-23): a coverage check, `tools/playtest/feelcover.cjs` (six rounds per route, `window.__sfxLog` and a glow log on;
    `GAMES=all` or a list, `SMOKE_JOBS`, `PROGRESS`). The first full run drove 164 of 196 routes: it pressed only the round button,
    so 32 were never pressed, and 19 went quiet. The second run also presses up to two other controls in `#main` each round; that
    drove all but blackjack, and left 17 flagged. 178 routes passed a run with a round sound, a result sound and an animation.
    The 17: no animation at all (echo, gemstack, reaction, catch, coinpusher, gembreaker, pachinko, penalty; sounds are present, so
    this is the glow, pop and shake classes only, and a canvas or CSS animation would not show here: item 91). No sound or animation
    after six rounds, so the driver stopped before a result (lockpick, lottery, stack, bingo, gemswap, marbles, pickthreeboost,
    suithuntboost: item 92). Memory has sounds but no result sound: no pair matched in six rounds (item 92). Blackjack was not driven.
    The boost variants of ladder, pick box, star pair, vault key and coin streak have no sound calls of their own: they share the base
    game's `mount` function, so they are not gaps.
    Scope: the goal's major games are the table, bonus and slot routes (`cat` in `js/main.js`); the arcade set is the mini-games. The
    driver now presses an amount button (`₿5`, `$1`) and Draw. Blackjack, Pick Three Boost and Suit Hunt Boost pass, so every major
    route passes; the rest of the major set was not rerun with this step. Fifteen arcade routes stay flagged (items 91 and 92).
91. MOSTLY DONE (2026-11-23): the arcade result animation. `js/audio.js` has a listener hook (`onSfx`, which sees every sound with
    sound on or off), and `js/fx.js` pulses the game view on each win, big win, coin rattle or cash-out (a win pulse), and on each
    loss or bust (a loss pulse), unless a glow is already showing. Nine of the eleven now show an animation: echo, gemstack, reaction,
    catch, gembreaker, penalty, gemswap, lockpick and marbles. Pachinko is by design (`BY_DESIGN` in `feelcover.cjs`). Coin pusher
    pulses only on a push of three coins or more, which six rounds did not produce (item 92). First look at each game's own result element on a win and a loss, since a canvas or CSS change
    would not show in the class count. Only where nothing changes, add a result pulse: a watcher in `js/fx.js`, or a one-line
    `resultGlow` call in the game's file (a minimal games-lane change, named in the commit message). Check: `feelcover.cjs` lists
    The check is timing-sensitive: coinpusher, marbles, gemswap and lockpick can change between runs (a physics or race timer),
    so rerun a flagged one before fixing it. Check: no arcade route under "no animation" except pachinko (by design) and coin
    pusher (item 92).
92. DONE (2026-11-23): the arcade drivers. Stack (Space, and a tap on `.mg-board`), memory (two tiles a round), lottery (six picks, then
    its own draw), and the labels 'Try this code', 'Start race' and 'Call' now drive their routes. Lottery's miss played only a click,
    so `js/games/lottery.js` now plays `lose` there and shows a loss glow (one line each, a games-lane file, named in the commit).
    Decision, bingo: no result cue. A card has no loss; it waits for the next call, and only a full line plays `big`. Memory's result
    is a matched pair, which the driver cannot force; its match chime was measured under item 70. Still open: coin pusher's pulse
    needs a push of three coins or more, which six rounds did not produce (item 91).
93. DONE (2026-11-23): a regression baseline. `SAVE=<file>` writes the routes that pass; `COMPARE=<file>` exits 1 and names any baseline
    route that now fails. Checked: a five-route baseline compares clean (exit 0); a fabricated baseline that lists bingo as passing
    names bingo and exits 1. No real hook was broken, so the compare is tested only against a fabricated baseline.
94. DONE (2026-11-25): the forced-win pass for nine major games. `tools/playtest/forcewin.cjs` forces each route's random draws in an init
    script (roulette 1, red; slots 36; crash 999999999, cashed out at once; keno 0), or cycles them with the first five at 36 for the Gem Rush
    HD and Vault Rush routes, whose face-picking loop needs a varying draw. The draws count from each spin, not from page load (the first
    version counted from load, so the vault spins lost). Every route shows a win glow (fx-win) and a win-type sound: roulette (chime),
    slots, crash, keno, Gem Rush HD, Vault Rush and Vault Rush Boost. Two runs, both PASS (49 s on the second).
    Item 200 then added the rest of the store games: fifteen routes in all, all PASS in 103 s. The pass is run by hand, not in the runner
    (its time would push the runner's second half near eight minutes; item 188's split line).
95. DONE (2026-11-23), exempt, not driven: coin pusher. Its pulse fires only on a push of three coins or more, and six rounds (eight
    drops a round) pushed one coin at a time. Its animation is the plate flash and the coin burst on the tray, drawn on a canvas,
    which the class count cannot see. `feelcover.cjs` lists it as exempt with that reason, as it does pachinko. The three-coin pulse
    is still not driven: the physics decides it.
96. DONE (2026-11-23): Dice Hall's high first window. It is not a start transient and not a doubled track. From silence, at full
    gain, a fresh page reads 0.23 to 0.27 in four scenarios; switching music off and on reads 0.24 to 0.30, so no second copy plays.
    The high readings were short windows that caught a hit (one 1.2 second window read 0.57), or sampled one section of an eight-bar
    loop. The fix is the full-loop mean in item 85, which reads 0.31 at gain 0.75.
97. DONE (2026-11-23): reduced motion for the result pulse. `tools/playtest/pulsemotion.cjs` plays a loss sound on `echo` in two contexts:
    normal motion gives `fx-lose` as the computed animation; reduced motion adds the class, and the computed animation is `none`.
    The pulse still marks the view for the class-based check; only the motion is off.
98. DONE (2026-11-23): names that are never defined. `tools/playtest/sfxnames.cjs` reads every `sfx(...)` call under `js/` against the
    SFX table (27 names). Checked: no call uses a missing name, and no table name is unused. Its own check was proven with a planted
    typo (`sfx('clik')`), which it caught with exit 1; the probe file was removed. It skips comments and compared words such as
    `w.type === 'scatter'`, which are data, not sound names.
99. DONE (2026-11-23): the whole-lobby coverage record, refreshed. `feelcover.cjs` over all 196 routes in five batches (40, 40, 40,
    40, 36; 12 jobs). Flagged: 6 (blackjack, gemstack, gemswap, marbles, memory, pickthree), against 17 in the last full run (item
    90). Exempt, with reasons: bingo, coin pusher, pachinko. In this section the driver gained Hit and Stand, and blackjack now waits
    2.5 seconds a round, as the slot games do; blackjack then passed on two runs. Memory stays a driver limit (it needs a matched
    pair, item 104). Gemstack, gemswap, marbles and pickthree pass on some runs and not on others: their sounds depend on a timer
    inside the six rounds, so a flag from one run is rerun before it counts as a gap (item 105).
100. DONE (2026-11-23): the lobby's music waits for the first gesture. `tools/playtest/gesture.cjs` runs without the autoplay
    exemption (the policy a player's browser applies): on load no track plays (`getState().track` is null), and one click
    starts the lobby loop ("Lobby Groove"). No page errors.
101. DONE (2026-11-23): the mute and the sound log agree. `tools/playtest/mutecues.cjs` now also reads `window.__sfxLog` during the
    sound-off phase: the chime and the coin rattle are logged, and the level stays under 0.03 (0.02 and 0, with the rally loop at 0.02).
102. DONE (2026-11-23): the route check's loudness matches the loop check. `tools/playtest/tracks.cjs` (without `--all`) now measures
    Dice Rally and Dice Hall in fresh pages, seeded, over a full loop, as `--all` does. Route check: Dice Rally 0.22, Dice Hall 0.27;
    the last `--all` run read 0.22 and 0.31. Within 0.04, as the check requires.
103. DONE (2026-11-23): no game route plays the lobby loop by mistake. `tools/playtest/routeloop.cjs` opens each of the 196 lobby
    routes in a fresh page, makes one click, and reads the track. None plays "Lobby Groove" by mistake and none errors. The routes
    spread across 20 loops (Pattern Dice 34, Card Room 22, Velvet Table 22, Heads or Tails 23, Gem Rush Anthem 25, Poker Face 17,
    Total Roll 17, Dice Hall 7, Dice Rally 8, Vault Heist 8, and single routes for the rest).
104. DONE (2026-11-23): memory drives to a matched pair. The driver reads each card's face (the picture in its front), flips two
    face-down cards that match, and the match pulses both cards. A match lights the matched card (`fx-win`, 900 ms, in the match
    watcher of `js/fx.js`). Checked three runs: the chime and 12 win pulses each time, no gaps.
105. DONE (2026-11-23): gemswap and marbles are repeatable, and both had missing results. Gemswap: the driver presses Hint and swaps the
    two cells it shows (a valid match); a match now glows as a win (`resultGlow` after its coin or chime, one line in `js/games/gemswap.js`).
    Marbles: a losing pick played only `tick`; your marble's finish now plays `lose` and glows as a loss, and first place keeps `big`
    (two lines in `js/games/marbles.js`). Checked two runs: gemswap 18 win glows, marbles `lose` each time, no gaps.

106. DONE (2026-11-23): an index of the checks, in the State section (above "Backlog"): one row per script in `tools/playtest/` with
    its command, what it proves, and its time. The quick commands were run to confirm they still work; the long ones ran in batches
    in this section (items 99 and 103).

107. DONE (2026-11-23): the vault bonus on both vault routes. There is no `vault3d` route: `vaultrush` mounts `vault3d.js`, and `vaultboost`
    mounts the same module's `mountBoost`. `tools/playtest/bonusend.cjs` now runs both: no coin sound on entry, one on the end, none on a
    repeat, and the music reads "Hold and Win" during the bonus (music on, the bonus music starts only with it on).

108. DONE (2026-11-23): the seven sins play their chorale. `routeloop.cjs` on pride, greed, wrath, envy, sloth, gluttony and lust: all seven
    play "Seven Chorale", none plays the lobby loop, no errors.

109. DONE (2026-11-23): the coverage record for the changed routes. `feelcover.cjs` over the three batches that hold them: batch 00 (blackjack,
    40 routes): no gaps, bingo and coin pusher exempt. Batch 01 (gemswap, marbles, 40 routes): gemstack flagged once (no animation), and
    passes on a solo rerun: its animation comes from a bust in the six rounds, so it is timing-sensitive (item 110). Batch 02 (memory,
    40 routes): no gaps, pachinko exempt. Totals: 120 routes, one flag that did not repeat.
110. DONE (2026-11-23): gemstack has a steady result pulse. Each block that lands raises the tower a level, so it glows as a win (`resultGlow`
    after its landing sound, one line and an import in `js/games/gemstack.js`, games lane). Three runs of `feelcover.cjs`: 8 win glows and
    the bust loss each time, no gaps.

111. DONE (2026-11-23): the closing lobby coverage record, after items 104 to 110. `feelcover.cjs` over all 196 routes in five batches (40,
    40, 40, 40, 36): no gaps and no undriven routes. Exempt, with reasons: bingo, coin pusher, pachinko. Last full record (item 99) had 6
    flags; the three that were timing-sensitive (gemstack, gemswap, marbles) now pass on the routes' own changes (items 105 and 110).
113. DONE (2026-11-23): the State section is rewritten to the current status (see State above), with the open items and the checks index.

114. DONE (2026-11-23): the changelog audit. The ten behaviour changes of this section (Gem Stack landing, Gem Swap match, Marble Race loss,
    Memory match, Arcade results, Lottery miss, Music balance, Coin and card music, Dice rolls music, Hold & Win payout) each have a
    line under "## Feel lane". A spot check of 19 earlier names (the music loops, the big-win, mega-win and achievement cues, the stack
    drop) found each one too. No gap.
115. DONE (2026-11-23): the listening review covers the new cues. Four unchecked items in the Sound section of `REVIEW.md`: the new music
    loops (with their gains set from measured levels), the Hold & Win payout rattle, the arcade results and their loss sounds, and the memory,
    Gem Stack and Gem Swap glows. None is ticked; the person's review stays with the person (lane rules, "What still needs a person").

116. DONE (2026-11-23): the cheap checks re-run on the tree at aecddec, all exit 0: `tracks.cjs`, `mutecues.cjs`, `bonusend.cjs`,
    `pulsemotion.cjs`, `gesture.cjs`, `sfxnames.cjs`. The results are recorded here; the Checks index names each command.
117. DONE (2026-11-23): the music steps back under a big win. `duckMusicFor(2000)` (new in `js/audio.js`) lowers the music bus to 30% when the
    big-win banner opens, and returns it over about a second; the sound effects are not ducked, so the fanfare plays at full level.
    `tools/playtest/bannerduck.cjs` reads the bus gain: 0.72 before, 0.22 during, 0.66 about 2.6 seconds in.

118. DONE (2026-11-23): the README's music and sound section matches the game. The "Five tracks" bullet described the start of the lane; it now
    says a loop per game family, and the big-win duck. The effects bullet says a win, loss or bust lights the view, and that slot wins that
    pay no more than the bet stay quiet (the slot kit's `quiet` path, which the pulse never sees). `README.md` is a shared file: the
    change is these two bullets only.

119. DONE (2026-11-23): the progress page plays its own loop. `routeloop.cjs` on `#/progress` prints "Your Progress", with no error.
120. DONE (2026-11-23): a win pulse at phone width, looked at. Two screenshots at 390 px, deviceScaleFactor 2, kept in the scratchpad: memory's
    matched diamonds carry a clear gold glow, which stays inside each card and fits the board; the lottery miss (one match) shows the loss
    pulse as a subtle view glow, with nothing clipped and no sideways scroll. The lottery now waits for Draw (it no longer draws by itself
    at six picks); the coverage driver presses Draw.

121. DONE (2026-11-23): the result pulse runs with the sound off. `tools/playtest/pulsesound.cjs` turns the sound off and fires a win and a loss:
    `fx-win` and `fx-lose` show on the game view each time. The mute silences the sound only.

122. DONE (2026-11-23): the Sound button's bars follow the output level. `tools/playtest/eqbars.cjs`: with the sound on and the lobby loop playing,
    the bars move by 0.46 (their heights are set from the level); with the sound off, they move by 0.02 after two seconds, the analyser's floor,
    about two pixels. The check passes at a threshold of 0.1 on, 0.03 off.
123. DONE (2026-11-23): the lottery's coverage passes after it started waiting for Draw. `feelcover.cjs` on `lottery`, two runs: a loss sound
    (`lose`) and four loss glows each time, no gaps.

124. DONE (2026-11-23): the memory match pulse clears itself. `tools/playtest/matchpulse.cjs` flips a pair: both cards glow at 300 ms, and
    none does after 1.5 seconds.

125. DONE (2026-11-23): the crash climb's ticks are rate-limited. `tools/playtest/climbtick.cjs` bets on the crash route and counts `tick` for
    five seconds: 2 ticks. The check proves the cap (at most 13 in five seconds); a round that crashes early would also give few ticks, so
    it does not prove a steady climb.
126. DONE (2026-11-23): the loudness guard runs in two foreground halves. `TRACKS_PART=1 node tools/playtest/tracks.cjs --all` (14 loops, 4 min 11 s)
    and `TRACKS_PART=2` (14 loops): together the 28 loops, each once. Half 2 put Pattern Dice at 0.351, on the band's edge; its gain is now 1.25
    (0.311 on the next run). Both halves pass.
127. DONE (2026-11-23): one spin sound per spin on the slot machines. `tools/playtest/spinsound.cjs` presses Spin once on each of six machines
    (slots, slotsboost, vaultrush, vaultboost, gem3d, gemhd) and counts the `spin` calls in the sound log 300 ms later: one each. It does not
    count a spin on a stopped reel; the stop sound is `stop`, separate.

128. DONE (2026-11-23): the lobby's hover tick fires once per tile entered. `tools/playtest/hovertick.cjs` moves the mouse across three tiles (three
    ticks) and then within the last one (none). The tiles sit below the first screen, so the check scrolls each into view first.

129. DONE (2026-11-23): one stop sound per reel. `tools/playtest/stopcount.cjs` spins each of the six slot machines once and counts the stop calls
    after the spin settles: five on each, matching the five reels (the `.reel` elements on the two 2D machines; the slot kit's five on the four
    machines that draw their reels on a canvas, recorded as `kit`).

130. DONE (2026-11-23): the search box ticks once on focus. `tools/playtest/searchtick.cjs` focuses `.game-search` (one tick) and types three
    letters (none more).

131. DONE (2026-11-23): a stack drop makes one sound per press. `tools/playtest/stackdrop.cjs`: three Space presses give three drops; a held
    key gives one (its first press), and its auto-repeats none.
132. DONE (2026-11-23): a big win is announced once. `tools/playtest/bigwin.cjs` runs a round through the store (`placeBet`, `payout`,
    `finishRound`; amounts are in cents, so a bet of 500 is 5.00): a 10x return shows BIG WIN, a 30x return shows MEGA WIN, and each plays one
    `big` fanfare and shows one banner.
133. DONE (2026-11-23): the plinko cue plays once at five times the stake. `tools/playtest/plinkocoins.cjs` runs two store rounds on `#/plinko`: five
    times the stake gives one `coins` call, four times gives none.

134. DONE (2026-11-23): the big-win banner and its fanfare under reduced motion. `tools/playtest/bigwin.cjs` with `REDUCED_MOTION=1`: BIG WIN and
    MEGA WIN each show one banner and play one `big` fanfare, the same as with motion on.
135. DONE (2026-11-23): a push shows nothing. `tools/playtest/roundglow.cjs`: a store round back at its stake gives no glow and no banner.
136. DONE (2026-11-23): a loss glows the view once. The same check: nothing back gives one `fx-lose` and no banner.
137. DONE (2026-11-23): a small win glows once and stays quiet. The same check: 1.5 times the stake gives one `fx-win`, no banner. The first
    version counted the view's mutation records and read two glows for one add; the check now counts the real `add` calls to the view's class list.
138. DONE (2026-11-23): quiet toasts silence the achievement chime. `tools/playtest/quietchime.cjs`: a first round unlocks two achievements; with
    quiet toasts off that gives two toasts and two chimes, with them on none of either.

139. DONE (2026-11-23): the daily claim plays one coin shower. `tools/playtest/dailycoins.cjs` seeds an old claim date and an empty purse (a fresh
    profile has already collected today), clicks COLLECT once, and counts one `coins` call; the button is gone afterwards. The click is
    dispatched from the page: a pointer click timed out in Playwright's stability wait, while the element is on top at its centre (checked),
    so this is the test's wait, not a covered button.
140. DONE (2026-11-23): no sound effect is too loud. `tools/playtest/sfxlevels.cjs` fires each of the 27 effects once with the music off and keeps the
    peak of the level meter: all between 0.33 (`shimmer`) and 0.83 (`card`), none at 0.9 or more, none under 0.02. The loudest: card 0.83,
    win 0.81, cashout 0.68, tension 0.67. (The meter saturates at 1, so 0.9 is a loud-but-not-clipping line; the listening review still
    judges the sound.)

141. DONE (2026-11-23): one command for the quick feel checks. `bash tools/playtest/feelall.sh` runs 21 checks (the Checks index's quick rows),
    prints PASS or FAIL for each, and exits 1 on any failure. On the current tree: all 21 pass, in 4 minutes 19 seconds. The long checks
    (`tracks.cjs --all` in its two halves, the batched coverage and loop sweeps) are listed in the script's header.
142. DONE (2026-11-23): a bet amount button makes one click. `tools/playtest/controlsound.cjs`: pressing ₿5 on blackjack plays one `click` or `chip`.
143. DONE (2026-11-23): the M key turns the sound off and on, one toast each. The same check: M gives `soundOn()` false and "Sound off"; M again gives
    true and "Sound on".
144. DONE (2026-11-23): Turbo is about twice as fast. `tools/playtest/turbospeed.cjs`: a normal spin takes 2109 ms from the press to the fifth
    reel stop, a Turbo spin 932 ms: a ratio of 0.44 (the pacing predicts 0.42). The slot machines stop reels with `reelstop`, so the check counts both names.

145. DONE (2026-11-23): the coin shower leaves no canvas behind. `tools/playtest/showerclean.cjs`: a 10x round draws its shower (two canvases
    during it), and none is left six seconds later; with reduced motion no shower canvas is drawn at all.
146. DONE (2026-11-23): two big wins in quick succession show one banner. `tools/playtest/storerounds.cjs`: two 10x rounds in the same tick give one
    BIG WIN banner and one `big` fanfare, because the watcher merges them. (A pair of rounds spaced by a timer was not reliable: on a busy
    page the 100 ms wait took about 400 ms, and a second big win more than 300 ms after the first is allowed to announce, as designed.)

147. DONE (2026-11-23): the chip history records each round. The same check: a round at 5.00 back on 7.50 adds `bet` 500, then `win` 750.

148. DONE (2026-11-23): a new loop fades in, not cut in. `tools/playtest/loopfade.cjs` measures the level: 0.035 in the first 300 ms after a loop
    starts, 0.21 at 1 second. (The bus gain reads its scheduled target at once, so the fades are measured from the level; `trackState()` in
    `js/audio.js` lists the loops still playing, for the test.)
149. DONE (2026-11-23): a route change fades the old loop out. The same check: the lobby loop's level is 0.29 before the stop, 0.18 in its first
    300 ms, and 0.02 at 1.1 seconds; the loop is removed afterwards.
150. DONE (2026-11-23): Gem Rush picks a tune at random on each open. `tools/playtest/gemtunes.cjs`: ten fresh opens gave four titles (Star Scatter
    Stomp, Jackpot Swing, Velvet Crown, Crown Rush).

151. DONE (2026-11-23): the lobby coverage record refreshed after items 144 to 150. `feelcover.cjs` over all 196 routes in five batches (40, 40, 40,
    40, 36): no undriven route, no gap that repeats. Batch 01 flagged fourfacesboost and gemstack once each; both passed on a rerun (their sounds
    and glows depend on a timer or a bust inside the six rounds). Exempt, with reasons: bingo, coin pusher, pachinko.

152. DONE (2026-11-23): the whole lobby through the smoke test after items 144 to 150. `GAMES=all SMOKE_JOBS=12 SMOKE_STRICT=1` in five batches (40, 40,
    40, 40, 36): 196 routes, no page or console error.

153. DONE (2026-11-23): both halves of the loudness guard after the gain changes. `TRACKS_PART=1` (14 loops) and `TRACKS_PART=2` (14 loops) both exit 0:
    every loop is in the band (0.216 for Velvet Table to 0.333 for Wheel Spin; the lobby 0.291, reported only).
154. DONE (2026-11-23): a landed gem stack block plays a win-type sound. Decision: a landing plays `coin` (a result sound), and the `chime` still rings
    every five levels; the `stop` thud is gone from the landing (`js/games/gemstack.js`, one line, games lane). Three `feelcover.cjs` runs: coin and
    chime-free win glows (8 to 10 each), no gaps. The sound is for the listening review.

155. DONE (2026-11-23): fourfacesboost is driven reliably. Its controls are the die faces (⚀ to ⚅) and a Roll button: the driver now picks one face
    per round, cycling through all six, before the roll. Three runs pass, with a win or a loss each time (a random roll: four wins and four
    losses in one run, eight glows each).

156. DONE (2026-11-23): the State section's open list matches the backlog. It listed items 113 and 114 (both finished) and did not list 83 and 94 in
    the same form; it now lists the open items, and this line is the check.
157. DONE (2026-11-23): the big-win banner reads at phone width. A screenshot at 390 px (scratchpad, `phone390-banner.png`): the title "BIG WIN" is
    whole, the banner is the full width, and the page does not scroll sideways (scroll width 390, viewport 390). One observation, not changed: the
    coin shower (z-index 75) draws over the banner for its first second or so, so coins cross the amount, which is still readable in the frame.
    Moving the banner above the shower is a visual call for the ui lane's `css/app.css` (the `.bw` layer), so it is recorded here, not made.

158. DONE (2026-11-23): the coin shower does not block taps. `tools/playtest/showertaps.cjs`: the shower's canvas has `pointer-events: none`, so a tap
    during a 10x shower reaches the control beneath. Reported, not judged: the big-win banner is a separate layer that closes on a tap (`js/fx.js`,
    `onclick: close`), so it covers the screen for its few seconds by design.
159. DONE (2026-11-23): the big-win amount is not crossed by coins. Decision: the banner sits above the shower. `css/motion.css` (the feel lane's file,
    loaded after `app.css`) sets `.bw { z-index: 80 }`, above the shower's 75; the banner's dark layer dims the coins behind it. The phone-width
    screenshot (`phone390b-banner.png` in the scratchpad) shows "₿45.00" whole. Observation for the features and ui lanes, not changed here: two
    achievement toasts that unlock together stack on top of each other at the bottom of the screen.

160. DONE (2026-11-23): the listening-review items are complete. REVIEW.md's Sound section has an unchecked line for each new cue: the music loops, the
    Hold & Win payout rattle, the arcade results, and the memory, Gem Stack and Gem Swap glows. The Gem Stack line now says the landing plays a coin
    (item 154). None is ticked.
161. DONE (2026-11-23): the music and sound choices are remembered. `tools/playtest/choicestick.cjs`: music off and effects on, a reload keeps both.

162. DONE (2026-11-23): the sound quiets during a dialog. `tools/playtest/duckdialog.cjs` seeds a break, loads the lobby, and reads `isDucked()` (a
    read-only helper added to `js/audio.js`): true with the lock dialog open, false after "Back to lobby". The reality-check dialog uses the same duck.
163. DONE (2026-11-23): the one-command runner has every quick check in the index. `tools/playtest/feelall.sh` now runs 31 scripts, the same 31 as the
    quick rows of the Checks index (choicestick, duckdialog and showertaps were missing; bannerduck was in the runner but not the index).
164. DONE (2026-11-23): the runner's measured time is in the index. `bash tools/playtest/feelall.sh` on the tree: 31 PASS, 0 FAIL, 450 seconds (7 minutes
    30 seconds). Two checks failed on the first run and were fixed: controlsound's bet click is dispatched from the page (a pointer click waited in
    Playwright's stability check), and mutecues retries the coin rattle once with sound on (its peak read 0.018 on one run).
165. DONE (2026-11-23): achievements that unlock together chime once, and the achievement chime plays again. Two unlocks in one round used to
    chime twice. The watcher now plays the chime once per 800 ms and still sparkles each toast (`js/fx.js`). Finding: the chime had stopped playing on
    `main`, because toasts moved into the page's live region and the watcher observed only the body's direct children. It now watches the whole
    body (filtered to toasts). `tools/playtest/quietchime.cjs`: quiet toasts off gives 1 chime for 2 toasts; on gives none.
166. DONE (2026-11-23): a round that raises the level and unlocks an achievement plays each cue once. `tools/playtest/levelchime.cjs`: from 24 XP
    (one short of level 2), one round gives the level-up fanfare (`win`, once) and the achievement chime (`chime`, once).
167. DONE (2026-11-23): the lobby makes no sound while idle. `tools/playtest/idlequiet.cjs`: ten seconds with no input gives no sound call at all, so
    the watchers and the ambient animations play nothing on their own.
168. DONE (2026-11-23): the runner splits into two halves. `FEELALL_PART=1 bash tools/playtest/feelall.sh` (17 checks, 4 min 16 s, all PASS) and
    `FEELALL_PART=2` (16 checks): together the 33 checks, each once. A dialog check failed once on the second half (its "Back to lobby" pointer
    click waited); it is dispatched now, and passes three runs in a row.

169. OPEN: each session records the usage figures before it starts a section. The Usage limits section of these notes says what to write. Check: the
    section's figure line holds a real reading (or "not visible") from the start of the session that reads it, and is updated then.
170. DONE (2026-11-23): reduced motion removes the achievement sparkles. `tools/playtest/reducedsparks.cjs`: a first round adds sparkle layers with normal
    motion (three) and none with the reduce preference (`winSparkles` returns early), with the sound still due.

171. DONE (2026-11-24): each sin's seal chime rings its own note. `tools/playtest/sealpitch.cjs` calls `sfx('chime', i)` for the sin
    indices 0 to 6 and reads the frequency each bell's fundamental is given: the seven match the first seven entries of PENTA in
    `js/audio.js` (523 to 1175 Hz) and all differ. It proves the note for each index, not the seal win itself (item 94).
172. DONE (2026-11-24): a chip burst for a mid-size win. A round that returns three times the stake or more, under ten times (where the
    coin shower takes over), throws ten gold coins from the middle of the stage: `chipBurst` in `js/fx.js`, beside `winSparkles`, from the
    store watcher, with the coin art and a rise and fall in `css/motion.css`. Off under reduced motion, and removed after about 1.6 s.
    Check: `tools/playtest/chipburst.cjs` (1.5x: none; 3x: ten; 3x with reduced motion: none; 10x: none; nothing left after 2 s). A
    frame at 390 px (2x) shows the coins scattered over the stage, not over the banner or the controls.

173. DONE (2026-11-24): each sin's seal, forced. `tools/playtest/sealforce.cjs` finds reel stops in the page, from the real strips and
    paytable, that land three or more seals and no line win; a test-only queue feeds those stops to `randInt` (through
    `crypto.getRandomValues`), and every achievement is unlocked first so an achievement chime (the same `chime` as a seal) cannot be
    mistaken for one. All seven sins pass: one `chime` each, with arguments 0 to 6, and no other win sound. The first run failed on pride
    for that reason only (an achievement chime, argument 4, in the same window).
    Dropped, not blocked: the arcade chip burst that this item named first. `resultGlow` fires once per gem landing and per match
    (gem stack, gem swap), so a burst there would be noise; the lottery and marbles wins happen once a round and cannot be forced yet
    (item 94).

174. DONE (2026-11-24): the whole-lobby smoke after the chip burst and the seal checks. The lobby has 261 routes now. The first
    run (12 jobs, strict) was killed at the ten-minute limit with 225 routes clean and 36 cut off; the 36 were rerun in a second batch, exit 0,
    36 clean. Result under Smoke runs. The one-run check cannot be met any more: item 175 splits the run.

175. DONE (2026-11-24): the whole-lobby smoke in batches. `tools/playtest/lobbybatch.cjs <batch> <of>` reads the lobby's tiles,
    runs one slice through `smoke.cjs` with `SMOKE_STRICT=1` and `SMOKE_JOBS=12`, and prints a clean count. The lobby is 263 routes: batch 1 of 2
    (132 routes) passed in 382 s, batch 2 of 2 (131 routes) in 329 s, both exit 0. Each call stays under ten minutes.


176. DONE (2026-11-24): Repeat Roll starts the Dice Hall loop. It rolls one six-sided die, so it belongs with the dice games, not with
    the shared lounge loop it had (no music family matched its name). `js/audio.js`: `repeatroll` joins the Dice Hall family. Check:
    `tools/playtest/repeatrolltrack.cjs` (both routes report Dice Hall and are audible).
177. DONE (2026-11-24): every lobby route is decided. `tools/playtest/routetracks.cjs` reads the loop each of the 263 routes starts.
    37 started Velvet Table (the lounge loop); each now has a family in `js/audio.js` (the FAMILIES rules, with boosts matched too), or a
    recorded reason to stay: Card Room (Both High, Both Low, Pick a Color, Pick a Rank, and the Face Cards, Odd Three and Rising Three
    boosts, which item 81's anchors had missed and which played Dice Hall), Poker Face (21 Plus Three, Three of a Color), Heads or Tails
    (First Tail, Longest Run), Dice Hall (Sum to Ten, Top Die Boost), Pattern Dice (Double Pick, Triple Pick), Coin Rush, the arcade loop
    (Bingo, Lucky Numbers, Lockpick, Gem Pairs), Lucky Draw (Pick Three of Ten, the keno loop), Vault Heist (Vault Key), Minefield (Mines
    Boost), Red and Black (Roulette Boost), and Repeat Roll (item 176). Still on Velvet Table, decided: Random Walk and its boost (no family
    fits a short walk on a ladder) and Rock Paper Scissors and its boost (item 178). The sweep fails on any other route left on Velvet Table.
    Result: 263 routes, each with a track, no errors; Velvet Table 4 routes, all decided. Later the lobby grew to 267 (New High, New High
    Boost, Roll and Flip, Roll and Flip Boost, from the games lane): the sweep failed on them as undecided, and they were given Dice Hall
    (New High: three dice, as Top Die Boost) and Heads or Tails (Roll and Flip: the coins). The sweep now passes with 267 routes.
    Later the lobby grew to 271 (Six Again and its boost, Two From the Bag and its boost, from the games lane): Six Again joins Dice Hall
    (a six rolls again: dice), and Two From the Bag stays on Velvet Table with its reason (a draw of balls, no family). The sweep passes.
    Each time the lobby grows, the sweep fails on the new routes until they get a family or a recorded reason.

178. DONE (2026-11-24): Rock Paper Scissors has its own loop, the Hand Game (`js/audio.js`, the `rps` track, 112 bpm, a bright G
    major with a plucked comp and a bell). It reads 0.43 at full gain, above the 0.35 band, so its gain is 0.65: `tracks.cjs --all` (second
    half) reads 0.288 and passes every track in that half. `rps` and `rpsboost` start Hand Game (`routetracks.cjs`).

179. DONE (2026-11-24): Random Walk has its own loop, the Ladder Walk (`js/audio.js`, the `walk` track, 96 bpm, a soft D minor with
    a steady stepping bass). Gain 0.7: `tracks.cjs --all` (second half) reads 0.242, inside the band, and passes every track in that half.
    `walk` and `walkboost` start Ladder Walk (`routetracks.cjs`).

180. DONE (2026-11-24): Two From the Bag has its own loop, the Bag Draw (`js/audio.js`, the `bag` track, 104 bpm, a swung A minor).
    Gain 0.7: `tracks.cjs --all` (second half) reads 0.255, inside the band. `twobag` and `twobagboost` start Bag Draw. The sweep found
    two more routes from the games lane on the lounge loop, and both now have families: Edge Walk and its boost join Ladder Walk (a walk
    from zero, as Random Walk), and Let It Ride and its boost join Poker Face (three cards). `routetracks.cjs`: 278 routes, each with a
    track, none on Velvet Table, no errors. The lounge exception list is empty.

181. DONE (2026-11-24): `routetracks.cjs` is in the runner (`feelall.sh`, part 2, 39 checks now) and runs in about a minute, not three.
    One page per worker, and each route is opened by changing the hash, so the page is not loaded again. The result matches the last full run:
    278 routes, none on Velvet Table, no errors.

182. DONE (2026-11-24): Lucky Numbers throws a burst of coins on a win (three or more matches), a celebration only, since the game pays no
    money. `js/games/lottery.js`: `chipBurst(root)` on `k >= 3`, beside the glow. `tools/playtest/arcadeburst.cjs` forces the draw: the page
    finds a sequence of six draws with the game's own `drawBalls` and `matchCount`, and the test queue feeds them to `randInt`. Checked: a
    three-match draw throws ten coins, a loss throws none, and reduced motion throws none. The marble race stays open as item 183: its
    winner comes from the physics, so it cannot be forced the same way.

183. DONE (2026-11-24): the marble race throws a burst of coins when the backed marble finishes first (`js/games/marbles.js`, `finish`,
    beside the glow; a games-lane file, a two-line change named in the commit). `tools/playtest/marbleburst.cjs` backs Blue and runs races
    until it has measured one win and one loss: the win threw ten coins, the loss none (33 s). Red is not used: see the finding below.
    Finding, not fixed (the games lane's file): the race is not fair to every colour. In a probe (scratch, not in the repo), Red finished
    3rd to 5th in all 25 races of the check, and Gold in 4 of 4 races (5, 4, 5, 4). Blue won 3 of 4 (2, 1, 1, 1) and Violet 3 of 4 (1, 5, 1,
    1). The start positions and the release order differ by colour (`js/games/marbles.js`, `start`: x = 100 + i*12, y = 40 - i*14). The
    games lane should look at this before the Marble Race return is trusted. A task suggestion for that lane timed out twice when queued, so
    this note and the commit 5bb8aa88 are the record; the games lane should take it up from here.

184. DONE (2026-11-24): clearing Gem Pairs throws a burst of coins once, at the end (a celebration only; the game pays no money). One line in
    `finish()` of `js/minigames/memory.js` (the features lane's file; the commit names it), and `chipBurst` is imported from `js/fx.js`.
    `tools/playtest/memoryburst.cjs` clears the board pair by pair, reading each hidden card's face: no coins at four pairs, ten at the end,
    and the result is shown (`New best, +120` on a fresh page). Added to the runner (41 checks).

185. DONE (2026-11-24): a completed Bingo line glows and throws a coin burst (free play; a celebration only). The premise was partly wrong: a
    completed line already played the big-win fanfare (`sfx('big')`), and the earlier note that Bingo had no result cue was out of date.
    What was missing was the visual: `js/games/bingo.js` (games lane's file; the commit names it) calls `resultGlow(root, 2, 1)` and
    `chipBurst(root)` in `checkWin`. `tools/playtest/bingoline.cjs` turns on Auto call and lets the caller run (about 45 calls): no coins
    before the win, ten after, and the glow is seen. Two runs: 45 and 44 calls, both pass (about 50 s each). Added to the runner (42 checks).

186. DECIDED (2026-11-24), no code: Pachinko has no result. It is a free-play histogram: a ball lands and is counted, and nothing pays
    or loses (`js/games/pachinko.js`: "nothing is staked or paid"). A result cue would have nothing to report. It keeps its drop sound
    (`chip`) and its landing coin (`coin`) with a burst of particles. Rejected: a cue for each bin, which would be noise on a counter.

187. BLOCKED (2026-11-24): the coin pusher's three-coin pulse, not driven by any check. `tools/playtest/coinpusherpush.cjs` drops coins
    at the game's pace, moving the pointer to a random place on the shelf before each drop, and waits for a push of three. Evidence: four
    runs, 245, 245, 107 and 422 drops; one three-coin push (107 drops, 48 s, the pulse seen), and none in the other 774 drops. Pushes of one
    or two coins are common (320 and 30 in the last run). A three-coin push is too rare to be a check that passes reliably. Unblock: a
    test seam in `js/games/coinpusher.js` (the games lane's file) that lands three coins together, or a plate that pushes more often in a
    test build. The check stays in `tools/playtest/` for a person or a later session; it is not in the runner.

188. DONE (2026-11-24): the runner's halves are timed. `FEELALL_PART=1` took 6 min 54 s (21 checks, all PASS) and `FEELALL_PART=2` took
    4 min 8 s (21 checks, all PASS): 42 in all. Part 1 is under the eight-minute split line, so the runner is not split. The timing is in the
    Checks index.

189. DONE (2026-11-24): reduced motion throws no coin burst for Gem Pairs or Bingo. `memoryburst.cjs` and `bingoline.cjs` take
    `REDUCED_MOTION=1`: the board clears (8 pairs) or the line completes, the result shows, and no coins fly (0). Both are in the runner
    as `memoryreduce` and `bingoreduce`. The normal runs still pass (the Gem Pairs run: ten coins at the end, none at four pairs).

190. DONE (2026-11-24): Lockpick's crack glows and throws the coin burst (free play; points only). `js/minigames/lockpick.js` (the
    features lane's file, two lines named in the commit): `resultGlow(root, 2, 1)` and `chipBurst(root)` in `end(true)`. The code comes from
    `Math.random` at Start, so `tools/playtest/lockpickburst.cjs` seeds it (3, 1, 4): a wrong guess first throws none, the right code
    throws ten coins and glows. Reduced motion: the crack still glows, with no coins (`REDUCED_MOTION=1`). Both in the runner (`lockpick`,
    `lockpickreduce`).

191. BLOCKED (2026-11-24): a Gem Breaker level clear glows and throws the coin burst. The level clear already plays a chime and the
    win message (`js/games/gembreaker.js`, `nextLevel`). A check cannot see the ball or the bricks: both are drawn on a canvas and kept in
    closure variables (`bricks`, the ball's position). Not attempted beyond reading the code. Unblock: a test seam in
    `js/games/gembreaker.js` (the games lane's file) that reports the bricks left and the ball's position, or a level that starts with
    one brick. Until then the feel lane leaves Gem Breaker's clear with its chime and message.

192. DONE (2026-11-24): ten 3x store rounds 200 ms apart throw ten bursts, one each (`layersCreated` 10), at most seven layers on the page at
    once (a burst lasts about 1.6 s), and none left after 3.5 s. `tools/playtest/rapidburst.cjs`; in the runner (47 checks).

193. DONE (2026-11-24): `marbleburst.cjs` ran three times, all PASS, in 78 s (5 races), 35 s (2 races) and 46 s (3 races). The average
    is about a minute, but the number of races is chance, and the worst case is 25 races (about 6 minutes). The runner's second half already
    takes about five minutes, so the check stays by hand. The Checks index has its times.

194. DONE (2026-11-24): the whole-lobby coverage re-run (`feelcover.cjs`, 278 routes, in ten batches of 30 at six jobs). Every route
    reports its sounds and glows, with no gap. Three gaps were the driver's own, not the games': Edge Walk and its boost were never picked or
    walked (the driver now presses an `.ew-pick` and then Walk); Four Faces and its boost needed four faces picked, not one (the driver now
    picks four, and Walk is in its action list). A false gap for Four Faces came from running batch 4 at twelve jobs: its clicks timed out
    under load (item 195). Batches at twelve jobs (1, 2, 5, 6) passed with no gaps; batches at six (3, 4, 7 to 10) passed too.

195. DONE (2026-11-24): the coverage driver's Four Faces and Edge Walk steps use clicks dispatched in the page, so a slow page cannot
    make them miss. Batch 4 (with Four Faces) at twelve jobs: no gap, and Four Faces shows its sounds and glows (`cover-prog-4`, 129 s).
    One run at twelve jobs, so the flake is cured for this batch, not proven; the other steps still use the 800 ms click, and a gap at
    twelve jobs should be rerun at six before it is counted.

196. DONE (2026-11-24): Bingo is driven and leaves the exempt list. `tools/playtest/feelcover.cjs` calls Bingo's Call button until a
    line completes (dispatched clicks, at most 75 calls): the route plays `tick` and `big` and shows eight win glows, with no gap. Its
    exempt entry is gone. Pachinko and the coin pusher stay exempt, with their reasons.

197. DONE (2026-11-25): the coverage's clicks are dispatched in the page (`tools/playtest/feelcover.cjs`, the `.click({ timeout })`
    calls that counted no action; the two that count actions stay Playwright clicks). Batches 1, 2, 5 and 6 at twelve jobs (5 with a time
    limit of 560 s: the first try hit the 280 s limit and reported marbles as a fatal page close) show no gap: 30 routes each.

198. DONE (2026-11-25): a five-hour pause clears by itself at its reset, as the owner asked. `main` had a pause script from another lane
    (`tools/lane/usage-pause.cjs` pause and check, with the wake-up at the reset; the Stop hook keeps no clock by design). This lane kept
    that design: the first version put a clock into the hook, and that was dropped. Added to the script: `clear`, which removes a five-hour
    pause once its reset has passed, without a figure; a weekly pause is refused. The wake-up's message says so. The shared rules
    (`docs/lanes/README.md`, the usage section; a minimal change named in the commit) carry the rule. Check:
    `node tools/lane/usage-pause-test.cjs` (16 of 16 PASS on 2026-11-25; the 3 `clear` cases are new).
199. OPEN: the first real usage pause after this change ends with the lane resumed at its restart time, by the scheduled wake-up. Check: the notes record the pause's `restart:` line, the time the lane resumed, and which path resumed it. Until a
    pause happens, this item is the watch on the change.

200. DONE (2026-11-25): the forced-win pass covers the major store games. Added: dice and coin flip (a draw of 0), Mines (0, reveal until a
    gem, then cash out), Wheel Spin (99), Plinko (0), Scratch (999), Blackjack (0, deal and stand), Hi-Lo (a seven against a King: the first
    draw 6, the next 12, from the deal). Fifteen routes, all PASS (`tools/playtest/forcewin.cjs`, 103 s). The pass is kept out of the runner.

201. DONE (2026-11-25): the seven sin machines are in the forced-win pass. Each sin's seal is forced through the randInt queue (the
    `sealforce.cjs` method, with the achievements unlocked first) and must show a win glow and a chime whose argument is the sin's index
    (Pride 0 to Lust 6). All seven PASS. The pass now has 22 routes, all PASS in 163 s.

202. DONE (2026-11-25): the newer table games are in the forced-win pass, boosts included: Rock Paper Scissors, Six Again, Roll and Flip, Edge
    Walk, Random Walk, New High, Two From the Bag (a draw of 0: the balls win for One red) and Let It Ride (a draw of 0: three of a kind). The
    pass has 38 routes in all, every one PASS, in 264 s.
203. DONE (2026-11-25): the arcade free-play wins are in the pass: Lucky Numbers (a queue of draws with three matches, as `arcadeburst.cjs`),
    Lockpick (three Math.random values for the code, as `lockpickburst.cjs`), Gem Pairs (the pairs found by their faces, as `memoryburst.cjs`;
    its win is the coin burst, so a win counts as a glow or eight coins) and Bingo (the caller runs to a line, as `bingoline.cjs`). The pass
    has 42 routes, all PASS in 297 s.
204. DONE (2026-11-25): the pass runs six routes at a time (`FORCEWIN_JOBS`, default 6): 42 routes, all PASS, in 61 s. It is part 2 of the
    runner (the last check): part 2 took 4 min 46 s, with 24 checks, all PASS.
205. DONE (2026-11-25): the runner has three parts (`FEELALL_PART=1`, `2`, `3`, 16 checks each, by position in the list). All 48 PASS. Timed: part 1
    5 min 55 s, part 2 2 min 36 s, part 3 3 min 54 s. The target was under five minutes for each part, so part 1 misses it by 55 s. Item 206.
206. DONE (2026-11-25): the runner has four parts (`FEELALL_PART=1` to `4`, 12 checks each, by position in the list; `PARTS=4` in
    `feelall.sh`). All 48 PASS. Timed: part 1 4 min 58 s, part 2 2 min 15 s, part 3 1 min 57 s, part 4 2 min 50 s: each under five minutes.
207. DONE (2026-11-25): `bash tools/playtest/feelall.sh --count` prints each part's size and the total, and exits 0 only when the four parts cover
    all 48 checks once and none is empty. Run: parts 12, 12, 12, 12; total 48, covered 48; exit 0.
208. DONE (2026-11-25): `bash tools/playtest/feelall.sh --index` lists the runner's checks by their script names and checks each is in the Checks
    index (backticked). Run: 48 of 48 in the index, exit 0. A negative test (a copy with an extra check and no index row) fails, exit 1 (the
    copy is removed).
209. DONE (2026-11-25): a found Gem Pairs pair sparkles on its card (`js/minigames/memory.js`, `winSparkles(a.el, 8)` in the match branch; the
    features lane's file, one line plus the import, named in the commit). `tools/playtest/matchsparkle.cjs`: one sparkle layer with normal motion,
    none with `REDUCED_MOTION=1`. Both in the runner (50 checks); `memoryburst.cjs` still passes.
210. OPEN (partly, 2026-11-25): the runner has five parts now (`PARTS=5`, 10 checks each, 50 in all), because four parts put 13 checks in
    part 1 at 5 min 27 s. Timed: part 1 4 min 15 s, part 2 2 min 13 s, part 3 1 min 56 s, all PASS. Parts 4 and 5 are not timed yet. Check:
    each part under five minutes, all 50 checks PASS across the five, and `--count` and `--index` exit 0 (both do now).
211. DONE (2026-11-25): the bust sound's kick is quieter (`js/audio.js`, `bust`: the kick's velocity 0.9 to 0.6). `tools/playtest/sfxlevels.cjs`
    failed once in the runner: the bust peaked at 0.991 (the guard is 0.9), and the peak moved between runs (0.926 in another, with the random
    source seeded). It now peaks at 0.58 to 0.60 (three runs, all PASS). The seed is in the check (as tracks.cjs does), so the reading is steady.

## Changes to goal

- 2026-11-22: narrowed at the user's request. The listening review of the sound is out of scope for this lane and stays
  with the user (recorded in `REVIEW.md`). The goal now reads: each major game has a sound and an animation for its win,
  loss and spin events, with a mute toggle and reduced-motion support. Checked by code, headless runs and measurement,
  not by listening.
