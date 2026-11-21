# Feel lane: notes and backlog

## Goal (set 2026-11-21)

Make the casino feel alive: sound effects, music loops, animations, particles, win celebrations and transitions.
Prefer procedural Web Audio over sound files, since there's no build step. Any audio or media file goes in
`assets/audio/` with its licence in a credits note. Games get one-line fx hooks in `js/games/`.

Done when each major game has a sound and an animation for its win, loss and spin events, with a mute toggle
and reduced-motion support.

## Owned files

`js/audio.js`, `js/fx.js`, `css/motion.css`, `assets/audio/`. Shared-file edits (`index.html`) are kept to one line.

## State

Already in place before this lane started: procedural audio engine and four music tracks, a Sound panel with
music, effects and volume (muted by default), sfx for reel spin and stop, win and loss, coin showers and a big-win
banner, and reduced-motion checks in `fx.js`.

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

## Changes to goal

None yet.
