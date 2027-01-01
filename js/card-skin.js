// Every card game's cards wear Blackjack's faces and back (art lane, 2026-12-14, the owner's goal: "apply the visual improvements for blackjack
// to all table games and all card games").
//
// The card games draw their cards in the page: a div with a rank and a suit as text (`.hl-card`, `.tcp-card`, `.dt-card`, `.bac-card`, and
// Blackjack's flat felt `.card .face`). This file watches the page, and when one of them appears it reads the rank and the suit from the
// text, draws that card with the rendered table's own drawing (js/card-art.js: the court figures, the pips, the jumbo indices) and sets the
// picture as the card's background (css/cardskin.css). The text stays in the page, invisible, for screen readers, the playtests and any game
// that reads it back. A card that is face down takes the rendered back.
//
// Nothing in the games changes: a new game with one of these card classes is skinned without being listed anywhere. The drawing code and
// the stylesheet load when the first card appears, so a page with no cards pays for this file only (about 1 KB).
//
// The same watch loads css/feltskin.css (the woven felt and the padded rail) when a `.felt` or a `.hl-row` appears, css/slotskin.css (each small
// slot's own world: a rendered scene, a frame, plates) when one of the small slots' reel boxes appears, css/slotwin.css (each slot's win screen)
// on any slot page, js/dice-skin.js (the rendered dice) when a die is drawn, js/win-cells.js (the winning cells of the small slots pulse) and js/sym-skin.js (each world's own symbols) when their reels appear.
import { needStyle } from './style-on-demand.js';

// [the card, its rank text, its suit text]: the part of a card that carries the picture, and where its two texts are
const FACES = [
  ['.hl-card:not(.ghost)', '.hl-r', '.hl-s'],
  ['.tcp-card:not(.ghost):not(.back)', '.tcp-r', '.tcp-s'],
  ['.dt-card:not(.ghost)', '.dt-r', '.dt-s'],
  ['.bac-card', '.bac-r', '.bac-s'],
  ['.card > .card-inner > .face', '.rk', '.st'],
  ['.bhd-card:not(.empty)', 'b', 'span'],
  ['.cpd-die:not(.empty)', 'b', 'small'],   // Card Pair's five cards
];
// a card whose whole text is a rank and a suit ("K♥"): the pick games' cards and Let It Ride's
const WHOLE = ['.lr-card', '.lr-community', '.pr-card[style*="width:76px"]', '.af-card', '.cr-card'];
// Let It Ride writes "·" or "?" into a card that is face down: that card takes the back
const DOWN = '.lr-card, .lr-community';
// (`.pr-back` only inside a pick game's slot: Pack Rip has its own `.pr-back`)
const BACKS = ['.game .hl-card.ghost', '.tcp-card.back', '.card > .card-inner > .back', '.pr-slot > .pr-back', '.af-back', '.cr-back'];

