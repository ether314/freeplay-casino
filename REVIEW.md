# Review checklist: items that have not been verified

These are things I could not check myself, so they are documented here rather than assumed to be good. Each item says what
was done, what has not been checked, and who should check it. Tick an item only after someone has actually checked it.

## Sound (nobody has listened)

- [ ] New synthesized effects in `js/audio.js`: `flip`, `tick`, `bust`, `cashout`, `scratch`. Check they are audible, not too loud,
      and not harsh. Turn Sound on in the top bar first.
- [ ] Music tracks on the new table games (Dragon Tiger, Chuck-a-luck, Horse Race use the lounge or gem track).

## Motion (nobody has watched)

- [ ] Gem Rush 3D HD and the sin machines: the reels spin, slow, stop, and land on the right symbols.
- [ ] Vault Rush Hold & Win (3D): the forced round ran in a headless browser (see `CHANGELOG.md`); a person should watch it play.
- [ ] Horse Race: the horses cross their lanes, the winner is shown, and the lanes reset.
- [ ] Plinko: the ball drops through the pegs and lands in the bin it is supposed to.
- [ ] Coin Flip: the coin turns and shows the face it landed on.

## Visual polish (no full pass has been done)

- [ ] Phone width (390px): every new game screen fits without sideways scrolling.
      Measured in a headless browser: 18 game screens have no sideways overflow at 390px. Keno was screenshot and looks fine.
      Not yet checked on a real phone or by a person.
      UI lane, headless Chromium at 390px: the lobby has no sideways overflow, and the hero eyebrow stays on one line. The
      The 29 game screens were measured at 390px with no page-level sideways overflow. European Roulette was the exception; the UI lane now scales its grid to fit phones (no games-lane change). Its cells are small, so a person should judge the tap targets. Earlier:
      its betting grid scrolls sideways inside its own box, so the right-hand columns are cut off. The fix is in the games
      lane's `js/games/roulette.js` (cell placement), not in CSS.
      UI lane, widths 320 to 1280px (headless Chromium): no sideways overflow on the lobby, the top bar, the sound panel,
      the Your numbers and Paytable dialogs, or any of the 29 game screens. Still unchecked by a person on a device.
      UI lane, touch targets at 390px: the shared controls (filter chips, sound button, brand, back and Paytable links,
      buttons, bet steppers, slot Turbo and Auto) are now at least 44px. Still under 44px in the games lane's own
      stylesheets: keno cells, roulette spots, crash auto cash-out buttons. A person should judge these by touch.
- [ ] The 3D and flat symbol art on Gem Rush 3D HD looks deliberate, not mixed by accident.
- [ ] Lobby tile artwork for the new games reads clearly.
      UI lane screenshot at 1280px: titles and blurbs read clearly on all 27 tiles. A person should still judge the artwork.

## Art (open)

- [ ] The seven Seven Deadly Sins machines still share their seven regular symbols. Each has its own halo wild and seal scatter.
- [ ] The Blender models (`assets/3d/`) are first passes: the gem glass and the coin (which has no design yet) need artist review.
- [ ] The GIMP polish (`tools/assets/gimp/polish.sh`) is a light sharpen; it has not been judged against a stronger brief.

## Pull requests

- [ ] The 14 commits after PR #1 (since `80927a8`) are on `claude/pensive-hamilton-uj2vv2` with no open PR.

## How to check

Run the app with `docker compose up -d --build` and open `http://localhost:8082` (hard-refresh with Ctrl+F5 after changes),
or with `python3 -m http.server 8082`. Then work through the list above and update this file.
