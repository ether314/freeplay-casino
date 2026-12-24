// The nine small slots', the dice games' and the table and card games' lobby pictures (art lane, 2026-12-14; the owner: "diversity is key"). Every one of them was drawn as the same purple burst with flat
// symbols behind it (Triple Seven and Nudge Reels were the same picture). Each world now has a cover of its own, composed by tools/assets/slot-covers.py:
// its rendered scene behind three of its own modeled symbols (Cluster Pop: its forged tiles). js/main.js gives each of these games `worldArt(world)` as its
// lobby `art` after the list is built, so no entry in the list changes. The picture is lazy: a shelf draws it when it scrolls near.
import { h } from './ui.js';

/** The world each small slot and its Boost wears (the same table as css/slotskin.css, tools/assets/slot-themes.py). */
export const WORLD_OF = {
  triple: 'vegas', tripleboost: 'vegas', nudge: 'neon', nudgeboost: 'neon', wildtriple: 'royal', wildtripleboost: 'royal',
  bellbonus: 'saloon', bellbonusboost: 'saloon', stardouble: 'cosmos', stardoubleboost: 'cosmos', tworeel: 'deepsea', tworeelboost: 'deepsea',
  lucky5: 'emerald', lucky5boost: 'emerald', cherryscatter: 'blossom', cherryscatterboost: 'blossom', clusterpop: 'forge', clusterpopboost: 'forge',
};

/** A lobby card's picture for a world: the cover fills the art box (cropped to fit), and a Boost's is a little warmer. */
export const worldArt = (world, boost = false) => () =>
  h('div', { 'aria-hidden': 'true', class: 'art art-world art-world-' + world + (boost ? ' art-boost' : '') },
    h('img', {
      src: `assets/slotscenes/cover-${world}.webp`, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false',
      style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;' + (boost ? 'filter:saturate(1.16) brightness(1.05);' : ''),
    }));

/** Gives each small slot's entry in the game list its world's picture. */
/** The dice games whose cards show a rendered cover (tools/assets/dice-covers.py: the rendered dice on a dish, a palette each); their Boosts wear the same one, a little warmer. */
export const DICE_COVERS = ['boostdice', 'craps', 'sicbo', 'chuckaluck', 'dice', 'twodice', 'bigdie', 'odddie', 'topdie', 'repeatroll', 'dicerace', 'diceclimb', 'dicehands', 'coupondice', 'diceduel',
  // 2026-12-15, tools/assets/dice-covers.py: the other games whose tiles draw dice
  'sumtoten', 'sixagain', 'sixsymbols', 'sixcount', 'doubles', 'lowdice', 'smalldoubles', 'nosix', 'sevenoreleven', 'dicerun', 'fourdice', 'rollingdie', 'rundice', 'mirrordice', 'sumedge', 'gapdice', 'spreaddice', 'dicedifference', 'diceorder',
  // 2026-12-15: fourteen games the lobby files under cards that deal dice
  'neighbour', 'hightotal', 'oddtotal', 'anypair', 'dicethirteen', 'samehalf', 'lowthree', 'facepick', 'twofaces', 'threefaces', 'fourfaces', 'fivefaces', 'pairingdice', 'luckypairs',
  // 2026-12-15: seven more dice games the lobby files under table
  'overunder', 'alldiff', 'allsame', 'bothbig', 'eitherbig', 'justonebig', 'loneone'];

/** The coin games whose cards show rendered coins (tools/assets/casino-coin.py, composed by tools/assets/coin-covers.py: gold = heads, cyan steel = tails, a sunburst and a felt dish, a palette each). */
export const COIN_COVERS = ['rollflip', 'coinpusher', 'coinstreak', 'headsrow', 'tripleheads', 'majoritycoins', 'doubleheads', 'mixedcoins', 'quadheads', 'pickcoin', 'headshigh', 'headsred', 'tailseven', 'coinmatch3', 'coinpattern', 'firsttail', 'cointowers'];

export const coinArt = (id, boost = false) => () =>
  h('div', { 'aria-hidden': 'true', class: 'art art-coin-cover art-coin-cover-' + id + (boost ? ' art-boost' : '') },
    h('img', {
      src: `assets/coins/cover-${id}.webp`, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false',
      style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;' + (boost ? 'filter:saturate(1.16) brightness(1.05);' : ''),
    }));