// the stages the games draw on, each with the sheet that dresses it: the table felt and the card rows (css/feltskin.css), Roulette's walnut stage (css/roulettestage.css), Keno's lottery balls (css/kenoballs.css), Lucky Wheel's stage (css/wheelstage.css), and the small slots'
// reel boxes (css/slotskin.css), and every slot page's win screen (css/slotwin.css). A sheet loads once, when the first of its stages appears.
// Dice are dressed by a script of their own (js/dice-skin.js), started once when the first die is drawn.
const DICE_SEL = '.craps-die, .ck-die, .td-die, .rr-die, .dr-die, .dc-die, .dhd-die, .cpn-die, .rdl-top, .st-die, .sa-die, .rdc-die, .mir-die, .sed-die, .gap-die, .spd-die, .dfd-die, .dor-die, .eos-die, .low-die, .lsp-die, .odd-die, .prd-die, .rng-die, .rsl-die, .shg-die, .nh-die, .rf-die, .hnt-cup, .prw-second, .yht-face, .sbx-die';
let diceStarted = false;
const COIN_SEL = '.coin3d, .cp-coin, .ft-coin, .lr-coin, .hrw-die, .rf-coin, .prw-coin';
let coinStarted = false; // the coins' milled edge (js/coin-skin.js), started once when the first coin is drawn
// the puzzle boards drawn in SVG, whose pieces get a rendered gloss (js/gloss-skin.js); their HTML tiles are in css/glossskin.css
const GLOSS_SEL = '.pu-svg, .sp-svg, .lc-svg, .ms-svg, .cb-svg, .tp-svg, .nh-svg, .tm-svg, .pk-svg, .lu-svg, .mc-svg, .th-svg, .hp-svg, .rr-svg, .bds-svg, .gt-svg, .ldc-svg';
let glossStarted = false;
const WIN_SEL = '.tr-reels, .ww-reels, .bb-reels, .sd-reels, .tw-reels'; // the small slots whose winning cells are marked (js/win-cells.js)
let winStarted = false;
const SYM_SEL = '.tr-reels, .ww-reels, .bb-reels, .sd-reels, .tw-reels, .cs-reels, .lk-grid, .cp-board'; // the small slots' reels, whose symbols are modeled per world (js/sym-skin.js)
let symStarted = false;
const STAGES = [
  ['.felt, .hl-row, .anb-stage, .ftn-stage, .cpd-board, .bhd-board', 'css/feltskin.css'], // the card pair and bridge hands boards lie on the same felt (css/feltskin.css)
  ['.rl-top', 'css/roulettestage.css'],
  ['.kn-board', 'css/kenoballs.css'],
  ['.pg-medal', 'css/medalskin.css'], // the progress page's achievement medals (css/medalskin.css, assets/pieces/pg-medals.webp)
  ['.bb-board, .bds-board, .bf-board, .bhd-board, .bkt-board, .blp-board, .br-board, .brk-board, .cb-board, .cc-board, .clk-board, .cot-board, .cp-board, .cpd-board, .cpn-board, .cr-board, .crx-board, .dfd-board, .dhd-board, .dml-board, .dor-board, .ds-board, .dta-board, .dwn-board, .elv-board, .eos-board, .fdr-board, .frg-board, .gap-board, .gt-board, .hch-board, .hcl-board, .hnt-board, .hp-board, .hrw-board, .hs-board, .lc-board, .ldc-board, .lgc-board, .lnt-board, .low-board, .lsp-board, .lu-board, .lwk-board, .mbx-board, .mc-board, .mir-board, .mm-board, .mr-board, .ms-board, .nh-board, .nxc-board, .odd-board, .pfl-board, .pk-board, .pkl-board, .prd-board, .prw-board, .pu-board, .rb-board, .rdc-board, .rdl-board, .rkn-board, .rng-board, .rr-board, .rsl-board, .rsw-board, .sb-board, .sbd-board, .sch-board, .scx-board, .sed-board, .sg-board, .sg2-board, .shg-board, .sm-board, .sp-board, .spd-board, .spl-board, .ss-board, .tdg-board, .tdr-board, .tf-board, .tg-board, .tgw-board, .th-board, .tm-board, .tmt-board, .tp-board, .trk-board, .trp-board, .twn-board, .urn-board, .wjg-board, .wsc-board, .zz-board', 'css/boardtrayskin.css'], // the puzzle boards' walnut-and-brass tray (css/boardtrayskin.css, assets/pieces/board-tray.webp)
  ['.dm-row, .gf-line', 'css/boardtrayskin.css'], // Domino Chain's row and Gap Fill's line: flat stages that are not -board classes, framed by the same sheet (css/boardtrayskin.css)
  ['.craps-felt', 'css/crapspropskin.css'], // the stickman's stick and dice bowl on a wide craps felt (css/crapspropskin.css)
  ['.rl-top', 'css/chipstackskin.css'], // the croupier's chip stacks on a wide roulette stage (css/chipstackskin.css)
  ['.tmt-board', 'css/tilematchskin.css'], // Tile Match's rendered tiles (css/tilematchskin.css)
  ['.dp-face', 'css/facepickskin.css'], // the face buttons as rendered dice (css/facepickskin.css)
  ['.rsl-track', 'css/ropeslidesskin.css'], // Ropes and Slides' walnut squares and glass pawn (css/ropeslidesskin.css)
  ['.cr-row', 'css/gemcutskin.css'], // Color Runs' cut gems (css/gemcutskin.css)
  ['.kn-screen', 'css/kenoblowerskin.css'], // the ball blower beside the Keno board on a wide screen (css/kenoblowerskin.css)
  ['.bg-card', 'css/bingocageskin.css'], // the brass bingo cage beside the card on a wide screen (css/bingocageskin.css)
  ['.br-bar, .elv-rider, .wjg-pill, .bf-pill, .sg2-move, .cr-band, .gt-band, .hs-band, .mc-band, .mm-band, .rb-band, .tp-band, .sbx-pay, .yht-pay', 'css/lampskin.css'], // the box that has just paid, lit like a lamp (css/lampskin.css)
  ['.yht-pay', 'css/betplaqueskin.css'], // Yacht's unlit pay row as lacquer-and-brass plaques (css/betplaqueskin.css); a lit .hit box keeps css/lampskin.css
  ['.modal .paytable[class="paytable"]', 'css/paytable.css'], // the plain Paytable dialog as a gold-banded prize card (css/paytable.css)
  ['.kn-pays', 'css/paytable.css'], // Keno's pay row as gold-banded prize cards, the paid row lit (css/paytable.css)
  ['.vp-pays', 'css/vpskin.css'], // video poker's pay table sits in a machine bezel (css/vpskin.css, assets/table/vp-bezel.webp)
  ['.hl-felt, .tcp-felt, .lr-felt, .dt-felt, .hl-row', 'css/shoeskin.css'], // the dealing shoe and discard tray on wide card tables (css/shoeskin.css)
  ['.lt-grid', 'css/lotteryskin.css'], // Lucky Numbers' number grid is lottery balls (css/lotteryskin.css)
  ['.wheel-game', 'css/wheelstage.css'],
  ['.tr-reels, .ww-reels, .bb-reels, .sd-reels, .tw-reels, .cs-reels, .lk-grid, .cp-board', 'css/slotskin.css'],
  ['.coin3d, .cp-coin, .ft-coin, .lr-coin, .hrw-die, .rf-coin, .prw-coin', 'css/coinskin.css'], // the in-game coins: rendered faces (css/coinskin.css)
  ['.wk-steps, .ew-track, .tb-balls, .lwk-grid', 'css/walkskin.css'], // the thin strips of Random Walk, Edge Walk and Two From the Bag, and Lattice Walk's grid: rendered slabs and balls (css/walkskin.css)
  ['.pk-card, .pc-coin', 'css/pickskin.css'], // Pick a Card and Pick a Coin: card backs, ivory faces and rendered coins (css/pickskin.css)
  ['.rps-hands', 'css/rpsskin.css'], // Rock Paper Scissors: a rendered stone, sheet of paper and scissors (css/rpsskin.css)
  ['.cr-cell, .sg2-cell, .rb-track, .ss-tile, .sb-tile, .bf-cell, .pkl-street, .th-svg, .hp-svg, .bds-svg, .nh-svg, .tm-svg, .crx-tile, .lgc-tile, .spl-cell, .dml-end, .sch-seat, .hch-guest, .mbx-guest, .elv-floor, .wsc-pan, .trp-cell, button.sp-tile, .lwk-cell, .brk-player, .tgw-card, .rkn-rope, .gf-cells, .cp2-compass, .ob-stage, .dm-row, .lt-grid, .lad-ladder, .bb-pan, .cc-tile, .tg-tile, .zz-bar, .cr-gem, .tf-tile, .pu-svg', 'css/glossskin.css'],
  ['.pg-strip-chest, .pg-chest, .pg-road, .pg-weekly-list, .claim .btn-ghost, .modal.lock', 'css/chestskin.css'], // the daily chest, the rank coins, the weekly rosettes and the Add button's pouch (css/chestskin.css)
  ['.mg, .arcade-stars', 'css/starskin.css'], // the arcade's stars, struck in gold and pewter (css/starskin.css)
  ['.tf-board, .scx-board, .tdg-board, .sp-board, .bf-grid, .lwk-cell', 'css/tileartskin.css'], // rendered pieces on six tile games (css/tileartskin.css)
  ['.cp-board, .pfl-board, .crx-tile, .mr-tile, .dml-end', 'css/shapegemskin.css'], // cut stones for the shape pieces of five tile games (css/shapegemskin.css)
  ['.dm-row, .md-row, .dice-track, .dml-row', 'css/plaqueskin.css'], // ivory dominoes, casino plaques, Dice Roll's brass rail, Domino Links' dominoes (css/plaqueskin.css)
  ['.ftn-board, .ftn-kinds, .anb-picks', 'css/betboardskin.css'], // Fan-Tan's number board and bets, Andar Bahar's picks: felt in walnut, lacquer plaques (css/betboardskin.css)
  ['.game, .mg, .pg-page, .pg-strip, .claim, .toast', 'css/toast-art.css'], // the pictures on reward pop-ups, fetched before any round
  ['.vp-held', 'css/vpheldskin.css'], // Video Poker's HELD nameplate (css/vpheldskin.css)
  ['.hnt-cup', 'css/hintskin.css'], // Hint Shop: a leather dice cup with a gold coin, lifted off the die at the reveal (css/hintskin.css, assets/hintshop/)
  ['.lnt-lamp', 'css/lanternskin.css'], // Lantern Row: rendered paper lanterns, lit and dark (css/lanternskin.css)
  ['.sg-cell', 'css/switchskin.css'], // Switch Grid: rendered lamp buttons, lit and dark (css/switchskin.css)
  ['.pickthree .ck-num, .pickthreeboost .ck-num, .lottery .lt-draw', 'css/ballskin.css'], // Pick Three of Ten: rendered lottery balls (css/ballskin.css)
  ['.tgw-track', 'css/tugskin.css'], // Tug of War: a rendered rope and flag (css/tugskin.css)
  ['.rg-ring', 'css/dialskin.css'], // Ring Echo and Compass Pick: the Money Wheel's rendered brass rim (css/dialskin.css)
  ['.cp2-compass', 'css/dialskin.css'],
  ['.bb-board', 'css/beamskin.css'], // Balance Beam: brass beam, column and dishes (css/beamskin.css)
  ['.bkt-peg', 'css/pegskin.css'], // Bucket Pick: Plinko's studs (css/pegskin.css)
  ['.bkt-buckets', 'css/pailskin.css'], // Bucket Pick's pails (css/pailskin.css)
  ['.game.picksuit .pr-ranks, .game.picksuitboost .pr-ranks', 'css/suittileskin.css'], // Pick a Suit's tiles (css/suittileskin.css)
  ['.game.pickrank .pr-ranks, .game.pickrankboost .pr-ranks, .game.pickcolor .pr-ranks, .game.pickcolorboost .pr-ranks', 'css/ranktileskin.css'], // css/ranktileskin.css
  ['.br-slots', 'css/seedcardskin.css'], // Bracket's seed plaques (css/seedcardskin.css)
  ['button[class*="-riskbtn"]', 'css/riskskin.css'], // the Calm/Wild toggles (css/riskskin.css)
  ['.mb-picks', 'css/marbleskin.css'], // Marble Race's glass marbles (css/marbleskin.css)
  ['.game:not(.chuck):not(.chuckboost) .ck-picks > .ck-num', 'css/numbtnskin.css'], // the dice-face and total buttons (css/numbtnskin.css)
  ['.blp-target, .dta-aim, .dwn-width, .frg-bet, .hnt-hint, .nxc-call, .prw-choice, .sbd-bid, .trk-runner, .twn-bet', 'css/choiceskin.css'], // css/choiceskin.css
  ['.dr-race, .trk-track', 'css/racelaneskin.css'], // the racing lanes of Dice Race and Track Pick (css/racelaneskin.css)
  ['.hr-pick', 'css/horsepickskin.css'], // Horse Race's pick discs (css/horsepickskin.css)
  ['.clk-step', 'css/combokeyskin.css'], // Combo Lock's dial keys (css/combokeyskin.css)
  ['.dwn-sector', 'css/sectorskin.css'], // Dial Window's sector discs (css/sectorskin.css)
  ['.mm-cell', 'css/mirrorskin.css'], // Mirror Maze's rendered mirrors (css/mirrorskin.css)
  ['.hl-call, .crash-auto, .dice-mode, .cp-pick, .dc-pick, .dr-pick, .ew-pick, .ft-pick, .lr-choice, .nh-pick, .rf-pick, .rr-pick, .sa-pick, .st-pick, .tb-pick, .td-pick, .wk-pick', 'css/pickplaqueskin.css'], // the dice and coin games' bet choices (css/pickplaqueskin.css)
  ['.frg-strip', 'css/frogpondskin.css'], // Frog Pond's frog and pads (css/frogpondskin.css)
  ['.tf-tile, .pfl-tile, button.sp-tile', 'css/fliptileskin.css'], // Tile Flip's, Pair Flip's and Star Pair's tiles (css/fliptileskin.css)
  ['.pkl-street', 'css/lotskin.css'], // Parking Lot: rendered cars from above (css/lotskin.css)
  ['.trp-rope', 'css/ropeskin.css'], // Tightrope: the hemp rope and a gold ball (css/ropeskin.css)
  ['.sch-row', 'css/chairskin.css'], // Seating Chart: rendered velvet chairs (css/chairskin.css)
  ['.rkn-ropes', 'css/knotskin.css'], // Rope Knots: coils of dyed rope and a hemp knot (css/knotskin.css)
  ['.elv-shaft', 'css/liftskin.css'], // Elevator Stops: brass lift doors, a lamp where a rider pressed, a lit car where it stops (css/liftskin.css)
  ['.hch-row', 'css/hatskin.css'], // Hat Check: a felt top hat per letter over an ivory check ticket (css/hatskin.css)
  ['.ftn-tray', 'css/fantanskin.css'], // Fan-Tan: porcelain buttons, a brass cup and the croupier's bamboo wand (css/fantanskin.css)
  ['.bg-card', 'css/bingoskin.css'], // Bingo: a lacquered ball for the call and glossy marker chips on called squares (css/bingoskin.css)
  ['.mbx-row', 'css/mailskin.css'], // Mailbox Mix: brass post-office doors, each with a colored envelope (css/mailskin.css)
  ['.chuck .ck-dice', 'css/chuckcage.css'], // Chuck-a-luck's brass cage round the three dice (css/chuckcage.css, assets/pieces/chuck-cage-*.webp; art lane)
  ['.qd-pad', 'css/reactionskin.css'], ['.chuck .ck-picks, .sicbo .sb-bets', 'css/dicebetskin.css'], // Sic Bo and Chuck-a-luck: a rendered die on each number's button (css/dicebetskin.css)
  ['.wsc-board', 'css/scaleskin.css'], // Weighing Scale: a brass beam, post and hanging pans (css/scaleskin.css)
  ['.lad-rung', 'css/ladderskin.css'], // Ladder: rendered wooden rungs on brass rails (css/ladderskin.css)
  ['.vk-card', 'css/vaultskin.css'], // Vault Key: rendered vault doors, a gold key and a padlock (css/vaultskin.css)
  ['.pb-box', 'css/pickboxskin.css'], // Pick a Box: rendered gift boxes, closed, full of coins and empty (css/pickboxskin.css)
  ['.sbx-stage, .yht-stage', 'css/diceboxskin.css'], // the walnut dice box (css/diceboxskin.css, assets/table/dicebox.webp)
  ['.sbx-tiles', 'css/shutboxskin.css'], // Shut the Box's flip tiles: maple blocks on brass pins (css/shutboxskin.css, assets/pieces/shutbox-tiles.webp)
  ['.mn-grid', 'css/minesskin.css'], // the tiles of Mines and Mines Boost: rendered gold-framed tiles, a cut emerald, a lit bomb and a fireball (css/minesskin.css)
  ['.cot-cols', 'css/cointowersskin.css'], // the coins of Coin Towers and Coin Towers Boost: a rendered brushed-gold coin (css/cointowersskin.css)
  ['.ds-dials', 'css/dialspreadskin.css'], // the dials and keys of Dial Spread and Dial Spread Boost: brass-bezeled dials and capped keys (css/dialspreadskin.css)
  ['.gd-grid', 'css/gemdigskin.css'], // Gem Dig's field: earth tiles, dug pits and a rendered diamond (css/gemdigskin.css)
  ['.gp-grid', 'css/gempairsskin.css'], // Gem Pairs' cards: a gold frame round violet enamel on the back, ivory with a gold-ringed dish on the front, a glowing dish when matched (css/gempairsskin.css, assets/gempairs/plates.webp; art lane, queue item 24)
  ['.ge-grid', 'css/gemechoskin.css'], // Gem Echo's pads: a faceted gem in a gold bezel, dark and lit (css/gemechoskin.css, assets/gemecho/plates.webp; art lane, queue item 25)
  ['.lp-row', 'css/lockpickskin.css'], // Lockpick's three dials: a brass bezel round a satin-ebony drum, a knurled flange and an up-and-down cue (css/lockpickskin.css, assets/lockpick/dials.webp; art lane, queue item 26)
  ['.wg-grid', 'css/whackskin.css'], // Whack-a-Gem's holes: a rocky pit with a front lip the gem, crown or bomb rises from behind, and a rendered bomb (css/whackskin.css, assets/whack/; art lane, queue item 27)
  ['.hs-gauge', 'css/strikeskin.css'], // High Striker's gauge and marker: a glass tube in a brass frame with ticks, and a brass roller with a pink gem (css/strikeskin.css, assets/strike/; art lane, queue item 28)
  ['.gc-field', 'css/catchskin.css'], // Gem Catch's basket: a gold-rimmed wicker bowl (css/catchskin.css, assets/catch/basket.webp; art lane, queue item 29)
  ['.st-board', 'css/stackskin.css'], // Stack Tower's slabs: enamel slabs with a brass inlay, three colors by position, stretched as a border-image; tools/assets/stack-slab.py
  ['.pen-goal', 'css/penaltyskin.css'], // the Penalty Shootout goal and keeper: rendered net, frame and keeper (css/penaltyskin.css)
  ['.game:is(.slots, .slotsboost, .gem3d, .gem3dboost, .gemhd, .gemhdboost, .girls, .girlsboost, .vaultrush, .vaultboost, .triple, .tripleboost, .nudge, .nudgeboost, .wildtriple, .wildtripleboost, .bellbonus, .bellbonusboost, .stardouble, .stardoubleboost, .tworeel, .tworeelboost, .lucky5, .lucky5boost, .cherryscatter, .cherryscatterboost, .clusterpop, .clusterpopboost)', 'css/slotwin.css'],
];
const stagesLoaded = new Set();

