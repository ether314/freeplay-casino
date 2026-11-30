# Cross-lane changes

One line for each change a lane made in a file another lane owns, to unblock one of its own items (see "Blocked items: resolve them yourself"
in `docs/lanes/README.md`). Add yours at the top, with the date, the lane that made it, the file or files, the item it unblocked, and the commit.
The owning lane reads this file when it merges `main`. A lane that disagrees with a change here reverts or reworks it in its own files and says
why in its own notes; it does not ask a person.

Format: `date | lane | files | item unblocked | commit`

2026-11-30 | art | `css/bonus.css` and `css/marbles.css` (in `css/bonus.css`, two desktop media rules that zoom `.stage.vault`, the Vault Rush and Vault Rush Boost stages, 0.75 from 761 to 920 px high, so the SPIN is inside the window at 768 and 800 high (it sat at 978 px); in `css/marbles.css`, two that zoom `.game.marbles`, 0.8 from 761 to 920 px high and 0.75 up to 760 px high, so the Start race button is in view (it sat at 927 px); the Hold & Win board check passes with the zoom at 1280 by 844 px; phones and screens 921 px high and taller are unchanged; nothing else in the files changes) | art lane's round-one-hundred-and-twenty-four items YC and YD (no blocked item; found by the desktop fold sweep) | 2c8eba6b
2026-11-30 | art | `css/bonus.css` (two desktop media rules that zoom `.game.wheel-game`, the Lucky Wheel: 0.85 from 761 to 920 px high, 0.8 up to 760 px high, so the Spin is inside the window at 1280 by 720, 800 and 1366 by 768 (it sat at 849 px; the wheel is about 17 percent smaller on those screens); phones and screens 921 px high and taller are unchanged; nothing else in the file changes) | art lane's round-one-hundred-and-twenty-four item YB (no blocked item; found by the desktop fold sweep, `tools/playtest/fold-desktop.cjs`) | 46e206e7
2026-11-30 | art | `css/sins.css` (two desktop media rules that zoom the seven `.stage.sin-*` stages, Pride, Greed, Wrath, Envy, Sloth, Gluttony and Lust: 0.8 from 761 to 920 px high, 0.7 up to 760 px high, so the SPIN is inside the window at 1280 by 800 (it sat at 903 px); phones and screens 921 px high and taller are unchanged; nothing else in the file changes) | art lane's round-one-hundred-and-twenty-four item YA (no blocked item; found by the desktop fold sweep, `tools/playtest/fold-desktop.cjs`) | eb9e5108
2026-11-30 | art | `css/arcade.css` (one desktop media rule that zooms `.game.coinpusher` to 0.85 from 901 px wide up to 920 px high, so the Coin Pusher's Drop a coin button is inside the window at 1280 by 800 and 1366 by 768; it sat at 769 to 829 px; phones and screens 921 px high and taller are unchanged; nothing else in the file changes) | art lane's round-one-hundred-and-twenty-two item WC (no blocked item; found by measuring the tray) | 8c9b1911
2026-11-30 | art | `js/games/coinpusher.js` (four rectangles drawn on the tray before the coins, in the backdrop's wood colours: a lit top lip and a dark inner edge; the tray's gradient, the shelf, the plate and the physics are unchanged) | art lane's round-one-hundred-and-twenty-two item WC (no blocked item; the REVIEW.md tray item of 2026-11-25 is still open for the owner) | a4f5fda4
2026-11-30 | art | `css/girls.css` (two desktop media rules that zoom `.stage.girls`: 0.8 from 761 to 920 px high, 0.7 up to 760 px high, so the Pretty Girls SPIN button is inside the window at 1280 by 800 and 1366 by 768; phones and screens 921 px high and taller are unchanged; nothing else in the file changes) | art lane's round-one-hundred-and-twenty-two item WB (no blocked item; found by measuring the screen, the SPIN ended at 903 px) | 418b8a82
2026-11-30 | art | `css/app.css` (one rule after `.jp-plaque.jp-grand`: the Hold & Win jackpot plaques get a light top edge, a shaded lower edge and a soft drop shadow; background, border and value colours unchanged; the win glow on `.jp-plaque.hit` still overrides it) | round-one-hundred-and-twenty item V120-A (no blocked item) | ce3a1f00
2026-11-30 | art | `css/app.css` (one rule, `.hw-jackpots` columns: `repeat(4, minmax(0, 1fr))` instead of `repeat(4, 1fr)`, so the Hold & Win jackpot strip's Grand plaque stays inside its card at 320 px; nothing else in the file changes) | round-one-hundred-and-twelve item V112-B (no blocked item) | a3d97024
2026-11-30 | art | `js/main.js` (one import and one call, `startCoinFit()`, beside `startDiceFaces()`; the new helper is `js/coin-fit.js`, art lane's; it sizes the amount of a Hold & Win coin that is wider than its coin; nothing else in main.js changes) | round-one-hundred-and-twelve item V112-A (no blocked item) | 54b6b6d4
2026-11-30 | art | `js/games/slots.js` (one value in `GEM_SPRITES`: Gem Rush's Lucky 7 at rest is `seven-gem`, the picture with a soft glint, so it matches the gems; nothing else changed; the other games keep `seven.webp`) and `tools/assets/check-reels.cjs` (its copy of that map, and a Lucky 7's glow mapped to `seven-gem`) | round-one-hundred-and-six item V106-D (no blocked item) | b0089bae, 5fcccf57
2026-11-30 | art | `js/games/slots.js` (three values in `WIN_WASH`, the colours that tint a win's rays and the reel wash: the Lucky 7 is a deeper crimson (190, 40, 80), the amethyst a deeper violet (160, 100, 255), the topaz an amber orange (255, 150, 60); nothing else changed; the ruby, the crown and the bars keep theirs) | round-one-hundred-and-three item V103-D (no blocked item; the seven and the ruby were the same colour, Delta E 0) | 8cbd61e0
2026-11-30 | art | `css/scene.css` (one rule beside the Gem Rush lobby tile's corner-crest rule: the Boost tile's crest is `crest-gem-boost.webp`, the copper one, as its frame is copper; nothing else changed) | round-one-hundred-and-two item V102-E (no blocked item) | 867a691e
2026-11-30 | art | `css/scene.css` (the Gem Rush stage is zoomed on short desktop screens so its SPIN fits: 0.7 at up to 800 px high, 0.8 from 801 to 900 px high; phones and screens above 900 px high are unchanged) | round-one-hundred item T100-A, the REVIEW.md item "Gem Rush at 1280 x 800 after a win" (no blocked item) | e963debd
2026-11-30 | art | `css/scene.css` (desktop screens at 2 device pixels per pixel, 601 px and wider, get `assets/machine/stage-gem-2x.webp` for the Gem Rush stage; other screens unchanged) | round-ninety-three item T93-A (no blocked item) | 096122f0
2026-11-30 | art | `js/games/slots.js` and `js/games/gem3d.js` (the one-cell note, "N wins on one cell": a no-break space between the count and "wins", so a wrapped line does not split them at 390 px; nothing else changed) | round-ninety item V90-A (no blocked item) | 52b6f68c
2026-11-30 | art | `js/games/slots.js` and `js/games/gem3d.js` (`describe`: a no-break space between a win's count and its name, so the win line does not split "4×" from "Ruby" when it wraps at 320 px; nothing else changed) | round-eighty item V82-B (no blocked item) | e2e0fea6
2026-11-29 | art | `css/app.css` (`.hw-cell[class*="jp-"] .hw-coin .amt` takes clamp(9px, 3vw, 13px), so a jackpot coin's value at the default bet fits its coin at 320 and 390 px; base coins unchanged) and `tools/playtest/vaultrush-bonus.cjs` (measures each tier's value against its coin) | round-sixty-seven item RP (no blocked item) | a8c0dc93
2026-11-29 | art | `css/scene.css` (`.machine-gem-rush .reels .reel:nth-child(3) .strip img:nth-child(3):not(.win)` glints once in nine seconds while idle, `gr-idle-glint`; reduced motion stops it) | round-sixty item PR (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.machine-gem-rush .cabinet.closing .pm-auto` and the Boost copy take a filter flash on a finite run's last spin) | round-sixty item PQ (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .plaque` takes the copper ring picture, `gemrush-plaque-boost.webp`, as its `border-image`) | round-sixty-six item RL (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.tile-frame:has(> .art-boost) > .badge` pulses once, `gr-badge-once`, when the Boost tile first shows; reduced motion stops it) | round-sixty-four item QT (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.machine-gem-rush .reel.thud.star-land::after` is teal, `gr-star-puff`, in place of the gold dust puff on a star landing) | round-sixty-two item QG (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .reels::after` takes a copper hue turn, the bottom lamp row; `.tile:has(.art-boost) .tile-play` takes a copper ENTER pill, the Boost tile only) | round-sixty-one items PW and PX (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/slots.js` (`syncStack` sets the classes `stack-1` and `stack-3` on the TOTAL BET cell, in `setBet` and once after the stage is built) and `css/scene.css` (`.machine-gem-rush .hud-cell.bet.stack-1::before` and `stack-3` take the one- and three-coin stack pictures) | round-sixty-one item PV (no blocked item) | see `git log -- js/games/slots.js`
2026-11-29 | art | `css/scene.css` (`.machine-gem-rush .step:active:not(:disabled)` and the Boost copy take a press ring in the disc's colour) | round-sixty item PP (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.machine-gem-rush .cabinet.winning .win-lines` pulses once, `gr-win-line-pulse`, in the line's own colour; reduced motion stops it) | round-fifty-nine item PM (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.machine-gem-rush .cabinet.winning .hud-cell.win .win-amount` pops once, `gr-win-pop`, after the count-up; reduced motion stops it) | round-fifty-eight item NG (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.machine-gem-rush .reel.thud::after` is a faint dust puff at each reel's stop, `gr-reel-puff`; reduced motion hides it) | round-fifty-eight item NF (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .hud-cell.bet::after` takes a copper rim, and `gr-rim-live-boost` breathes copper while auto-on) | round-fifty-seven item MF (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .rays` takes a copper repeating cone in place of the stage's gold) | round-fifty-six item KH (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.modal:has(.paytable.gem-paytable.gem-boost) tbody tr:first-child` takes a copper tint, the Boost Paytable's top row) | round-fifty-six item KG (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .cabinet.winning:not(.star-win):not(.crown-win) .hud-cell.win .win-amount` takes a copper 14 px glow while a win stands) | round-fifty-six item KF (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .plaque::after` takes a warm cream gradient; its sweep is motion.css's, unchanged) | round-fifty-five item BS (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .btn-spin` runs its own copper idle glow, `idleglow-boost`; its disabled and reduced-motion states stop it) | round-fifty-five item BR (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.art.art-boost img[src*="tile-gem-rush"]` takes its own shimmer, `gr-tile-shimmer-boost`, in place of the `!important` filter that stopped the shimmer; the static filter stays `!important` under reduced motion) | round-fifty-five item BQ (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.modal:has(.paytable.gem-paytable.gem-boost) h2` takes a copper glow and its own entry keyframes, `gr-title-light-boost`) | round-fifty-four item VD (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .cabinet.big-win…pile-s/pile-m` and the plain big-win heap take the copper heap pictures, `coin-pile-boost.webp`, `coin-pile-s-boost.webp`, `coin-pile-m-boost.webp`; each excludes `.star-win`) | round-fifty-four item VA (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/slots.js` (the paytable body gets the class `gem-boost` when the title is `GEM RUSH BOOST`, one line, so Boost's paytable gems can take an amber halo) and `css/scene.css` (`.paytable.gem-paytable.gem-boost img`) | round-fifty-three item UZ (no blocked item) | see `git log -- js/games/slots.js`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .cabinet.auto-on .pm-auto` runs its own copper keyframes, `gr-auto-ring-boost`, and stops under reduced motion) | round-fifty-three item UY (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .step` takes a copper radial gradient and rim: Boost's bet stepper discs are copper) | round-fifty-three item UX (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.tile-frame:has(> .art-boost) > .badge` takes a rust plate, a copper rim and copper text: the BOOSTED badge on Gem Rush's Boost tile only) | round-fifty-two item QZ (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .frame::before` takes the copper bulb ring pictures, `bulb-ring-boost*.svg`, at the base's three widths; its closing flash and star-win teal are written out again) | round-fifty-two item QY (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .win-lines` takes a rust plate and a copper rim, and `.win-lines:not(.star)` copper text; a win of stars alone keeps its teal) | round-fifty-two item QX (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .pm-btn` and `.pm-btn.on` take copper gradients, so Boost's Turbo and Auto pills are copper, the on state brighter) | round-fifty-one item YF (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (the WIN figure of a win of stars alone takes a teal gradient, `.machine-gem-rush .cabinet.star-win .hud-cell.win .win-amount`, in place of a teal colour that never showed; `.stage.machine-gem-rush.boost .cabinet:not(.star-win):not(.crown-win) .hud-cell.win .win-amount` takes a copper gradient) | round-fifty-one items YE and the PF fix (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .btn-spin` takes the copper SPIN pictures, `spin-gem-boost.webp` at 1x and `spin-gem-boost-784.webp` at 2.5 dppx) | round-fifty-one item YD (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .plaque::before` takes a wine gradient, `#4a1632` to `#220919`, in place of the navy: Boost's plaque field is wine) | round-fifty item XC (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .hud-cell.bet::before` takes `filter: hue-rotate(-14deg) saturate(1.2)`, so Boost's TOTAL BET coin stack is copper) | round-fifty item XB (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .frame` takes the bronze frame picture, `assets/machine/gemrush-frame-boost.webp`, as its `border-image`) | round-fifty item XA (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (`.stage.machine-gem-rush.boost .reels` blends the reel velvet to a warm red, `rgb(200, 60, 55)`, over the picture: Boost's reel window is warm) | round-forty-nine item SD (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/lobby.js` (`artGemRushBoost`, the Boost tile's builder, sharing the base tile's markup) and `js/main.js` (the Boost route's `art` is `lobby.artGemRushBoost`) and `css/scene.css` (`.art.art-boost img[src*="tile-gem-rush"]` warms the tile) | round-forty-nine item SA (no blocked item) | see `git log -- js/lobby.js`
2026-11-29 | art | `js/games/slots.js` (Boost's stage gets the class `boost`, the theme is `gem boost`) and `css/scene.css` (`.stage.machine-gem-rush.boost` blends the stage's picture over a red-gold) | round-forty-eight item RA (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (the crystal backdrop of a win of stars alone is teal: `.stage.machine-gem-rush:has(.cabinet.star-win)::before`, and its big-win form; the sparks of a star-win cabinet are teal: `.machine-gem-rush .cabinet.star-win .spark`) | round-forty-seven items PH and PI (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (a win of stars alone's bulb ring is teal: `.machine-gem-rush .cabinet.star-win .frame::before`, the 3D too) | round-forty-six items PD and PG (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/fx.js` (`coinShower(count, tint)`: a win of stars alone's shower draws a teal copy of the coin, and its canvas has the class `star`) and `js/games/slots.js` and `js/games/gem3d.js` (they pass `star` for a win of stars alone) | round-forty-six item PC (no blocked item) | see `git log -- js/fx.js`
2026-11-29 | art | `js/fx.js` (`winBanner` gives the card the class `star-card` when it has a subtitle, so the TAP TO CONTINUE pill is teal for a win of stars alone) and `css/scene.css` (`.bw.star-card .bw-amount::after`, `gr-tap-pulse-star`) | round-forty-six item PA (no blocked item) | see `git log -- js/fx.js`
2026-11-29 | art | `css/scene.css` (the WIN figure of a win of stars alone is teal: `.machine-gem-rush .cabinet.star-win .hud-cell.win .win-amount`) | round-forty-five item PF (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (a win of stars alone shows the teal coin piles on the WIN counter: `.machine-gem-rush .cabinet.star-win.big-win.pile-s/pile-m .hud-cell.win`) | round-forty-five item OI (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/motion.css` (a reel that lands a star sweeps teal: `.machine-gem-rush .reel.thud.star-land::before`) and `js/games/slotkit.js` (the reel takes `star-land` when its landed column holds a star) | round-forty-five item QA (no blocked item) | see `git log -- css/motion.css`
2026-11-29 | art | `css/scene.css` (a star tag's glint is teal: `.machine-gem-rush .win-tag.scatter::after`) | round-forty-five item QB (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/slots.js` and `js/games/gem3d.js` (the win line takes the class `star` for a win of stars alone; the 3D and flat Paytable's star paragraph takes `star-note`) and `css/scene.css` (`.machine-gem-rush .win-lines.star`) | round-forty-four items OR and OS (no blocked item) | see `git log -- js/games/slots.js`
2026-11-29 | art | `js/games/gem3d.js` (a win of stars alone adds the class `star-win` to the 3D cabinet, so its WIN counter glows teal; `clearWins3d` removes it) | round-forty-four item OM (no blocked item) | see `git log -- js/games/gem3d.js`
2026-11-29 | art | `js/games/slots.js` and `js/games/gem3d.js` (`WIN_WASH.star` is teal; a win of stars alone takes `star` as its top symbol for the card and the wash; its flying coins take the class `gr-coin star`) and `css/scene.css` (the star tag's coin, `.gr-coin.star`, the 13 px phone win line) | round-forty-four items OA to OH (no blocked item) | see `git log -- js/games/slots.js`
2026-11-29 | art | `js/games/slotkit.js` (new `mostWinsOneCell`), `js/games/slots.js` and `js/games/gem3d.js` (the win line says "N wins on one cell" when a cell has two or more wins) | round-forty-one item KD (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `js/games/slotkit.js` (the win line under the reels, `.win-lines`, is a polite status: `role="status"`, `aria-live="polite"`) | round-forty item JD (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `js/games/slots.js` (labelWins takes the `quiet` flag) and `js/games/slotkit.js` and `js/games/gem3d.js` (each tag has an aria-label: "Line win", "Star win" or "Quiet win", with its amount; the ×N badge says how many wins it counts) | round-forty items JA to JC (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `js/fx.js` (`winBanner` takes an optional subtitle, `sub`, drawn under the title as `.bw-sub`; only a win of stars alone passes one, "5 Stars") | round-thirty-nine item IE (no blocked item) | see `git log -- js/fx.js`
2026-11-29 | art | `js/games/slots.js` and `js/games/gem3d.js` (a win of stars alone passes its count to the card, `starSub` and inline) and `css/scene.css` (`.bw .bw-sub`) | round-thirty-nine item IE (no blocked item) | see `git log -- js/games/slots.js`
2026-11-29 | art | `js/games/slotkit.js` and `js/games/gem3d.js` (a star count's badge has the class `win-tag-x star`, so it takes the teal of a star tag) and `css/scene.css` (`.machine-gem-rush .win-tag-x.star` fills the badge teal) | round-thirty-nine item IB (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `js/games/slotkit.js` and `js/games/gem3d.js` (a star win of four or five shows a `★N` badge; the rightmost reels' badges sit on the left of their tag, so they stay in the reel window) | round-thirty-eight items HE and HF (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `css/scene.css` (the win-count badge pops once: `.machine-gem-rush .win-tag-x` and `gr-badge-pop`, stopped under reduced motion) | round-thirty-eight item HG (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/slotkit.js` and `js/games/gem3d.js` (a "×N" badge, `win-tag-x`, beside a cell's tag when two or more wins pay through it; `clearWins` and `clearWins3d` remove it) | round-thirty-seven item GA (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `css/scene.css` (a quiet win's badge is muted, and a quiet tag pops in 0.2 s: `.machine-gem-rush .cabinet:not(.winning) .win-tag-x` and `.win-tag`) | round-thirty-eight items HA and HB (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/slotkit.js` and `js/games/gem3d.js` (a middle cell's wins make one tag, their sum; a star-only cell's tag takes the class `win-tag scatter`) | round-thirty-six items FA to FF (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `js/games/slotkit.js` and `js/games/gem3d.js` (the wins through one middle cell make one tag, their sum, instead of stacked tags) | round-thirty-six item FA (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `js/games/slotkit.js` and `js/games/gem3d.js` (the stacked tags step 20 px, not 16, so a tag does not overlap the next; the bottom row stacks up) | round-thirty-five item EA (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `css/scene.css` (a scatter win's star cells glow teal: `.machine-gem-rush .strip img.win[data-sym="star"]`) | round-thirty-five item EC (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/gem3d.js` (a scatter-only win's 3D glow is teal, `0x78f0ff`) | round-thirty-five item ED (no blocked item) | see `git log -- js/games/gem3d.js`
2026-11-29 | art | `js/games/slotkit.js` and `js/games/gem3d.js` (a scatter win's tag takes the class `win-tag scatter`, so it has a teal rim) | round-thirty-four item DE (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `css/scene.css` (a scatter win's tag has a teal rim: `.machine-gem-rush .win-tag.scatter`) | round-thirty-four item DE (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/gem3d.js` (showWins3d tags scatter wins on their middle star, quiet wins too, and bottom-row tags stack up: the 3D tag block is no longer inside `if (!quiet)`) | round-thirty-three items CA, CC and CE (no blocked item) | see `git log -- js/games/gem3d.js`
2026-11-29 | art | `js/games/slotkit.js` (`labelWins`: a tag on the bottom row stacks up, so a third tag stays inside the reel window) | round-thirty-three item CC (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `css/scene.css` (a quiet win's Gem Rush tag is muted with a filter: `.machine-gem-rush .cabinet:not(.winning) .win-tag`) | round-thirty-three item CD (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/gem3d.js` (a crown line win adds `crown-win` to the 3D cabinet, so the plaque, bezel, WIN cell and tags take the flat machine's violet tints; `clearWins3d` removes it) | round-thirty-two item BE (no blocked item) | see `git log -- js/games/gem3d.js`
2026-11-29 | art | `js/games/slotkit.js` (`labelWins` tags a scatter win on its middle star, as a line win is tagged on its middle cell) | round-thirty-two item BD (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `css/scene.css` (a crown line win's Gem Rush tag takes the crown's violet rim: `.machine-gem-rush .cabinet.crown-win .win-tag`) | round-thirty-one item AD (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/gem3d.js` (a crown line win's 3D glow is violet, `0xc896ff`, in `showWins3d`; the other wins keep the gold) | round-thirty-one item AE (no blocked item) | see `git log -- js/games/gem3d.js`
2026-11-29 | art | `js/games/gem3d.js` (`showWins3d` and `clearWins3d`: each Gem Rush 3D line win is tagged with its amount on its middle cell, projected through the camera and counted up; quiet wins get none) | round-thirty item ZE (no blocked item) | see `git log -- js/games/gem3d.js`
2026-11-29 | art | `css/scene.css` (each Gem Rush line-win tag takes one gold glint as it lands: `.machine-gem-rush .win-tag::after`, `gr-tag-shine`, removed under reduced motion) | round-thirty item ZD (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/slotkit.js` (`labelWins`: each line win's tag counts up from zero to its amount in 0.4 s under motion, with `countUp`; reduced motion shows the amount at once) | round-twenty-nine item YD (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `css/scene.css` (a 12 px gold coin before the Gem Rush win tag's amount, `.machine-gem-rush .win-tag::before`, drawn in CSS) | round-twenty-nine item YE (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/gem3d.js` (under reduced motion the 3D win glow holds its size: the render loop no longer breathes it at `2.0 + 0.3 sin(6t)`) | round-twenty-nine item YC (no blocked item) | see `git log -- js/games/gem3d.js`
2026-11-29 | art | `js/games/gem3d.js` (under reduced motion the 3D reel settles with a plain ease-out, `1 - (1 - p) ** 3`, not `easeOutBack`, so it does not bounce past its stop) | round-twenty-nine item YB (no blocked item) | see `git log -- js/games/gem3d.js`
2026-11-29 | art | `js/games/gem3d.js` (under reduced motion each 3D reel turns once with no column offset: `const turns = reducedMotion() ? 1 : 3 + i`; the stops keep their order through `delay`) | round-twenty-eight item XE (no blocked item) | see `git log -- js/games/gem3d.js`
2026-11-29 | art | `js/games/slotkit.js` (the flat reel moves in one plain ease with two keyframes under reduced motion; the import of reducedMotion from ui.js is one word) and `tools/playtest/reduced-reels.cjs` (the new check) | round-twenty-six item UB (no blocked item) | see `git log -- js/games/slotkit.js`
2026-11-29 | art | `css/scene.css` (the 3D Gem Rush machines' cabinet, scoped to `.cabinet.bare`: an empty note row is hidden, the tagline is 15 px, and the tools, HUD and tagline padding are a few pixels smaller, so SPIN is above the fold at 390 by 844) | round-twenty-five item TB (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (the Gem Rush toast takes `text-wrap: balance`, so its two lines are even) | round-twenty-four item SA (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (the toasts sit under the header on the Gem Rush screen: `body:has(.stage.machine-gem-rush) .toast`; the achievement toast no longer covers SPIN) | round-twenty-three item RB (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/slots.js` and `js/games/gem3d.js` (the Gem Rush win card's title: SUPERB WIN from 100 times the bet, a third tier on the Gem Rush machines only) | round-twenty-two item QA (no blocked item) | see `git log -- js/games/slots.js js/games/gem3d.js`
2026-11-29 | art | `js/games/gem3d.js` (the 3D Gem Rush paytable body takes `gem-paytable` when dressed) | round-twenty item NA (no blocked item) | see `git log -- js/games/gem3d.js`
2026-11-29 | art | `js/games/gem3d.js` (the default config gives the Gem Rush dressing class; the stage adds it; the big-win card is tagged `gem-rush` and takes the top win's colour) and `js/games/slots.js` (`WIN_WASH` is exported, one word) | round-nineteen items MA and MC: the 3D Gem Rush machines take the Gem Rush dressing and card (no blocked item) | see `git log -- js/games/gem3d.js js/games/slots.js`
2026-11-29 | art | `css/scene.css` (round seventeen: a gold underline on the WIN cell while a win stands, and the stage's crystals brighten on a big win) | round-seventeen items KC and KE (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (round sixteen, item JE: the big-win ribbon takes a soft glow in the win's colour) | round-sixteen item JE (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (round sixteen, item JD: a spinning Gem Rush reel has a 2 px gold edge) | round-sixteen item JD (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (round sixteen, item JB: the crown's five-of-a-kind figure in the Gem Rush paytable is bolder and gold) | round-sixteen item JB (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/playmode.js` (the setup summary toggles `pm-summary-endless` for an infinite run) and `css/scene.css` (the gold rule on that summary) | round-sixteen item JA (no blocked item) | see `git log -- js/games/playmode.js css/scene.css`
2026-11-29 | art | `css/scene.css` (round fifteen, item IE: the Gem Rush Auto setup's Start button is larger on desktop, 900 px and up) | round-fifteen item IE (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (round fifteen, item ID: the TAP TO CONTINUE plate pulses once as the Gem Rush card appears) | round-fifteen item ID (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (round fifteen, item IB: the TOTAL BET figure steps down to 0.8 opacity while an Auto run is on) | round-fifteen item IB (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/playmode.js` (renderStatus sets `closing` on the cabinet on a finite run's last spin) and `css/scene.css` (the bulbs brighten while closing) | round-fifteen item IA (no blocked item) | see `git log -- js/games/playmode.js css/scene.css`
2026-11-29 | art | `css/scene.css` (round fourteen, item HD: the top lamp row brightens while Turbo is on) | round-fourteen item HD (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (round fourteen, item HC: the big-win amount glows in the card's rays colour, a drop-shadow filter from --tone) | round-fourteen item HC (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (round fourteen, item HB: the crown (wild) row of the Gem Rush paytable carries a faint gold tint) | round-fourteen item HB (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (round fourteen, item HA: the cabinet frame flares once when an infinite Auto run starts; reduced motion skips it) | round-fourteen item HA (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (round thirteen, item GE: the Gem Rush Auto setup has 64 px of room under its body, so its summary clears the sticky Start bar at the end of the scroll) | round-thirteen item GE (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `js/games/playmode.js` (the Infinite chip is tagged `pm-endless`; the status bar's `endless` class) and `css/scene.css` (the chip's infinity mark) | round-thirteen item GD (no blocked item) | see `git log -- js/games/playmode.js css/scene.css`
2026-11-29 | art | `css/scene.css` (round thirteen, item GC: the Stop button pulses a red ring during an Auto run; reduced motion stops it) | round-thirteen item GC (no blocked item) | see `git log -- css/scene.css`
2026-11-29 | art | `css/scene.css` (one rule at phone widths: the Gem Rush stage's pulsing glow layer uses the portrait picture the stage already loads, so the landscape picture is no longer fetched at 390 px; the glow is the same picture, cropped the same way) | the slots first-load budget (art lane item: slots 798 KB against a 770 KB budget, 726 KB after; no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `js/games/slots.js` (the win wash: Gem Rush sets the top line win's colour from `WIN_WASH` on `.reels`, not on a quiet win; one table and one block after `labelWins`) | Vision item 3, the reel wash (no blocked item) | see `git log -- js/games/slots.js`

2026-11-29 | art | `css/app.css` (one rule: `.bw-amount { position: relative; z-index: 1; }`, so the big-win amount paints over the ribbon, as the title does) | Vision item 1, the big-win amount (no blocked item) | see `git log -- css/app.css`

2026-11-29 | art | `css/scene.css` (one rule: `.machine-gem-rush .reels.wash::before`, a coloured drop-shadow on the top lamp bar during the win wash) | Vision item 2, the lamp bar's colour (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/motion.css` (one rule and one reduced-motion line: the Gem Rush bulb ring blinks faster while the cabinet is big-win; reduced motion keeps it still; the feel lane's file) | Vision item 3, the bulb ring on a big win (no blocked item) | see `git log -- css/motion.css`

2026-11-29 | art | `css/scene.css` (one rule: `.bw.gem-tier .bw-amount::after`, the 'TAP TO CONTINUE' plate on the Gem Rush card only) | Vision item 4, the tap line (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round eight, item BB: the SPIN sheen dims while SPIN is disabled) | round-eight item BB (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round ten, item DB: the win line's plate has a 22 px corner radius, not a capsule) | round-ten item DB (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round ten, item DC: the bet's coin stack is 22 px below 380 px wide) | round-ten item DC (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round ten, item DE: the reel symbols take 17% padding below 360 px, clear of the bezel) | round-ten item DE (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round ten, item DD: the Gem Rush paytable keeps its symbol column at 360 px and below, its pictures 28 px; the ui lane's `display: none` on the first column stays for other paytables) | round-ten item DD (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round ten, item DA: the Gem Rush card's title keeps one line at 320 px) | round-ten item DA (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round nine, item CD: gold specks drift on the stage's ::after while Auto runs) | round-nine item CD (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round nine, item CB: the Paytable's rows rise in on open, staggered; reduced motion keeps them still) | round-nine item CB (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round eight, item BD: an inner vignette on the reel window on desktop) | round-eight item BD (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round eight, item BA: a gold padlock after the TOTAL BET label while Auto runs) | round-eight item BA (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round seven, item AE: the title plate has a fine gold outline on desktop) | round-seven item AE (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round seven, item AD: the WIN figure stays brighter while a win stands) | round-seven item AD (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round seven, item AC: the Paytable's star note has a gold left rule) | round-seven item AC (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round seven, item AB: a reel symbol lifts 2 px under a fine pointer) | round-seven item AB (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round seven, item AA: the TOTAL BET figure glows once on a bet change) | round-seven item AA (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `js/fx.js` (`winBanner` takes an optional tone and sets `--tone` on the card: one parameter and one line) and `js/games/slots.js` (the Gem Rush banner passes the top win's colour: one argument) | round-six item Y (no blocked item) | see `git log -- js/fx.js js/games/slots.js`

2026-11-29 | art | `css/scene.css` (the big-win rays take `--tone` on Gem Rush: `.bw.gem-tier .bw-rays`) | round-six item Y (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round six, item X: the Turbo pill's on state brighter with a ring, off muted) | round-six item X (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round six, item W: the frame glows while Auto spins runs) | round-six item W (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round six, item V: the bottom lamp row dims to 0.35 on a big win) | round-six item V (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round five, item S: the plaque's shine crosses in 2.5 s on a big win) | round-five item S (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round five, item R: on a win the cells that do not pay dim to 0.7) | round-five item R (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round five, item P: the Turbo bolt flickers while Turbo is on; reduced motion stops it) | round-five item P (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round four: the Gem Rush lobby tile's corner mark on the tile's `::before`, the reel glass's flash during the wash, and the Paytable title's one-time light pulse; no ui-lane JS changed) | round-four items M, N and O (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (the Auto spins dialog's Start button takes the SPIN gold, scoped to a page with Gem Rush: `body:has(.stage.machine-gem-rush) .modal.pm-modal .btn-primary`) | round-four item L (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `js/games/slots.js` (one block in `setBet`: Gem Rush adds the `bumped` class to the TOTAL BET cell so its coin stack shines once; other games do not) and `css/scene.css` (the shine rule) | round-three item J (no blocked item) | see `git log -- js/games/slots.js css/scene.css`

2026-11-29 | art | `css/scene.css` (the stage's crystal pulse quickens to 1.2 s while the cabinet is big-win) | round-three item G (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (the SPIN sheen crosses in 9 s during an auto run) | round-three item F (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (the WIN counter's three coin heaps: each tier its own width, and all three moved beside the amount) | round-two item B (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (the big-win crest shimmers while its card is up: `gr-crest-glint`, after the rise-in; reduced motion stops both) | round-two item A (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (the TOTAL BET rim breathes while Auto spins runs: `gr-rim-live` on the cell's `::after`, reduced motion stops it) | Vision item 5 (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `css/scene.css` (round eleven, item EC: the Gem Rush HUD cells start at the top of their row at 600 px and up) | round-eleven item EC (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art (at the owner's request) | `js/games/playmode.js` (SPIN_CHOICES gains Infinity; the status, live text and summary handle it; the daily-limit line for an infinite run), `README.md` (the Auto spins rule lists Infinite) | the owner's request: an infinite Auto spins run (no blocked item) | see `git log -- js/games/playmode.js`

2026-11-29 | art (at the owner's request) | `js/games/slots-math.js` (GEM_PAYTABLE and GEM_SCATTER_PAY at 101%; PAYTABLE and SCATTER_PAY unchanged at 99%), `js/games/slots.js` (the Gem Rush default, its copy and its Auto note), `js/games/playmode.js` (`keepLine` parameter, default unchanged), `js/games/gem3d.js` (its default table and paytable rendering; Vault Rush 3D passes its own), `js/main.js` (the Gem Rush 3D HD blurb), `tools/simulate-slots-exact.mjs` (prints the Gem Rush table), `README.md` (the Gem Rush rows), and comments in `js/games/girls.js` and `js/games/sins.js` | the owner's request: Gem Rush returns 101% (no blocked item) | see `git log -- js/games/slots-math.js`

2026-11-29 | art | `js/games/slotkit.js` (`labelWins`, a new helper that tags each line win's amount on its middle cell; `clearWins` also removes the tags), `js/games/slots.js` (one line after `showWins`: Gem Rush calls `labelWins`; other games do not) | video target 3, the win amounts (no blocked item) | see `git log -- js/games/slotkit.js js/games/slots.js`

2026-11-29 | art | `js/games/slots.js` (one line in the big-win block: the Gem Rush banner is tagged `gem-tier`, so its crest shows; no other game's banner changes) | the big-win crest (video target 1; no blocked item) | see `git log -- js/games/slots.js`

2026-11-29 | art | `css/scene.css` (the big-win crest rule, `.bw.gem-tier .bw-inner::after`, and the win pill rule `.machine-gem-rush .win-lines`) | video targets 1 and 2 (no blocked item) | see `git log -- css/scene.css`

2026-11-29 | art | `js/games/slotkit.js` (the shared reel spin: a short pull back before each reel runs, a stronger blur mid-run, the overshoot and settle kept; every reel game gets it) | the Gem Rush spin's feel (a creative-pass queue item; no blocked item) | see `git log -- js/games/slotkit.js`

2026-11-29 | art | `js/main.js` (the `slotsboost` tile binds `lobby.artGemRush`: one line), `tools/assets/fingerprints.json` (the lobby entry) | the Gem Rush Boost tile matches the base tile; no blocked item | see `git log -- js/main.js`

2026-11-29 | art | `css/scene.css` (the SPIN button sheen rules on `.machine-gem-rush .btn-spin`) | Vision item: the SPIN glint; no blocked item | see `git log -- css/scene.css`

2026-11-29 | art | `css/app.css` (`.bw-inner::before` and `.bw-title` position: the ribbon behind the MEGA WIN title) | Vision item: the MEGA WIN ribbon; no blocked item | see `git log -- css/app.css`

2026-11-29 | art | `css/scene.css` (one rule pair on `.machine-gem-rush .reels`, the reel-top bar) | queue item: the reel-top light bar; no blocked item | see `git log -- css/scene.css`

2026-11-29 | art | `js/lobby.js` (`artGemRush`, one function beside `artSlots`), `js/main.js` (the slots tile binds it: one line), `tools/assets/fingerprints.json` (the lobby entry) | queue item: the Gem Rush lobby tile as a 3D hero; no blocked item | see `git log -- js/lobby.js`

2026-11-29 | art | `js/games/slots.js` (the Gem Rush paytable's div gets `gem-paytable`), `css/scene.css` (one halo rule) | queue item: the Paytable halo; no blocked item | see `git log -- css/scene.css`

2026-11-29 | art | `js/games/slots.js` (the big-win block sets a pile tier class), `css/scene.css` (two tier rules beside the large one), `tools/playtest/gem-rush-machine.cjs` (a tier check) | queue item: the coin heap sized by the win; no blocked item | see `git log -- js/games/slots.js`

2026-11-29 | art | `js/games/slots.js` (`flyCoins`: the win coin is a strip-backed element stepped through during the flight), `tools/playtest/gem-rush-machine.cjs` (the coin check reads the strip) | Vision item (spinning coins): the coin turns over in the flight; no queue item is blocked | see `git log -- js/games/slots.js`

2026-11-29 | art | `css/scene.css` (one rule, beside the existing cream-cell `.muted` rule) | the art contrast guard, failing on 12 reel routes: the empty-slot dash was pale lavender on the new lit cream reel cells, 1.32:1 on 34 elements; now a deeper violet | see `git log -- css/scene.css`

2026-11-28 | art | `js/main.js` (the games and ui lanes' router table: `tools/assets/lazy-games.py --apply`), `tools/assets/check-all.cjs` (budgets) | the art weight guard, over budget on blackjack, gem3d and dice because every game loaded on every route; Dice first load 701 to 236 KB, whole-lobby strict smoke 281 routes with no errors | see `git log -- js/main.js`

2026-11-28 | art | `css/scratch.css` (the `.pb-box` rules, for the games lane's Pick a Box) | Pick a Box closed boxes: the gift-box picture needed a rule on the cell class; the same rules fix opened boxes, whose prize text was near-white on cream and dimmed to half by the global disabled style | see `git log -- css/scratch.css`

2026-11-29 | ui | `css/scene.css` (`.machine-gem-rush .hud-cell.bet::after`, the TOTAL BET rim the art lane added in 38f28b65) | the rim sits 2 px outside the cell and drops its inner glow: inside, its top edge ran through the TOTAL BET label's box and the contrast audit failed on slots and slotsboost (1.9:1 at 390 px, 2.7:1 at 1280 px); the label now measures 5.1:1 and 13.5:1 behind the text | see `git log -- css/scene.css` and the UI lane's CHANGELOG entry

2026-11-29 | ui | request for the games lane, not a change: `js/games/wildtriple.js` (the pay label `Three cherries · ${pays.cherry}:1`, which Crown Wild Triple Boost shows through `wildtriple-boost.js`) and the Five Card Deal Boost pay strings (`fivecardboost`) | at 390 px a pay pill wraps so its middle dot starts the second line; a non-breaking space before the "·" in those strings stops it | see `docs/lanes/ui.md` section 78 and laps 274 item 1
2026-11-29 | art | `js/main.js`, `js/lobby.js` and `css/dice.css` (shared or ui-owned files, one line or a few each): `js/main.js` (one import and one `startDiceFaces()` call), `js/lobby.js` (the die helper now returns the rendered die image), `css/dice.css` (the play dice styles). The play dice in the games are unchanged; `js/dice-faces.js` swaps their glyphs at runtime. Craps keeps its own pips.
2026-11-29 | ui | `js/games/pachinko.js` (the Drop and Reset row moved up to sit under the board, before the bin counts; one line moved, no logic changed) and `css/arcade.css` (a phone-height cap on the Gem Breaker and Pachinko stages), for the REVIEW item "Gem Breaker and Pachinko: the title scrolls under the top bar". Games lane: the button order is the one change; the bins and the message are where they were.