export const diceArt = (id, boost = false) => () =>
  h('div', { 'aria-hidden': 'true', class: 'art art-dice-cover art-dice-cover-' + id + (boost ? ' art-boost' : '') },
    h('img', {
      src: `assets/dice/cover-${id}.webp`, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false',
      style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;' + (boost ? 'filter:saturate(1.16) brightness(1.05);' : ''),
    }));

/** The table and card games whose cards show the game itself in play (Blackjack: tools/assets/blackjack-cover.cjs and .py; ten boards and felts, and Plinko, Crash, Mines and Keno played by script: tools/assets/table-covers.cjs and .py; six games that deal a row of cards: tools/assets/card-covers.cjs and .py);
 *  each Boost wears its game's picture, a little warmer. */
export const TABLE_COVERS = {
  blackjack: 'assets/blackjack/cover-blackjack.webp',
  baccarat: 'assets/tables/cover-baccarat.webp',
  dragontiger: 'assets/tables/cover-dragontiger.webp',
  hilo: 'assets/tables/cover-hilo.webp',
  threecard: 'assets/tables/cover-threecard.webp',
  roulette: 'assets/tables/cover-roulette.webp',
  reddog: 'assets/tables/cover-reddog.webp',
  fivecard: 'assets/tables/cover-fivecard.webp',
  acehunt: 'assets/tables/cover-acehunt.webp',
  samecolor: 'assets/tables/cover-samecolor.webp',
  suithunt: 'assets/tables/cover-suithunt.webp',
  letitride: 'assets/tables/cover-letitride.webp',
  bridgehands: 'assets/tables/cover-bridgehands.webp',
  plinko: 'assets/tables/cover-plinko.webp',
  crash: 'assets/tables/cover-crash.webp',
  mines: 'assets/tables/cover-mines.webp',
  keno: 'assets/tables/cover-keno.webp',
  wheel: 'assets/tables/cover-wheel.webp',
  // 2026-12-24, the three cards still drawn flat (tools/assets/game-covers.py): a tossed coin, a held royal flush, the twelve-sector wheel
  coinflip: 'assets/tables/cover-coinflip.webp',
  videopoker: 'assets/tables/cover-videopoker.webp',
  respinwheel: 'assets/tables/cover-respinwheel.webp',
  // 2026-12-15, tools/assets/card-hands.py: the card list's other games, each showing its rule's hand (the faces of js/card-art.js, drawn by tools/assets/card-faces.cjs)
  twin: 'assets/tables/cover-twin.webp',
  redfive: 'assets/tables/cover-redfive.webp',
  faces: 'assets/tables/cover-faces.webp',
  aces5: 'assets/tables/cover-aces5.webp',
  thirteen: 'assets/tables/cover-thirteen.webp',
  oddthree: 'assets/tables/cover-oddthree.webp',
  samesuit: 'assets/tables/cover-samesuit.webp',
  over14: 'assets/tables/cover-over14.webp',
  topcard: 'assets/tables/cover-topcard.webp',
  pairparity: 'assets/tables/cover-pairparity.webp',
  twinorsuit: 'assets/tables/cover-twinorsuit.webp',
  doubleace: 'assets/tables/cover-doubleace.webp',
  flushthree: 'assets/tables/cover-flushthree.webp',
  bothblack: 'assets/tables/cover-bothblack.webp',
  aceorking: 'assets/tables/cover-aceorking.webp',
  bothlow: 'assets/tables/cover-bothlow.webp',
  bothhigh: 'assets/tables/cover-bothhigh.webp',
  pickcard: 'assets/tables/cover-pickcard.webp',
  cardrun: 'assets/tables/cover-cardrun.webp',
  acefirst: 'assets/tables/cover-acefirst.webp',
  starpair: 'assets/tables/cover-starpair.webp',
  pickrank: 'assets/tables/cover-pickrank.webp',
  picksuit: 'assets/tables/cover-picksuit.webp',
  pickcolor: 'assets/tables/cover-pickcolor.webp',
  pairingup: 'assets/tables/cover-pairingup.webp',
  cardpair: 'assets/tables/cover-cardpair.webp',
  // the seven sin machines (no Boosts): the stage after one spin
  pride: 'assets/tables/cover-pride.webp',
  greed: 'assets/tables/cover-greed.webp',
  wrath: 'assets/tables/cover-wrath.webp',
  envy: 'assets/tables/cover-envy.webp',
  sloth: 'assets/tables/cover-sloth.webp',
  gluttony: 'assets/tables/cover-gluttony.webp',
  lust: 'assets/tables/cover-lust.webp',
};