const FACE_SEL = FACES.map((f) => f[0]).concat(WHOLE).join(',');
const BACK_SEL = BACKS.join(',');
const ANY_SEL = FACE_SEL + ',' + BACK_SEL;
const RANK = /^(10|[1-9AJQK])$/;
const SUIT = /^[♠♥♦♣]/;

let art = null; // the loaded drawing code
const pictures = new Map(); // 'K♥' or 'back', at a size -> a promise of an object URL
const SMALL = 220; // a card drawn narrower than this many device pixels takes the half-size picture

function load() {
  if (!art) art = Promise.all([import('./card-art.js'), needStyle('css/cardskin.css')]).then(([m]) => m);
  return art;
}

/** A picture's object URL: drawn once, at full size or half, and kept. */
function picture(key, small) {
  const id = key + (small ? '@s' : '');
  if (!pictures.has(id)) {
    pictures.set(id, load().then(async (m) => { if (key === 'back') await m.loadCardBack(); return m; }).then((m) => new Promise((resolve) => {
      let c = key === 'back' ? m.cardBackCanvas() : m.cardFaceCanvas(key.slice(0, -1), key.slice(-1));
      if (small) {
        const half = document.createElement('canvas');
        half.width = c.width / 2;
        half.height = c.height / 2;
        const g = half.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(c, 0, 0, half.width, half.height);
        c = half;
      }
      c.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null), 'image/webp', 0.92);
    })));
  }
  return pictures.get(id);
}

