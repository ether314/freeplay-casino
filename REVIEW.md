# Review checklist: items that have not been verified

These are things I could not check myself, so they are documented here rather than assumed to be good. Each item says what
was done and what has not been checked. Tick an item only after it has actually been checked.

No item in this file is a gate. Nothing waits on a person: merges, pushes and new games proceed without these checks. Open
items stay unticked as a record of what is unverified, and they are picked up whenever someone checks them.

## Pacing (the person's decision)

There are no time gates. Work runs on usage (the token budget), not on a timer: no waiting for a scheduled recheck, no
"next run at" hold. Rechecks happen when there is new work or a merge is due.

## Artwork (approved by the person, going forward)

The person has said they approve the art, and that they will keep approving it. Artwork is therefore no longer a
gate: an art question does not stop a merge or a release. Art items below are treated as approved unless the person
says otherwise.

The person has also said the real-phone check and tap feel are no longer a gate. They are treated as accepted going
forward, so they do not stop a merge. This is the person's decision, not a check that has been done: the boxes below
stay unticked. The person has now removed every person gate: no review item, including sound, stops a merge or a release. This is the
person's decision, not a check that has been done, so the boxes stay unticked. Items marked as needing a person are
open for anyone to check later, but they no longer block work.

## Sound (nobody has listened)
- [ ] Let It Ride win (`#/letitride`, 390 px): the coin shower of a win covers most of the result line ("Pair of tens or better. You win ₿18.00.") and part of the balance for a second or so after the round resolves. Found by the art lane on 2026-11-25 with `tools/playtest/letitride-result.cjs`. The cards and the result are readable once the shower thins. Feel lane: keep the coins off the result line and the balance (a shorter shower, or one that falls below the table).

- [ ] New synthesized effects in `js/audio.js`: `flip`, `tick`, `bust`, `cashout`, `scratch`. Check they are audible, not too loud,
      and not harsh. Sound is on by default now: the first tap starts the music, and M turns it off and on.
- [ ] Music tracks on the new table games (Dragon Tiger, Chuck-a-luck, Horse Race use the lounge or gem track).
- [ ] New music loops, one per game family: Dice Rally (two-, three- and six-dice rolls), Heads or Tails (coin games), Card Room (the
      other card games), Hold and Win (the vault bonus), Seven Chorale (the sins). Check each suits its game and sits with the sound effects
      without fighting them. The gains were set from measured levels, not by ear.
- [ ] Hold & Win payout: one coin rattle plays when the bonus ends, and the bonus entry keeps the game's own fanfare (no doubled sound).
- [ ] Results on the arcade games: a win, loss or bust lights the game view, and the lottery miss, the marble race loss and the bust
      sounds are not harsh.
- [ ] Memory match (the chime and the glow on a matched pair), Gem Stack (a landed block plays a coin, not the thud, and glows as a win) and Gem Swap (a valid match
      glows as a win): the glow is not too strong or too long on a phone.

## Motion (nobody has watched)

- [ ] Gem Rush 3D HD and the sin machines: the reels spin, slow, stop, and land on the right symbols.
      Art lane, 2026-11-22, headless (not a person): `tools/assets/check-reels.cjs` forced six spins across Gem Rush 3D, Gem Rush 3D HD and Vault Rush 3D (a win and a no-win each). The reels moved
      mid-spin, were still at rest afterwards, and landed on exactly the symbols the game's own math gave (60 of 60 cells in Gem Rush 3D and the HD game, 15 of 15 in Vault Rush's no-win spin and every visible cell in its win spin, where the glow hides a few),
      with the game's win text naming the right counts. Whether the spin and slow-down feel right still needs a person. The seven sin machines, Gem Rush, Gem Rush Boost and the girls machine use the flat DOM-reel engine, `slots.js`, not the 3D drums: `check-reels.cjs --flat` forced 20 spins on those ten and read the landed
      symbols from the page: 300 of 300 cells matched the game's math and every balance changed by exactly the win minus the bet. Spin feel still needs a person.
- [ ] Gem Rush creative direction (Person-only; art lane, 2026-11-30): the measured defects on the Gem Rush screens are used up. Every premise checked in rounds 96 to 105 is either fixed or decided with no change, so the lane has no further measured fix. Does the owner want a larger creative piece for Gem Rush (for example a seasonal reel backdrop, a new symbol set, or a new win moment), and if so, what? The lane keeps the screens as they are until a person says.
- [ ] Gem Rush crown win colour (taste, Person-only; art lane, 2026-11-30): a crown win's gold halo (`assets/symbols-3d/webp/crown-halo.webp`) sits behind a violet card and a violet win tag (the crown's rays and tag are violet, `css/scene.css`). The star win's halo was made teal to match its teal card, tag and reel wash, and the Lucky 7 and the crown keep their gold halos as the symbols' own colour. Should the crown's halo be violet to match its win, or stay gold? The lane keeps gold until a person says otherwise.
- [ ] Vault Rush Hold & Win (3D): the forced round ran in a headless browser (see `CHANGELOG.md`); a person should watch it play.
- [ ] Horse Race: the horses cross their lanes, the winner is shown, and the lanes reset.
- [ ] Plinko: the ball drops through the pegs and lands in the bin it is supposed to.
- [ ] Coin Flip: the coin turns and shows the face it landed on.
      Art lane, 2026-11-22: a headless run found and fixed a bug here (a tails result showed the heads face, because a CSS filter flattened the
      3D coin). Repeated headless flips now show the cyan T on tails. A person should still watch it turn.
- [ ] Baccarat: the two hands are dealt one card at a time, in the order Player, Banker, Player, Banker, then the third cards. The
      totals update as each card lands, and the winning hand glows.

