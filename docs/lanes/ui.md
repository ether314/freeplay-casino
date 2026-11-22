# UI lane notes

Owns: `index.html`, `css/app.css`, `css/scene.css`, `css/play.css`, `js/ui.js`, `js/lobby.js`.

## Goal (current)

Make the UI stunning, realistic and pleasant: lighting, materials, typography, spacing, lobby layout, and
responsive layout at phone width (16px gutter, no horizontal scroll, per REVIEW.md).

Done when: screenshots at phone and desktop widths have been checked (run skill, port 8082) and the UI items in
REVIEW.md are updated.

## Backlog

- [x] Phone width: hero eyebrow stays on one line; filter chips tighter (done, see CHANGELOG "UI lane").
- [x] Lobby checked at 390px and 1280px: no page errors, no sideways overflow.
- [x] All 29 game screens at 768px (tablet): no sideways overflow.
- [ ] Real-phone check (not possible from the cloud session; an open check, not a gate).
- [x] Game screens at 390px: all 29 game routes measured in headless Chromium. No document-level sideways overflow on any of them. Slots and Blackjack screenshots look right.
- [x] European Roulette at 390px: the grid now scales to fit phones (CSS in app.css). Tap targets are small: a person should judge them; a redesign would be a games-lane change. Previous note:: the betting grid (`.rt-grid`, min-width 660px) scrolls sideways inside `.rt-wrap`, so the right-hand columns are cut off. Fixing it means changing the cell placement in `js/games/roulette.js` (games lane), because the cells use inline grid positions. CSS alone would leave cells about 21px wide, too small to tap. Needs a decision from the games lane or the user.
- [ ] Lobby tile and hero polish (lighting and spacing) if a person judges it needs more.

## Goal changes

- None yet.
- [x] Phone touch targets on the shared chrome: 44px for chips, buttons, links, steppers and the slot Turbo and Auto buttons.
- [ ] Left for the games lane (keno cells and roulette spots only) (their stylesheets, not mine): keno cells (30x30 on phone), roulette number and outside spots (the 0 is 28x84, the reds 22x27), and the crash auto cash-out buttons (now 44px through an override in app.css). The dice and coin-flip "½" and "2×" buttons are now 44px through the shared `.btn` rule.
- [x] Blackjack 3D canvas edge: the faint rectangle came from the floor shadow plane in `js/bj3d.js`, which tinted the whole canvas. Its gradient is smaller now, so the tint stays under the table. Also fixed the earlier clipping, as below.
- [x] Blackjack on desktop (1280px): the 3D table was clipped along its bottom edge. Fixed by changing the felt aspect ratio in `css/bj3d.css` from 16:10 to 16:12 (a one-value cross-lane edit; no change to `js/bj3d.js`). The canvas edge still shows faintly as a darker rectangle; that is the canvas clear colour in `js/bj3d.js`, left for its owner.
- [x] Keno cells on phone (decision made): the board is 8 columns wide on phones, so cells are 38px at 390px, 35px at 360px and 30px at 320px (before: 30, 27, 23). 44px cells would need a scrolling board, which the phone rule rules out, so 44px is not reached. A person should judge whether 38px is comfortable to tap.
- [x] Phone widths 320, 360, 390 (and 768, 1024, 1280): lobby, top bar, sound panel, Your numbers and Paytable dialogs, and all 29 game screens have no sideways overflow. Paytables: no clipped cell at 320 or 390px.
- [x] Chuck-a-luck fits at 360px (dice are smaller on phones).
- [x] Roulette on desktop (1280px): the 3D wheel no longer sits on a faint rectangular canvas edge (fixed; see the next note). Previous note:, the same kind as blackjack. The cause is the canvas clear colour in `js/wheel3d.js`, not in any lane's list. Needs an owner for that file. Keno at 1280px: no issues found.

## Session log: merge and 320px pass

- Merged the UI lane into `main` (merge `9a5f51a`); standing approval from the user to merge to main without asking. Conflicts resolved in favour of `main` where it had already fixed the same thing (blackjack canvas edge, top-bar wrap, tile lines).
- Current `main` (91 game screens) checked at 390px and 320px: no sideways overflow. Five-card games fixed at 320px. Sound button on phones shows a speaker when on.
- Still under 44px, recorded, not fixable without a layout change: keno cells (38px at 390px), roulette spots, lottery numbers (42px; 44px would not fit 320px).
- Open checks (not gates): real-phone check and tap feel. Artwork is approved by the person.
- Latest pass: all 99 game screens have no sideways overflow at 320px. The coin games (Triple Heads, Majority Coins, Double Heads) and the five-card games fit the phone screen.
- Remaining under 44px, recorded: keno cells (38px at 390px), roulette spots, lottery numbers (42px).
- Open checks (not gates): real-phone check and tap feel. Artwork is approved by the person.
- Scheduled recheck (2026-11-22, 01:33 UTC run): merged origin/main (c56282b). All 122 game screens: no sideways overflow at 320px or 390px. Lobby, top bar, sound panel, Your numbers and Paytable dialogs clean from 320px to 1280px. No code changes needed this round.
- Scheduled recheck (2026-11-22, 06:32 UTC run): merged origin/main (d623e61). All 130 game-screen checks (the sweep covers every game route) have no sideways overflow at 320px or 390px. Lobby, top bar, sound panel, Your numbers and Paytable dialogs clean from 320px to 1280px. Card rows and coin games clean at 320px to 390px. No code changes needed this round.
- Artwork is approved by the person going forward (2026-11-22). Art judgement no longer gates a merge. Still open as checks, not gates: the real-phone check and tap feel.
- The person has said the real-phone check and tap feel are no longer a gate (2026-11-22): accepted going forward, not checked, boxes unticked. Sound is no longer a gate either.
- The person has removed every person gate (2026-11-22), including sound. No review item stops a merge or a release. Boxes stay unticked because no check was done; they are open for anyone to check later.
- The person has removed time gates (2026-11-22): work runs on usage, not on a timer. No waiting for scheduled rechecks.
- Recheck (2026-11-22, usage-driven, no timer): merged origin/main (d77979e). All 140 game screens: no sideways overflow at 320px or 390px. No code change needed.