// 2026-12-15, tools/assets/puzzle-covers.cjs and .py: the 65 puzzle games, each showing its own board in play on a sunburst of its own color
for (const id of [
  'newhigh', 'ladder', 'pickthree', 'switchgrid', 'geartrain', 'cheapestroute', 'symmetrygrid', 'mirrormaze', 'tidepools', 'roombooking', 'mapcolors', 'hailstone', 'treeheight',
  'stacksort', 'heapswaps', 'linkup', 'towermoves', 'pancakesort', 'nimheaps', 'slidepuzzle', 'latincheck', 'roundrobin', 'codebreaker', 'magicsquare', 'mirrorrun', 'ladderclimb',
  'chainreact', 'waterjugs', 'stablematch', 'parkinglot', 'longestclimb', 'ropeknots', 'lanternrow', 'elevatorstops', 'tilespiral', 'dominolinks', 'seatingchart', 'weighingscale', 'beadstring',
  'tightrope', 'tugofwar', 'hatcheck', 'oddone', 'ladderrungs', 'mailboxmix', 'lowdrop', 'evenoddsplit', 'secondhigh', 'bracket', 'balancebeam', 'cyclecount', 'tangle',
  'zigzag', 'compasspick', 'colorruns', 'orbitmatch', 'multiplierduo', 'ringecho', 'dominochain', 'exactlytwo', 'vaultkey', 'longestrun', 'doublepick', 'triplepick', 'threecolor',
  // the last 28 (2026-12-15): photographed boards, three card hands and four drawn pictures
  'twobag', 'scratch', 'bingo', 'marbles', 'penalty', 'gemswap', 'pachinko', 'pickbox', 'rising', 'plus3', 'luckyseven', 'rps', 'edgewalk', 'subsetsum', 'dialspread', 'gapfill', 'walk',
  'echo', 'strike', 'lockpick', 'dig', 'bitflip', 'tileflip',
  'fantan', 'andarbahar', 'shutbox', 'yacht', // 2026-12-23: the four table games whose tiles were still flat drawings
]) TABLE_COVERS[id] = `assets/tables/cover-${id}.webp`;

// 2026-12-22, tools/assets/game-covers.py: the games that showed a flat icon, each one's idea built as real objects and photographed in Blender
for (const id of [
  'latticewalk', 'urndraw', 'ropeslides', 'threedoors', 'tilematch', 'fourdoors', 'treasuredig', 'hotcold', 'balloonpump', 'pairflip', 'dialwindow', 'bucketpick',
  'bracketpick', 'trackpick', 'hintshop', 'nextcard', 'presswin', 'twinwheels', 'scratchsix', 'combolock', 'dartaim', 'frogpond', 'sealedbid', 'lottery',
  'horses', 'gemstack', 'gembreaker', 'reaction', 'catch', 'stack', 'whack', 'memory',   // the race and the free-play games
]) TABLE_COVERS[id] = `assets/tables/cover-${id}.webp`;

export const tableArt = (id, boost = false) => () =>
  h('div', { 'aria-hidden': 'true', class: 'art art-table-cover art-table-cover-' + id + (boost ? ' art-boost' : '') },
    h('img', {
      src: TABLE_COVERS[id], alt: '', loading: 'lazy', decoding: 'async', draggable: 'false',
      style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;' + (boost ? 'filter:saturate(1.16) brightness(1.05);' : ''),
    }));

export function dressLobbyCards(games) {
  for (const g of games) {
    const world = WORLD_OF[g.id];
    if (world) { g.art = worldArt(world, /boost$/.test(g.id)); continue; }
    const base = g.id.replace(/boost$/, '');
    if (TABLE_COVERS[base]) { g.art = tableArt(base, base !== g.id); continue; }
    if (DICE_COVERS.includes(base)) g.art = diceArt(base, base !== g.id);
    else if (COIN_COVERS.includes(base)) g.art = coinArt(base, base !== g.id);
  }
  return games;
}