const smallAt = (el) => el.getBoundingClientRect().width * (window.devicePixelRatio || 1) < SMALL;

function dress(el, key, back) {
  // a game that rewrites className drops the skin's class, and one that rewrites the style attribute (Let It Ride) drops the picture: the same
  // card in the same place must be dressed again
  if (!key || (el.dataset.cs === key && el.classList.contains(back ? 'cs-back' : 'cs-on') && el.style.getPropertyValue(back ? '--cs-back' : '--cs-face'))) return;
  el.dataset.cs = key;
  picture(key, smallAt(el)).then((url) => {
    if (!url || el.dataset.cs !== key) return;
    el.style.setProperty(back ? '--cs-back' : '--cs-face', `url(${url})`);
    el.classList.remove(back ? 'cs-on' : 'cs-back'); // a card that turned over keeps only the side it shows
    el.classList.add(back ? 'cs-back' : 'cs-on');
  });
}

function keyOf(rank, suit) {
  const r = (rank || '').trim().toUpperCase() === 'T' ? '10' : (rank || '').trim().toUpperCase();
  const s = (suit || '').trim();
  return RANK.test(r) && SUIT.test(s) ? r + s[0] : null;
}

function scan(root) {
  if (!root || root.nodeType !== 1) return;
  for (const [sel, sheet] of STAGES) {
    if (!stagesLoaded.has(sheet) && (root.matches(sel) || root.querySelector(sel))) { stagesLoaded.add(sheet); needStyle(sheet); }
  }
  if (!diceStarted && (root.matches(DICE_SEL) || root.querySelector(DICE_SEL))) {
    diceStarted = true;
    import('./dice-skin.js').then((m) => m.startDiceSkin());
  }
  if (!glossStarted && (root.matches(GLOSS_SEL) || root.querySelector(GLOSS_SEL))) {
    glossStarted = true;
    import('./gloss-skin.js').then((m) => m.startGlossSkin());
  }
  if (!coinStarted && (root.matches(COIN_SEL) || root.querySelector(COIN_SEL))) {
    coinStarted = true;
    import('./coin-skin.js').then((m) => m.startCoinSkin());
  }
  if (!winStarted && (root.matches(WIN_SEL) || root.querySelector(WIN_SEL))) {
    winStarted = true;
    import('./win-cells.js').then((m) => m.startWinCells());
  }
  if (!symStarted && (root.matches(SYM_SEL) || root.querySelector(SYM_SEL))) {
    symStarted = true;
    import('./sym-skin.js').then((m) => m.startSymSkin());
  }
  const here = (sel) => (root.matches(sel) ? [root] : []).concat([...root.querySelectorAll(sel)]);
  for (const view of here('.crash-view')) import('./crash-skin.js').then((m) => m.dressRocket(view)); // the rocket on Crash's climb
  for (const [card, rk, st] of FACES) {
    for (const el of here(card)) {
      const r = el.querySelector(rk);
      const s = el.querySelector(st);
      if (r && s) dress(el, keyOf(r.textContent, s.textContent), false);
    }
  }
  for (const el of here(WHOLE.join(','))) {
    const m = (el.textContent || '').trim().match(/^(10|[2-9AJQK])([♠♥♦♣])/);
    if (m) dress(el, keyOf(m[1], m[2]), false);
    else if (el.matches(DOWN)) dress(el, 'back', true); // Let It Ride turns a card face down again between hands
    else if (el.classList.contains('cs-on')) { el.classList.remove('cs-on'); delete el.dataset.cs; }
  }
  for (const el of here(BACK_SEL)) dress(el, 'back', true);
}

export function startCardSkin() {
  if (typeof MutationObserver === 'undefined') return;
  const pending = new Set();
  let queued = false;
  const flush = () => {
    queued = false;
    const roots = [...pending];
    pending.clear();
    for (const r of roots) if (r.isConnected) scan(r);
  };
  const queue = (el) => {
    pending.add(el);
    if (!queued) { queued = true; requestAnimationFrame(flush); }
  };
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'childList') {
        for (const n of m.addedNodes) if (n.nodeType === 1) queue(n);
        // a card whose text was replaced (Let It Ride writes "K♥" into a card it already has; Card Pair writes into the card's two children)
        const card = m.target.nodeType === 1 && m.target.closest(FACE_SEL);
        if (card) queue(card);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
  queue(document.body);
}