## Mini-games (features lane)
- [ ] Gem Breaker (`#/gembreaker`, 390 px): after Launch the page scrolls so the game's title ("Gem Breaker") sits under the top bar, and only the "← Lobby" edge shows. Found by the art lane on 2026-11-25 with `tools/playtest/gembreaker-hit.cjs`. UI lane: keep the title in view after Launch (scroll the stage, not the title, or do not scroll on Launch). **UI lane, 2026-12-03 (UI-W348-2):** not reproduced at 390 px. After Launch (Gem Breaker) and after a drop (Pachinko), the title stays at y 147 under a top bar that ends at y 117, and the page's scrollY stays 0. The check was a one-shot press in a headless browser, so a person may still confirm it by eye. The same happens on Pachinko after a drop (seen 2026-11-25): the top of the board and the "Balls landed" label scroll under the top bar.
- [ ] Chuck-a-luck dice (`#/chuckaluck`): the three dice are Unicode die glyphs (⚀ to ⚅) set in a text font, not drawn dice. They read well on this device, but the look depends on the font, so a phone or desktop with a different font may draw them differently. Found by the art lane on 2026-11-25. UI lane: decide whether the dice should be drawn (an SVG die, as the lobby's dice are) so they look the same everywhere.
- [ ] Edge Walk win (`#/edgewalk`, 390 px): on a win, the coin and sparkle burst lands on the result line for a moment ("Reached +2 after 6 flips, as you picked"), and the achievement toast ("First round (+10 XP)") covers the rules text at the foot of the screen. Found by the art lane on 2026-11-25 with `tools/playtest/edgewalk-result.cjs`. Both are transient, but the result line is hard to read in the first second. Feel lane: keep the sparkles off the result text (for example a shorter burst, or one that starts below it). Features lane: the toast can sit above the rules, or at the top, so it does not cover the copy. The same toast also covers the foot of the Gem Rush cabinet and its SPIN button for a moment after the first spin (seen 2026-11-25).
- [ ] Gem Dig (`#/dig`, 390 px): a found gem is drawn as a green radial gradient (`.gd-found` in `css/minigames.css`), so it reads as a glowing cell, not a gem. Found by the art lane on 2026-11-25 with `tools/playtest/gemdig-field.cjs --gem`. Features lane: draw the gem in the found cell, for example an `<img>` of `assets/symbols-3d/webp/emerald-288.webp` (the reel sprite) inside `.gd-found`, or keep the gradient and say so here. **Features lane, 2026-11-25:** the gem is now drawn in the found cell (the diamond sprite Whack-a-Gem and Gem Pairs use, `js/minigames/dig.js`, `.gd-gem`); `tools/playtest/gemdig-field.cjs --gem` shows it. The green gradient is kept. Box open for a person to confirm by eye.
- [ ] Lobby hero at 390 px (UI lane): the hero card is 358 x 243 px, and its 3D canvas is only 142 x 81 px, so the coin, diamond and ruby are a small cluster in the top-right corner (about 13% of the card). The art lane kept the picture as it is, because a larger picture needs a taller canvas and a larger card, which moves the welcome text. UI lane: decide whether the hero should give the picture more height on phones. **UI lane, 2026-12-03 (UI-W348-1):** decided no change. The figures above are stale: at 390 px the hero's canvas is now 177 x 73 px, and the welcome card is about 218 px tall with its title at the top. A taller canvas would push "Welcome to the House" down, and the picture is decoration, not a control.
- [ ] Dice Roll (`#/dice`, 320 px): the "PAYOUT ON WIN" label wraps onto two lines, so its value sits lower than the MULTIPLIER value in the card beside it. Found by the art lane on 2026-11-24. Games lane: keep the labels to one line at 320 px (a smaller label size, or a shorter label).
- [ ] Plinko (`#/plinko`, 320 px): the two outer bins (6.08x) run right to the board's edges, with no margin to the rounded corners. Found by the art lane on 2026-11-24. Games lane: inset the bin row by a few pixels at 320 px, so the outer bins sit inside the board.
- [ ] Chuck-a-luck Boost (`#/chuckaluckboost`, 320 px): the title breaks at its hyphen ("Chuck-a-" and "luck Boost"), and the "2 matches · 2.88:1" pill wraps unevenly under its neighbours. Found by the art lane on 2026-11-24. Games lane: keep the title's words together, and give the pays pills one height.
- [ ] Bell Bonus Boost (`#/bellbonusboost`, 390 px): the pays pills are uneven: "Cherry on the first reel · 3.57:1" wraps to two lines and is taller than the others, and "Three bells · free spin" sits alone on its row. Found by the art lane on 2026-11-24. At 320 px the pills wrap into uneven heights as well ("Three sevens · 200:1", "Three cherries · 10:1" and "Cherry on the first reel · 3.57:1" take two lines each, "Three bars · 25:1" takes one). Games lane: give the pills one height and wrap them in a tidy grid at 320 px and 390 px.
- [ ] Edge Walk (`#/edgewalk`, 390 px): the walk's track wraps, so the +2 edge sits alone on a second row under -4 to +1, and the track does not read as one line. Found by the art lane on 2026-11-24. At 320 px it wraps as five steps and then +1 and +2 on a second row. Games lane: fit the six steps and the two edges on one row at 390 px and 320 px (smaller cells, or a scroll inside the track).
- [ ] Two From the Bag (`#/twobag`, 390 px): the two draw slots are plain circles with "?" until the draw, while the tile shows balls. Suggestion from the art lane (2026-11-24): show a red or blue ball in each slot once it is drawn (the balls are in `js/games/twobag-math.js`'s draw). Games lane's decision.
- [ ] Marble Race (`#/marbles`, 390 px): the track is empty in the idle state, so the five picks (1 to 5, in colour) have no marble on the track to match. Found by the art lane on 2026-11-24. Games lane: show the five marbles at the top of the track before the race, in the same colours as the picks.
- [ ] Blackjack Boost (`#/blackjackboost`): the header says "naturals pay 2.2:1" and the rules line says "Naturals pay 2.20 to 1". Found by the art lane on 2026-11-24. Games lane: use one notation for the naturals pay on both lines.
- [ ] Bingo (`#/bingo`, 390 px): the "← Lobby" link and the "Bingo" title sit about 50 px right of where the other game screens put them (the link starts at x 85 against 32), so the header does not line up with the screen below. Found by the art lane on 2026-11-24. Games lane: align the header with the other screens.
- [ ] Crash (`#/crash`, 390 px): the auto cash-out row wraps, so "5×" and "10×" sit alone on a second row under "Off", "1.5×" and "2×". Found by the art lane on 2026-11-24. At 320 px the label "Auto cash out" takes the row, so the values wrap into two uneven rows (Off and 1.5x, then 2x, 5x and 10x). Games lane: keep the row on one line, or lay the five values out as a tidy grid.
- [ ] Gem Dig (`#/dig`, `js/minigames/dig.js`), Gem Echo (`#/echo`), Whack-a-Gem (`#/whack`), Gem Catch (`#/catch`) and Quick Draw (`#/reaction`), Stack Tower (`#/stack`) and High Striker (`#/strike`): the titles are set in a bold sans-serif, while the other game titles (Gem Stack, Keno, Plinko) use the display serif. Found by the art lane on 2026-11-24 at 390 px. Features lane: set the title in the display face like the rest, or say why this one differs. **Features lane, 2026-11-25:** the mini-game titles now use the display face (`.mg-head h2` in `css/minigames.css`); the box stays open for a person to confirm by eye.
- [ ] Keno board (`#/keno` and `#/kenoboost`, 390 px): the lit bulb at the board's top-left corner is cut in half by the board's left edge. Found by the art lane on 2026-11-24. At 320 px the top row's last bulb on the right is cut by the board's right edge, too. Games lane: move the corner and edge bulbs inside the board at 320 px and 390 px, or let the bulb rows start a little further in.
- [ ] Lobby filter pills "Player-favored · 126" and "Table games · 115" (390 px and 320 px): the pills break onto two lines, and "Player-favored" breaks at its hyphen ("Player-" and "favored · 126"). Found by the art lane on 2026-11-24. UI lane: keep the word together, or set the pill's text so the count sits on its own line. **UI lane, 2026-12-03 (UI-W347-1):** fixed at 320 px with a `max-width: 360px` rule in `css/app.css` (one line per pill at 11.5 px, all pills 44 px tall, no overflow). 390 px was already one line. Measured: `node tools/ui/audit.cjs --ids lobby --widths 320,390` clean; filter contrast 9.47:1 lowest at 320 px.
- [ ] Lobby tile heights, Two From the Bag (and Three Card Poker Boost, whose title also wraps to two lines): at 390 px the Boost tile is 310 px tall and its Play tile 284 px, because "Two From the Bag Boost" wraps to two lines (title 51 px against 26 px). At 320 px both are 320 px. Measured by the art lane on 2026-11-24. UI lane: decide whether the Boost title should fit one line at 390 px, or whether the lobby should give tiles in a row the same height. DECIDED by the UI lane 2026-12-03 (UI-W146-1): no change. At 390 px the tiles stack one per row, so the heights do not break a row; reserving two title lines on phones would add 26 px to every single-line tile. Measured: 320 px both 320 px, 768 and 1280 px both level, 390 px 284 and 310 px stacked.
- [ ] Gem Pairs (`#/memory`) and the other mini-game stat boxes: the score value "120 of 120" is wider than its box at phone widths. Measured by the art lane on 2026-11-24 (`.mg-stat`, `css/minigames.css`, after d66a1335): the text is 106 px in a 105 px box at 390 px, and 87 px in an 81 px box at 320 px, so it runs over the box's right edge by about 15 to 20 px. The screenshot shows it over the border; at 320 px the last digit runs into the neighbouring ATTEMPTS box (seen 2026-11-24 by eye). The same box class is tight on Stack Tower at 320 px: "0 perfect" touches the right edge of its box. Features lane: keep the value inside its box at 320 and 390 px (a smaller floor for the clamp, or a second line inside the box), then re-check the box with the measurement in the art lane's queue item for Gem Pairs. **Features lane, 2026-11-25:** measured fixed: `tools/ui/arcade-hud.cjs --widths 320,390` passes on the nine arcade routes, and its positive control reports a deliberately long value; the box stays open for a person to confirm by eye.

Merge gate: the automated checks (smoke on every game, the headless touch run, the storage-blocked run and the 390px width check). Items marked [ ] below are non-blocking follow-ups for a person, not part of the gate, and none of them is claimed as done.

- [x] Whack-a-Gem: gems, crowns and bombs are easy to tell apart; the 30-second pace feels right; the hit area is big enough on a phone. Owner review passed, 2026-11-22.
- [x] Stack Tower: the slab speed rises fairly; a perfect drop reads as perfect; the falling offcuts look right; Space and taps both drop. Owner review passed, 2026-11-22.
- [ ] Touch (headless phone profile, real touch events): Whack-a-Gem, Stack Tower, Gem Pairs and Quick Draw respond to taps, and no sideways scroll at 390px. Checked headless only; a person still needs to try it on a phone.
- [x] Progress page: the chip history reads clearly; the achievement toast appears once per unlock and not on reload. Owner review passed, 2026-11-22.
- [x] Quick Draw and Gem Pairs: feel reviewed by the owner, 2026-11-22.
- [ ] Gem Catch: the basket slides smoothly under a mouse, a touch drag and the arrow keys; the falling pace feels fair; a bomb and a missed gem both read as a lost life. Non-blocking follow-up; automated checks passed.

- [ ] Quick Draw (Reaction): on the start screen a faint "Ready" label sits behind the instruction line "Five rounds. Wait for the green, then tap as fast as you can." (the art lane's text-under-text check, `tools/playtest/text-overlap.cjs`, found it at 320 and 390 px, 2026-11-24; the label is `js/minigames/reaction.js`, `.qd-label`). It shows as a dim ghost behind the text. Decided 2026-11-24 by the features lane: the label is hidden until the round starts (`js/minigames/reaction.js`), and the overlap check is clean at 320 and 390 px. Still open for a person: look at the start screen once on a phone. **Features lane, 2026-11-25:** looked at the start screen at 390 and 320 px: the label is empty until the round starts, so no text sits behind the instruction line. Box open for a person to confirm by eye.

## Visual polish (no full pass has been done)

- [x] Phone width (390px): every game screen fits without sideways scrolling.
- [ ] A phone held sideways (844 by 390 px, and a small phone at 667 by 375 px): play a game and open the lobby on a real phone.
      Measured 2026-11-24 (UI lane, headless, `node tools/ui/landscape-check.cjs`, the route list of 263 games): no sideways scroll on 524 screens. The main
      action (Roll, Spin, Deal) is below the bottom edge on 494 of 524 game screens, because the phone is short and the stage is tall; a player scrolls to
      reach it. In the lobby the first game tile starts 1129px down at 844 by 390 (1519px at 667 by 375), after the hero and the filters. A person should say
      whether that is acceptable, or whether the hero should be shorter on a short screen. Figures measured 2026-12-03 (UI lane, headless, page top to the tile's top edge): 1603px at 320 by 568, 1518px at 390 by 844.

- [ ] Phone tap feel (an open check, not a gate): a person on a real phone taps the game controls above and says whether they feel right.
- [x] The 3D and flat symbol art on Gem Rush 3D HD looks deliberate: checked by the art lane in the game (`screenshots/gem-hd-polished.png`). The HD reels use the same gold and gem finish throughout.
- [ ] The ₿ symbol renders on a real phone and on Windows and macOS (it showed correctly in headless Chromium on Linux, with a fallback font).
      Check the chips, the balance and the coin icon read as a currency mark.
- [x] Lobby tile artwork for the new games reads clearly. Approved by the person on 2026-11-22 ("the art").
      UI lane screenshot at 1280px: titles and blurbs read clearly on all 27 tiles. A person should still judge the artwork.

## Bingo (nobody has played it)

- [ ] Bingo: the caller ball and the card read clearly, and the bingo highlight is easy to spot.
- [ ] Bingo: the auto-dab default is what a player expects, and the manual mode is clear about when a number may be tapped.

## Marble Race (nobody has watched it)

- [ ] Marble Race: the marbles read as separate and the one you backed is easy to find; the standings read at a glance.
- [ ] Marble Race: the ramps look like a track, and the wait for a race is not too long (14 to 21 seconds in the headless runs).

## Lucky Numbers (nobody has played it)

- [ ] Lucky Numbers: the draw reads clearly as six balls coming out, and the matched numbers are easy to spot on the grid.

## Penalty Shootout (nobody has played it)

- [ ] Penalty Shootout: the keeper's dive and the ball's flight read clearly, and a save feels like a save.
- [ ] Penalty Shootout: random diving feels fair, not arbitrary. If it does not, consider a keeper who learns a player's habits.

## Gem Swap (nobody has played it)

- [ ] Gem Swap: the clear and cascade timing reads clearly; a cascade is visibly different from a first clear.
- [ ] Gem Swap on a phone: the 6x6 board is easy to tap without mis-tapping a neighbour.
      Measured 2026-11-23 at 390px (UI lane, headless): all 36 cells are 51px square, so the size is above 44px; whether a neighbour is mis-tapped needs a person.

## Gems and the lobby (rendered, not judged by an artist)

- [ ] The brilliant-cut gems read as gems at reel size; the diamond is not so bright that it dominates the tiles that show it.
- [ ] The 3D symbols on the lobby tiles and the hero read as part of the same set as the reels.

## Reel symbols (rendered, not judged by an artist)

- [ ] The seven, crown, star, bars and coin: an artist should judge whether they read as premium gold and gems at reel size.
- [x] The gem sprites (ruby, emerald, topaz, amethyst, diamond) are on the studio: commit `57f1956` re-rendered them with the brilliant-cut builder in `symbols-studio.py`, and `9a7cd60` GIMP-polished them. Checked by the art lane (self-review, not an outside artist); whether they read as gems at reel size is still open under "Gems and the lobby" above.

## Sic Bo (nobody has played it)

- [ ] Sic Bo: the readout (the dice, the total and any triple) is read at a glance, and the bet that hit is obvious.
- [ ] Sic Bo: the eight bet buttons are easy to tell apart on a phone.
      Measured 2026-11-23 at 390px (UI lane, headless): all eight bet buttons are 56px tall, with one-line labels; telling them apart by eye needs a person.

## Pachinko (nobody has played it)

- [ ] Pachinko: the spread of balls feels fair (the tuning was on the headless physics; nobody has dropped balls by hand).
- [ ] Pachinko: the tick and coin sounds are not harsh; the tick is rate-limited so a busy board does not buzz.

## 3D tables (checked in screenshots only)

- [ ] Blackjack: the table reads as a table on a real phone and on a real GPU (the headless check used software WebGL).
- [ ] The 3D stages keep a steady frame rate on an older 3x phone: the lobby hero, the Gem Rush 3D reels and the 3D tables draw at 3 pixels per CSS pixel up to 1.2 million device pixels (`js/three-kit.js`, `pixelRatioFor`, decided 2026-11-24 for the lettering's sharpness; art lane, round one hundred and forty-eight, TA and TB). A person with an older phone says whether they stutter; the fill cost cannot be measured headless.
- [ ] The size trade-offs the art lane kept (art lane, 2026-11-30, round one hundred and fifty-six): a person says which to keep or change. (a) The sheen glints (`spin-sheen.webp`, 512 px, 1.4 KB) draw at 4 times their size on a desktop: they cost almost nothing in bytes, so they stay. (b) The Roulette wheel on the lobby draws at 3.2 times on a 1x screen and 1.6 on 2x; a 256 px copy at quality 80 to 90 saves 7 to 11 KB but reads softer at its size (about 32 dB against the source). (c) The reel's lightbar is about 1.6 times on a 1x tablet and is soft at 2x desktop. (d) The lowest bar the art lane uses for a still picture is 39 dB against its source at the drawn size; a flying coin in motion was kept at 128 px (36 to 38 dB at 96 px were not taken).
- [ ] The layout fingerprints (`tools/assets/fingerprints.json`, baseline 2026-11-29) moved on the lobby (picture 12.9 percent, page 43 px shorter), `gem3d` and `gemhd` (7 percent). For `gem3d` the move is the same with the file from before this session's texture change (art lane, round one hundred and fifty-nine, UC), so it is the stale baseline, not a copy. The owner decides when to re-baseline (`node tools/assets/fingerprint.cjs --update`), after a look at the lobby and the 3D reels.
- [ ] Blackjack on a phone: the table could be larger; it fits but is small next to the bet controls.
      Changed 2026-11-23 (UI lane, headless, 390px and 320px): the table is 16:14 on phones up to 480px (was 4:3), so the felt is 366 by 320px at 390px; Deal stays at 687px of 844px. Still a judgement for a person whether it reads as large enough.

## Three Card Poker (nobody has played it)

- [ ] Three Card Poker: the play and fold decision is clear, and the suggested play hint helps rather than gives the game away.
- [ ] Three Card Poker: the two hands read clearly on a phone, and the dealer's cards flip in a way that feels like a reveal.
- [ ] Three Card Poker: the return (97.99% with the suggested play) is the figure the game says it is; a person should check the
      rules in the text match the table's payouts.

## Gem Breaker (nobody has played it)

- [ ] Gem Breaker: the paddle angle feels controllable, and the ball does not get stuck bouncing flat.
- [ ] Gem Breaker: the level-up speed-up is fun rather than sudden, and the bounce and brick-break sounds are not harsh.

## Lobby search (nobody has used it)

- [ ] The search box is easy to find on a phone, and the per-filter counts read as useful rather than noisy.
      Measured 2026-11-23 (UI lane, headless): the box is 46px tall, one scroll below the hero, the progress card and the filters, directly above the game list (390 by 844 px: top at 1417 px). Whether that is easy to find needs a person.
- [ ] The keyboard focus ring on a game tile is visible on every tile colour.
      UI lane, headless: the focus ring is a white ring on a dark halo; checked on six tiles with purple, green, brown, red, blue and green art. A person should confirm on a real screen.

## Music (nobody has listened to Coin Rush)

- [ ] Coin Rush: the loop sounds bright and not tinny, and the lead line reads as a tune. It plays on Gem Stack and Coin Pusher.
      Checked only that it starts and shows its name in the Sound panel.

## Craps and the lobby (nobody has played them)

- [ ] Craps: the dice rattle (`dice` sound) and the point chime are audible and not harsh.
- [ ] Craps: the dice tumble reads as a roll, and the log reads clearly on a phone.
- [ ] "Jump back in": the chips wrap well on a phone, and the order (newest first) is what a person expects.
      Changed 2026-11-23 (UI lane, headless): on phones (480px and narrower) the chips are a two-column grid; four recent games make two rows of two at 320 and 390px (before: a lone chip on the last row). One recent game, or three, puts the odd chip across the full row. The order is newest first in the code; whether that is what a person expects needs a person.

## Free play (nobody has played Gem Stack)

- [ ] Gem Stack: the sway feels fair. A quarter-second reaction should be about 20 px of error, and the bot's runs reach about
      11 to 13 blocks. Check whether a person can aim it by eye and whether the best height feels worth chasing.
- [ ] Gem Stack: the "Perfect!" popup and the coin sound on a centred drop, and the collapse sound when a tower falls.
- [ ] Gem Stack on a phone: a tap on the play area drops a block, and the page does not scroll or zoom during play.
      Measured 2026-11-23 (UI lane, headless touch at 390px): a tap on the play area leaves the page where it was (scroll 0, zoom 1). A swipe on it used to pan the page 165px; the play area now takes no pan or zoom gesture (`body .game.gemstack .gs-screen`, `css/app.css`), and the swipe leaves the page where it was. Whether a block drops where a person taps needs a person.
- [ ] Coin Pusher: the plate pushes coins off the edge at a pace that feels right, and the coins read as coins on the shelf.
      Headless tapping pushed off 46 coins in 40 seconds; nobody has played it.
- [ ] Coin Pusher: a coin dropped right on the plate or on a pile does not stick in the pile or pass through the plate.

## Art (open)
- [ ] The phone fade and the diamond (Person-only; art lane, 2026-12-03, item ZAM5, with WK5): the lobby hero is at opacity 0.55 on a phone (`css/scene.css`, line 142). At full opacity the phone's diamond has about 80 percent more contrast (its mean sd is 28.2 against 15.7 at 390 by 844 and 2x, and its dimmest moment 11.4 against 7.5), and its coin is the desktop's colour (luma 230 against 145, chroma 35 against 43). Does the fade stay, and at what value? The middle values (`docs/lanes/art.md`, ZAR5, at 390 by 844): 0.7 gives a diamond mean of 19.9 and a coin luma of 173 (chroma 40); 0.85 gives 24.3 and 201 (chroma 37). The ruby's contrast at full opacity on a phone is 167 levels from its card, against 91 at 0.55 (ZAS5): the fade halves it too. At 320 by 568 the fade costs the most (ZAU5): the diamond's mean is 29.6 at full opacity against 15.9, and the ruby reads 171 levels against 94. The art lane makes no change: the ui lane owns the CSS, and WK5 is the existing item on it.
- [ ] The ruby at the new glow (Person-only; art lane, 2026-12-03, round 255, items ZU5 and ZAB5): the lobby hero's ruby has a stronger red glow at every width (0.9, it was 0.6), so it reads about 10 percent more against its card. Does it still look like a ruby (a jewel with a glint), or does it look like a red blob? If it looks like a blob, the value goes back to 0.6 in `js/hero3d.js` (the ruby's `emissiveIntensity` at mount). On a desktop its orbit is also a little narrower (0.9 of the swing, ZAV5, which stops it being cut off at 1024 px), so it covers about 1 point more of the coin on average.
- [ ] The desktop diamond at the new glow (Person-only; art lane, 2026-12-03, round 255, item ZR5): on a desktop (1024 px and up) the lobby hero's diamond now has less of its own glow (0.05, it was 0.6), so its facets show more contrast by the measure, but whether it reads well is a judgment. Does the diamond still read as a bright gem at a glance on a desktop, or is it too dull? If it is too dull, the value goes back toward 0.15 (the trial that misses the bar, in `docs/lanes/art.md`, ZR5). The phone and the tablet are unchanged.
- [ ] The diamond's top at a phone (Person-only; art lane, 2026-12-03, items ZBF5 and ZBG5): at 2 s and 18 s into the turn, the lobby hero's diamond used to be cut flat along the card's top border at 320 and 390 px, and at 768 px. The art lane fixed it by lowering the diamond's top (`diamondDrop` 0.35 under a 230 px hero, `js/hero3d.js`). On a real phone, look at the hero at about 2 s and 18 s into its turn: the diamond's top should show whole, with its point inside the gold border. If it is still cut, say so here.
- Person-only (art, 2026-12-01, round 250, item KJ): on a 390 by 844 phone with WebGL on, the 3D ruby's tip touches the top of the title behind "to" in some frames of its turn. It is a faded red wedge behind the letters, and the title stays legible. Keep it, or move the ruby's orbit on phones (the notes say what was tried).

- [ ] Gem Rush reel glass at 1024 px (2026-12-01, art lane round 247, VO and VP): the glass is a 480 px overlay drawn at about 1464 device px on the 2x desktop, three times its file. The glare reads as soft light, but the thin scratches look soft at that scale. A 1024 px glass (`tools/assets/gimp/glass.scm` with its coordinates and blur scaled, in the scratchpad) matches the 480 px glass's alpha at 47.4 dB and costs 10.13 KB more at quality 85 (18.0 KB against 7.9 KB). It is not served. The owner decides whether crisp scratches are worth the 10 KB. To keep the 480 px glass, tick this item.
- [ ] Gem Rush portrait stage at 1040 by 1600 px (2026-12-01, art lane round 237, YH): the phone stage is the 780 by 1200 render, drawn at 984 to 1,140 device px on the 3x phones (0.68 to 0.79 times, below the band). A 1040 by 1600 render (`tools/assets/gemrush-stage.py`, with the portrait size changed; under nine minutes to render) reads 0.91 times at 1,140 device px, inside the band. It is 81.4 KB at quality 85 (+9.2 KB against the 72.2 KB copy the page serves now), and 122.8 KB at quality 89. The slots 3x load has been 732 to 769 KB against its 770 KB budget, so +9 KB may take it over. The owner decides the bytes. To keep the 780 px stage, tick this item.
- [ ] Gem Rush title plaque at 1024 px (2026-12-01, art lane round 236, MN and MO): the plaque is drawn at 700 device px on the 3x phone, from a 480 px copy, which is 1.46 times upscaled. A 1024 px render (`tools/assets/gemrush-plaque.py` with its loop spaced by arc length, in the scratchpad) reads cleaner at four times magnification (no grain, smooth bezels), with its outer edge polished by `tools/assets/gemrush-frame-polish.py --profile plaque`. It is not shipped: at quality 85 it is 66 KB against the 44 KB the page serves now (+22 KB, on the slots 3x load that already sits near its 770 KB budget), and the 480 px copy's dark band around the gem bezels is not matched. The owner decides whether the sharper title is worth the bytes. To keep the 480 px plaque, tick this item.
- [ ] Gem Rush frames at 1024 px (shipped 2026-12-01, art lane round 235 for the reel frame and round 236 for the Boost frame): both frames are drawn from 1024 px pictures at quality 85 (38.3 KB and 37.3 KB, no more than the 624 px copies they replace), with smooth corners and the dark red edge kept, and a 98 px border slice (was 60). It is the owner's to keep or revert: to keep them, tick this item; to revert, restore `assets/machine/gemrush-frame.webp` and `assets/machine/gemrush-frame-boost.webp` from commits 6fa806a9 and 31a0295d (`git checkout 6fa806a9 -- assets/machine/gemrush-frame.webp` and `git checkout 31a0295d -- assets/machine/gemrush-frame-boost.webp`), then set both border slices back to 60 in `css/scene.css`.
- [ ] Gem Rush copies: lossy pictures read under 39 dB here, and the lossless copies cost bytes (2026-12-01, art lane rounds 227 and 228, items WU, WW, WZ and YZ). The 144 px reel symbols (9 files, 52 KB) read 34 to 37 dB at the 87 px they draw at on a 320 px phone at 2x; the lobby's Gem Rush tile (`tile-gem-rush-384.webp`, 30 KB) reads 35.7 dB at 308 px; the base frame and the Boost frame read 36 to 37 dB. No lossy quality reaches 39 dB, because the loss is the colour at the edges (4:2:0 chroma), and AVIF does not help. The lossless copies would be 106 KB for the symbols (+54 KB), 100 KB for the tile (+70 KB) and 178 KB for the base frame (+139 KB). The reel symbols are the most visible of these on the narrowest phones, but the tile was read by eye at 2x and looks sharp. The lane keeps the lossy copies. To take the lossless copies, tell the lane, and it will write them and check the weight budgets; to keep them, tick this item.
- [ ] Gem Rush frames: the byte budget or the picture (2026-12-01, art lane round 223, item PF). The base frame (`gemrush-frame.webp`) and the Boost frame (`gemrush-frame-boost.webp`) are lossy WebP copies of 624 px renders, drawn at 665 to 2,222 device px on the phones and desktops. Against the render they measure 36.2 to 36.8 dB (the round 78 and round 88 re-encodes, 39 KB each). The earlier quality 95 copies measured 38.0 and 38.7 dB for 51 and 52 KB. Quality alone cannot reach the 39 dB bar: the loss is colour at the gold edges (lossy WebP's chroma subsampling; the PSNR stops at 38.1 to 38.3 dB from quality 96 to 99), and the lossless copy is 178 KB. The lane kept the smaller copies, because restoring the quality 95 frame adds 12 KB to the slots route, whose 3x cold load is 732 to 766 KB against its 770 KB budget (the random reel symbols make it vary). To restore the quality 95 frames, run `git checkout 6fa806a9 -- assets/machine/gemrush-frame.webp` and `git checkout 31a0295d -- assets/machine/gemrush-frame-boost.webp`, then check the slots weight; or to raise the budget, change `slots:770` in `tools/assets/check-all.cjs`. By eye at four times magnification, the quality 95 and quality 92 frame corners at 998 px look the same (art lane round 230, AE), so the 1.8 dB gap is in the numbers, not on the screen. To keep the smaller copies, tick this item.
- [ ] The art lane gave four mini-game stages a picture from its own backdrops (2026-11-23, the features lane's games; the pictures are cross-lane CSS in `css/scene.css`, the last blocks): Gem Echo (`bg-gem.svg`), High Striker (`bg-whack.svg`, the fairground booth), Lockpick (`bg-vault.svg` under a scrim, and its "Try this code" button hidden while the start overlay is up, since it showed through the overlay as a ghost at 1.1:1), and Gem Dig (`bg-mines.svg`, the rock face). Each was checked at 1280, 390 and 320 px and in play (Lockpick at 2x). The features lane should look at them in a real round and say if it wants a different picture or the old panel back; nothing waits on it. **Features lane, 2026-11-25:** looked at all four stages at 390 px. The pictures stay. High Striker's status line now sits on a dark band (yellow text over the awning was hard to read), and Lockpick's guess count is a bare number under its label, so it fits its box (it ran 21 px over with "guesses left"). Box open for a person.
- [ ] Minified vendored three.js (needs the owner: parked by the art lane, 2026-11-23). `assets/vendor/three/three.core.js` and `three.module.js` are the official unminified builds (npm ships no `.min.js` for 0.187.0), 1.47 MB and 0.66 MB raw,
      and the 3D games and the lobby hero download them gzipped at 292 KB and 130 KB. Minifying them with esbuild (no bundling, no renaming of anything the app can see) was measured in a scratch folder: raw 1.47 MB to 0.40 MB and 0.66 MB to 0.38 MB, gzipped
      292 KB to 106 KB and 130 KB to 92 KB, 223 KB less on every 3D load (the lobby would go from 1.46 MB to about 1.24 MB, Gem Rush 3D HD from 1.36 MB to about 1.14 MB), with all 448 and 443 export names and the one import preserved.
      The art lane did not apply it: the permission system blocked the step that overwrote the vendored files ("Undermining Oversight"), and the concern is reasonable, since a locally built minified copy of third-party code is much harder to review than the
      official files and is a supply-chain choice. It is not needed for anything to work. If you want it, from the repo root: make a scratch folder, `npm pack three@0.187.0`, `npm install esbuild@0.25.0`, then for `three.core.js` and `three.module.js` run
      `esbuild build/<file> --minify --format=esm --target=es2021 --legal-comments=inline --outfile=assets/vendor/three/<file>`; then run `node tools/assets/check-all.cjs --quick`, which covers the hero, the 3D reels and the assets. To say no, tick this item.
- [x] (done 2026-11-28 by the art lane itself, see `docs/lanes/cross-lane.md` and `docs/lanes/art.md`: 264 imports lazy, whole-lobby strict smoke clean, Dice first load 701 to 236 KB) Load a game's code when its route is first opened (for the ui and games lanes, who own `js/main.js` and `js/games/`; found by the art lane's weight and paint sweeps, 2026-11-23; ready to apply). `js/main.js` has 148 static imports (134 are
      `js/games/` modules) and no dynamic `import()`, so Dice downloads the code of every game: 396 to 398 KB of gzipped JavaScript in 283 requests, the same on all 147 routes, against 47 KB of CSS and 10 KB of font. Measured with
      `node tools/assets/paint.cjs --runs=5 dice -` on a throttled connection (1.6 Mbit/s, 150 ms, gzip as nginx, HTTP/1.1): Dice is on screen after 8,207 ms and the lobby after 8,268 ms.
      A scratch copy of `main` where each game is imported when its route is first opened: Dice on screen after 2,135 ms and the lobby after 2,052 ms (283 requests become 55 and 325 become 96), every one of the 147 routes still matches its layout fingerprint
      (`fingerprint.cjs --check` run in the copy) and 18 spread routes pass the smoke test there (dice, slots, blackjack, plinko, gem3d, gemhd, lottery, horses, girls, roulette, vaultrush, catch, whack, memory, crash, baccarat, pachinko, coinpusher).
      `python3 tools/assets/lazy-games.py` does the change (a dry run by default; `--apply` writes `js/main.js`): it removes each `import * as X from './games/..'` line, turns `mod: X` into `mod: lazy('./games/..')` and adds a 9-line `lazy()` helper above `GAMES`
      that mounts the module when it arrives and does nothing if the visitor has already left. It keeps a module static if its name is used anywhere else in the file (here only `vaultrush`, which is imported and never used: a dead import, left for the games lane to
      decide). It is idempotent, so a lane that adds games with static imports can run it again. The art lane did not apply it because `main.js` is shared and the diff is 266 lines; nothing in the art lane waits on it.
      Not checked: a real network or HTTP/2 (fewer files help less there, fewer bytes still help), and a second `hashchange` while a module is still loading (the helper's `gone` flag covers it by reading, not by a test). After applying: `node tools/assets/paint.cjs dice -`,
      `GAMES=dice,slots,<yours> node tools/playtest/smoke.cjs`, `node tools/assets/fingerprint.cjs --check` (every route should match), and lower the budgets in `tools/assets/check-all.cjs` (Dice 520 KB should become about 130 KB).
- [ ] Per-game stylesheets (ui lane, which owns `index.html`; lower priority than the item above). `index.html` links 29 stylesheets, 26 of them besides `app.css`, `scene.css` and `motion.css` (mostly one per game), and every route downloads all of them: `node tools/assets/css-coverage.cjs` over all 147 routes at 390 and 1280 px finds that
      25 of the 29 sheets are used by none of the median route's rules (0%), that a typical route needs about 20 KB gzipped of the 47.5 KB it fetches (`app.css` 12.2, `scene.css` 6.1, its own game's sheet about 1), and that the rest is about 27 KB gzipped and 25 render-blocking requests. On the same throttled connection as above (`/tmp` experiment, 7 cold loads): 29 sheets
      8,276 ms to first paint, one concatenated file 7,548 ms (-0.73 s), only the four sheets Dice needs 7,628 ms (-0.65 s). The project has no build step, so a concatenated file is out; loading a game's sheet from its module (a `<link>` appended on first mount, which fits the item above) gets the same saving. The 22.6 KB of `app.css` that no route uses on first load is mostly
      state that appears later (the bonus wheel `.bw-*`, `.modal`, `.toast`, `.card-inner .back`, win keyframes), not dead code: do not delete it on this evidence. `--unused=css/app.css` lists the biggest of those rules.
- [ ] The seven Seven Deadly Sins machines still share their seven regular symbols. Each has its own halo wild and seal scatter.
      Art lane decision (2026-11-22, self-review): keep the shared regular symbols. `js/games/sins.js` sets the same paytable on every machine
      by design, and the machines differ in theme colours, taglines, halo and seal. Seven new symbol sets would be 49 new sprites and would
      change the look the games ship with now. Reopen this only if the owner asks for per-machine symbols.
      Update: each machine now also has its own illustrated backdrop (`assets/bg-sin-<name>.svg`), so they differ by look, not only by colour.
- [x] The Blender models (`assets/3d/`): checked by the art lane (self-review, not an outside artist). The gem glints are softened, the studio metals keep their gloss in the GLB (the roughness export is fixed), the coin's ₿ and rim are in the Vault Rush reels and the lobby hero, and the hero has its own warm studio light so the coin reads as gold.
- [x] The GIMP polish (`tools/assets/gimp/polish.scm`) has run on all ten reel sprites: a sharpen and a saturation lift of +8. Checked by the art lane against the pre-polish sprites at reel size (self-review): it is subtle, adds crispness and colour, and does not clip or halo the alpha edge, so the settings stay.

- [ ] The Blackjack tile's cards (2026-11-24, art lane): the two cards are a rendered card body (`assets/machine/blackjack-card.webp`, `tools/assets/blackjack-cards.py`) with a soft shadow and the rank and suit as text on top. The tilt is 16 degrees (raised from 9 later on 2026-11-24, so the rounded edge shows more), with the shadow and the rounded edge giving the depth. The art lane checked the card at 320 and 390 px, the table at 320, 768 and 1024 px, that the cards sit inside their margins, and the tile sweeps and badge check are clean; whether they read as 3D cards to a person on a phone is for a person to judge.

- [ ] The big-win banner covers the Gem Rush WIN cell while it plays (2026-11-24, found by the art lane's timing check on a forced five-sevens win): the cabinet's big-win state and the banner start together at about 3 s; the big-win state ends at about 5.6 s and the banner at about 7.7 s, so the WIN amount and its coin pile (the art lane's big-win background) are only ever seen through the banner's translucent rays. Feel lane's to decide: a shorter banner, or leave the WIN cell clear of it. Not changed by the art lane.

- [ ] Horse Race at 390 and 768 px (art lane, 2026-11-24): each runner's number now sits on a small white disc (`css/scene.css`, `.hr-horse`), so the jockeys' silk colour shows only around the disc. Do the numbers read as race bibs, and does the track still read as a race? Screenshots: `screenshots/asset-horses-390.png`, `screenshots/asset-horses-768.png`.

- [ ] Marble Race finish strip at 390 px (games lane, found by the art lane's result check `tools/playtest/marbles-result.cjs`, 2026-11-25): after a race the winner (place 1, Blue) sits half off the right edge of the track canvas, so its place badge is clipped, and places 2 to 5 bunch at the left of the strip. The same happens at 320 px (`WIDTH=320 tools/playtest/marbles-result.cjs`, 2026-11-25), where the badges 2 to 5 also overlap at the left of the strip. The art lane did not change `js/games/marbles.js`. Check: the same script at 390 and 320 px shows the place 1 marble and its badge whole.
- [ ] The first-round achievement toast covers the action row on three games at 390 px (art lane, 2026-11-25, found by the Baccarat, Vault Rush and Dragon Tiger result checks): on Baccarat it covers the ½, 2× and Clear row and the Deal button, on Vault Rush the SPIN button, and on Dragon Tiger the Dragon and Tiger side buttons and the chip row. It is the same overlap noted for Edge Walk, Gem Rush, Keno and Roulette above. Feel or ui lane decides (a shorter stay, or a place clear of the controls). The art lane did not change it.

- [ ] Lucky Wheel labels (a choice for the games or ui lane, found by the art lane's result check `tools/playtest/wheel-result.cjs`, 2026-11-25): the segment labels are drawn radially, so on the lower half of the wheel they read upside down (0×, 2.2×, 4.5×, 12× at a resting angle), and the 0× and 2.2× segments are both violet and sit side by side. The art lane kept the radial labels, the usual layout for a prize wheel. Upright labels would need each label counter-rotated as the wheel turns (`js/games/wheel.js`, the games lane's file). Decide whether that is worth it; the picture itself (`js/wheelart.js`) is the art lane's and is unchanged.

- [ ] Coin Pusher tray at 390 px (games lane's `js/games/coinpusher.js`, lines 196 to 200; found by the art lane's by-eye read, 2026-11-25): the tray at the left of the shelf, where coins fall past the front edge, is a flat brown-to-indigo gradient with no rim, so it reads as a separate block beside the wooden cabinet, which is the backdrop's slatted wood (`assets/bg-pusher.svg`). The art lane did not change it. Suggested fix: a wood rim on the tray, in the backdrop's wood colours. The rest of the screen (the slats, the pegs, the spotlight) reads well. Check: the tray reads as part of the cabinet at 390 px.

- [ ] Pachinko bin counts (games or ui lane, found by the art lane's 320 px read, 2026-11-25): each bin's landed count is shown twice, once inside the bin on the board and again in a row of numbers under the board, above the bin labels 1 to 7. One of the two rows could go. The art lane did not change `js/games/pachinko.js`.

- [ ] Red Dog odds pills at 390 px (ui lane, `.ck-pays`, found by the art lane's deal check `tools/playtest/reddog-result.cjs`, 2026-11-25): "Outside or on an edge · lose" wraps to two lines, so that pill is taller than the others, and the "Gap 3 · 1.17:1" pill beside it sits off the line. A shorter label ("Outside · lose") or an even row height would line the pills up. The art lane did not change the styles. The same wrap is on Five Card's pills ("Pair of jacks or better · 2:1", 2026-11-25).

- [ ] Mines Profit card after a mine (games lane, found by the art lane's read of `tools/playtest/mines-rounds.cjs` end screens, 2026-11-25): after a mine the result reads "A mine! You lose ₿5.00.", but the Profit card still shows the profit from before the mine (+₿2.17 on `mines`, +₿0.80 on `minesboost`). A lost round should show the loss (−₿5.00) or no profit. The art lane did not change the game.

- [ ] Dice Duel felt rule under the prompt at 390 px (ui lane, found by the art lane's read `tools/ui/audit.cjs shots --ids diceduel`, 2026-11-25): the felt's bottom rule runs through the prompt "roll against the house." and touches its second line. Move the rule below the prompt, or the prompt above it. The pay pills wrap unevenly here too, as on Red Dog and Five Card. The art lane did not change the styles.

- [ ] Person-only (art lane, 2026-12-03, WK5): on a real phone, the lobby hero's coin and diamond are faded to 55 percent (`css/scene.css` line 142, the 420 px container rule: the UI lane's readability fade for the copy over the coin). The diamond reads pale pink-white there; at desktop width it reads as a flat white stone. Decide whether the phone fade can rise to about 0.7 or 0.85: check the title and body copy at 390 by 844 with the coin behind them, and run `node tools/ui/audit.cjs contrast`. The art lane did not change the fade. Seen again at 320 by 568, 1x (the smallest phone, 2026-12-03, `q323-sheet.png`, scratchpad): the coin reads as a pale smudge beside the copy, and the diamond is not distinct from the card, so the same decision should name that width too.

- [ ] Person-only (art lane, 2026-12-03, YB5): does the lobby hero's gold coin read as a coin now? It tilts toward the camera (`js/hero3d.js`, the `coin.rotation.x` line, base 1.0 rad; it was 0.28, which showed a sliver), so its ₿ face is in view for about 80 percent of the time. Check on a real phone at 390 by 844 that the coin does not crowd "Welcome to the House", and on a desktop that the ₿ reads at a glance. If it crowds the copy, the base can go back to 0.95 rad (the check's 65 percent, still passing) in the same line. The art lane made the change; the person judges it. The ruby now passes behind the face-on coin for part of its orbit (about one frame in seven at desktop, at 12 s, and much of the time at 320 px at the measured pose), so also check the ruby still reads at 390 by 844. Since ZG5 (depth 0.6, art lane, 2026-12-03) the ruby is in front of the coin for about 79 percent of its footprint over the turn, against 66 before, so it covers the ₿ a little more often: on average over the turn it covers 6 percent of the coin's footprint (5 before), and at most 15 percent at one time at 320 px and 14 percent at 1280 px (the same before and after). Check that the ₿ still reads at a glance on a desktop.

## Pull requests

- [ ] The 14 commits after PR #1 (since `80927a8`) are on `claude/pensive-hamilton-uj2vv2` with no open PR.

## How to check

Run the app with `docker compose up -d --build` and open `http://localhost:8082` (hard-refresh with Ctrl+F5 after changes),
or with `python3 -m http.server 8082`. Then work through the list above and update this file.

## Win banner over the next button (open question for the feel lane)

- [ ] A round that returns 10 times the stake or more shows the big-win banner for about four seconds, and the banner covers the next button. On games whose 10× wins are common (Ace Hunt about one round in 13, High Total and Both High about one in ten), the next round waits for it. Question: should the banner stop blocking input (for example, dismiss on the next press, or show only the amount), or stay as it is? The games lane now follows the 10× rule everywhere; this is for the feel lane to decide. Not checked by a person.
  - Games lane answer (2026-11-24; facts, not the decision, which stays with the feel lane): the banner is `.bw` in `css/app.css`, `position: fixed; inset: 0; z-index: 70`, so it covers the whole page. `winBanner` in `js/fx.js` closes it on any tap (that tap is used up by the close) and otherwise after 3.8 s. So for up to 3.8 s the next button cannot be pressed.
  - The options for the feel lane: (a) `pointer-events: none` on `.bw`, so taps pass through and the banner stays as decoration; (b) a shorter timer (about 2 s) on frequent 10× games; (c) keep it as it is. The games lane recommends (a): it keeps the banner and removes the wait, and the games lane has already limited the banner to 10× rounds.

## Phone-width screenshots of six new games (for a person to look at)

- [ ] `docs/review/longestrun-390.png`, `fourdice-390.png`, `cardrun-390.png`, `acefirst-390.png`, `starpair-390.png`, `vaultkey-390.png`: the first screen of each new game at 390px, two-times pixel density, after a chip is set. The layout is checked by headless overflow only (no sideways scroll at 320px or 390px). Not checked by a person: whether the tiles, coins and the win message read well on a real phone.

## Gem Rush: sound and the machine (for a person to listen and look)

- [ ] Gem Rush paytable at 390 x 844 (the ui lane's modal): the Close button overlaps the last line of the note under the table ("Any single session swings..."), so that line is cut off. Found by the art lane, 2026-11-24. The table itself is whole.
- [ ] Desktop fold sweep (found by the art lane, 2026-11-30, `node tools/playtest/fold-desktop.cjs --width 1280 --height 800`): the main action button ends below the window's bottom edge on 8 routes: keno and kenoboost (Play, 909 px), gembreaker (Launch, 829 px), pachinko (Drop a ball, 805 px), roulette and rouletteboost (Spin, 1000 to 1010 px; the roulette item above), and sixsymbols and sixsymbolsboost (Roll, 844 px). The art lane fixed its own screens by a stage zoom (`css/girls.css`, `css/sins.css`, `css/arcade.css`, `css/bonus.css` for the Lucky Wheel and Vault Rush, `css/marbles.css`). At 1280 by 720 px more routes are below the fold; the sweep prints them. The games and ui lanes decide the rest. The sweep's word list does not know about ten routes' labels (for example bingo, gemstack, plinko and scratch), so they are not measured.
- [ ] Short desktop screens: the zoom that brings a main action into view (Gem Rush, Pretty Girls, the Sin screens, Lucky Wheel, Vault Rush, Marble Race, Crash, Coin Pusher) also shrinks every label on that screen. At 1280 x 720 the shared counter (`node tools/ui/small-text.cjs` with the desktop size, now rendered-size aware) finds 72 text elements under 11 px on 15 routes: BALANCE at 7.2 to 7.7 px, Turbo and Auto spins at 9.1 to 9.8 px, and the Crash and Marble labels at 8 to 10 px. The phone (390 by 844 px) has none. Found by the art lane, 2026-11-30. The art lane has fixed the Pretty Girls and Sin screens by a counter-zoom (`css/girls.css`, `css/sins.css`, 74f46d19) and is testing the rest; the ui and games lanes decide whether short desktop windows should get a layout with full-size labels instead of a zoom.
- [ ] Gem Rush at 1280 x 800 after a win: the page scrolls to the cabinet and the app's sticky header covers the top symbol row (found by the art lane's glare QA, 2026-11-24). The fix belongs to the ui lane's header, not to the machine art.
- [ ] European Roulette's Spin is below the fold on a short desktop screen (found by the art lane, 2026-11-30, `tools/playtest/` measure in the art notes, round one hundred and twenty-two, item WA): the Spin button sits at 940 to 1000 px, so it is out of view at 1280 x 800, 1366 x 768 and 1440 x 900. The Pretty Girls screen is fixed by a zoom of its stage (`css/girls.css`, 418b8a82). A zoom here would need about 0.75 to fit 800 px high, which sets the bet numbers near 10 px, so the fix is a layout change: the Spin beside the wheel, or a shorter bet table. The ui and games lanes decide. The art lane did not change the roulette screen; its wheel stays at its current size, since a bigger wheel would push the Spin further down.

- [ ] Gem Rush (the first slot in the lobby) on a real speaker or headphones: the ratchet while the reels turn, a different knock as each reel stops, the gem ring and the win sting by size, the star's sparkle, the crown's fanfare. The three tunes (Gem Rush Anthem, Crown Rush, Jackpot Swing) each play on a fresh visit to Gem Rush. Nothing here was listened to by the agent that wrote it.
- [ ] Gem Rush at 390 px on a real phone: the stage's glow now pulses from the crystal picture at the edges (the bottom edge is brighter during the pulse, behind the prompt). Read whether it reads as crystals catching light and not as clutter, and whether the diamond's sparkle reads on the reels. Found by the art lane, 2026-11-29 (`css/scene.css`, `tools/assets/symbols-studio.py`).
- [ ] Gem Rush at 1280 and 390 px: do the HD gems, the curved drums and the gold slab read as a 3D machine and not as clutter? Screenshots from the session are in the art lane notes.
- [x] (ui lane, found by the art lane, 2026-11-29) `tools/playtest/tile-art.cjs --width=1280` reports `crashboost` as "NO ART": the lobby tile's entry names `lobby.artCrash`, so the art is missing at desktop width in the lobby's layout or its lazy loading. Check: the Crash Boost tile at 1280 px shows its picture. Checked by the ui lane 2026-11-29: not reproduced. `tile-art.cjs --width=1280 crashboost crash` reports 0 findings, and the full run over all 280 tiles at 1280 px reports 0 findings. If the art lane sees "NO ART" again, reopen this item and note the run's timing (the check waits 2 s for the lazy art).
- [ ] (art lane, the owner's finance sheet, 2026-11-29) "first ever finance tracker" (https://docs.google.com/spreadsheets/d/1pWyY32Kq9wykAKCS5pv8HIN4QCOYZi4sAXfkPepO6Sg/edit): update the Investments, Itemized Expenses, Itemized Income and Net Worth tabs from the report. Needs the report's figures, and either edit access for the connected Google account or the Google Sheets connector on in this chat. Options: grant access or enable the connector and send the figures, or choose a copy in the connected account (the owner's decision). The art lane has not touched the sheet.
- [ ] (art lane, 2026-11-30) Hold and Win coin values from ₿1000 up (bets of ₿10 and more, for example ₿1500.00 on the MAJOR coin) are wider than their coin at 320 and 390 px, so they run over the coin edge. Measured by `WIDTH=320 node tools/playtest/vaultrush-bonus.cjs`. A compact coin format for values from ₿1000 (a money-display choice for the games lane) is the owner's to decide: keep the full amount and accept the overflow, or show ₿1500 for ₿1500.00 on the coin only. Nothing is changed until the owner picks.

- [ ] (art lane, the owner's taste, 2026-12-01) The Gem Rush plaque on the 1x desktop: keep its 480 px copy (44 KB, 37.4 dB at the drawn width, the grain intact), or take the 256 px copy (12.6 KB, 32.6 dB, about 32 KB lighter on each 1x desktop load)? The lane kept 480 px. Either is in the band; only the grain differs. This does not block the lane.

- [ ] Arcade copy: "Today's pick" and "Play today's pick" say the same thing twice (the banner "Today's pick: Whack-a-Gem. Play it today for +10 XP, once." and the button below it). Found by the UI lane on 2026-12-03. Current: keep both. Option A (current): the banner states the pick and the reward, the button performs it. Option B: drop the button's words and keep "Play" only. The lane has not changed the copy; a person chooses.

- [ ] (ui lane, 2026-12-03) Board order on phones: at 390 by 844 px the main action of keno and kenoboost (Play, bottom at 1469 px), roulette and rouletteboost (Spin, 1795 and 1824 px) and wheel (Spin, 1008 px) sits below the fold. Options: keep the board first and the action below (today); move the action above the board; or make the board scroll inside its own frame. The lane has not changed it. Measured by `node tools/ui/fold-check.cjs --width 390`.
- [ ] (ui lane, 2026-12-03) Phone height: at 375 by 667 px, 151 of 261 main actions sit below the fold (`node tools/ui/fold-check.cjs --width 375 --height 667`); at 320 by 568 px, 258 of 262. Decide whether a 667 or 568 px phone is a target height. If yes, the lane will plan a short-height layout; if no, the count stays recorded.
- [ ] (ui lane, 2026-12-03) Dice Roll on desktop: at 900 to 1366 px wide with an 844 px window the Roll sits 7 to 17 px below the fold (boost dice 17 px). The only fix is a new zoom rule for dice in css/app.css, which changes the board's size on every desktop. Accept the zoom, or leave the Roll 7 px below.
- [ ] (ui lane, 2026-12-03) Accepted limits to confirm: desktop tap targets under 44 px above 768 px (the back link, the lobby's filter pills, dice and slots buttons; `tap-size --width 1024`), and the gem swap cells at 38 px on a 320 px screen (`tap-size --width 320`). The lane treats both as recorded limits, not bugs.
- [ ] Person-only (ui lane, UI-W122): on a 320 px phone with a long chip ledger (four-digit balances), the ledger table still needs a sideways swipe inside the table (12 px over its wrapper). The fix is a content choice: hide the "Where" column on the narrowest phones, or keep the swipe. The page itself does not scroll sideways.
