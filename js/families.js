// The game families: one registry that says which family every game route belongs to. css/families.css gives each family its
// own colour tokens, lettering accent and table backdrop, inside the game's own dark parts only (the parts js/theme.js marks
// with data-isle). The lobby, header, footer, dialogs and the shared light controls keep the tokens of css/theme.css.
// A route is listed once, by its base id: "<id>boost" is in the family of <id>. tools/playtest/families-check.cjs fails on a
// lobby route with no family and on an id listed here that is not a route.

const LIST = {
  cards: `acefirst acehunt aceorking aces5 andarbahar baccarat blackjack bothblack bothhigh bothlow bridgehands cardpair cardrun doubleace
    dragontiger faces fivecard flushthree hilo letitride luckyseven multiplierduo nextcard oddthree over14 packrip pairparity pickcard
    pickcolor pickrank picksuit plus3 reddog redfive rising samecolor samesuit sealedbid suithunt thirteen threecard threecolor topcard
    twin twinorsuit videopoker`,
  dice: `alldiff allsame anypair bigdie boostdice bothbig chuckaluck coinflip coinmatch3 coinpattern coinstreak coupondice craps dice
    dicedifference diceclimb diceduel dicehands diceorder dicerace dicerun dicethirteen doubleheads doublepick doubles edgewalk eitherbig
    evenoddsplit exactlytwo facepick firsttail fivefaces fourdice fourfaces gapdice headshigh headsred headsrow hightotal hintshop
    justonebig ladderrungs loneone longestrun lowdice lowdrop lowthree luckypairs majoritycoins mirrordice mixedcoins neighbour newhigh
    nosix odddie oddone oddtotal overunder pairingdice pickcoin presswin quadheads repeatroll rollflip rollingdie ropeslides rps rundice
    samehalf secondhigh sevenoreleven shutbox sicbo sixagain sixcount sixsymbols smalldoubles spreaddice sumedge sumtoten tailseven
    threefaces tightrope topdie triplepick tripleheads tugofwar twodice twofaces walk yacht`,
  wheels: `combolock compasspick dartaim dialspread dialwindow orbitmatch respinwheel ringecho roulette trackpick twinwheels wheel`,
  slots: `bellbonus cherryscatter clusterpop envy gem3d gemhd girls gluttony greed gumdropfalls lucky5 lust nudge pride scratch scratchsix
    slots sloth stardouble triple tworeel vaultboost vaultrush wildtriple wrath`,
  arcade: `balloonpump bingo bracketpick bucketpick catch coinpusher crash dig echo fourdoors frogpond gembreaker gemstack gemswap horses
    ladder lockpick lottery marbles memory mines pachinko penalty pickbox plinko reaction stack strike threedoors treasuredig vaultkey
    whack`,
  numbers: `balancebeam beadstring bitflip bracket chainreact cheapestroute codebreaker cointowers colorruns cyclecount dominochain
    dominolinks elevatorstops fantan gapfill geartrain hailstone hatcheck heapswaps hotcold keno ladderclimb lanternrow latincheck latticewalk
    linkup longestclimb magicsquare mailboxmix mapcolors mirrormaze mirrorrun nimheaps pairflip pairingup pancakesort parkinglot
    pickthree roombooking ropeknots roundrobin seatingchart slidepuzzle stablematch stacksort starpair subsetsum switchgrid symmetrygrid tangle
    tidepools tileflip tilematch tilespiral towermoves treeheight twobag urndraw waterjugs weighingscale zigzag`,
};

export const FAMILIES = Object.fromEntries(Object.entries(LIST).map(([family, ids]) => [family, ids.trim().split(/\s+/)]));

const BY_ID = new Map(Object.entries(FAMILIES).flatMap(([family, ids]) => ids.map((id) => [id, family])));

/** The family of a route id, or null for the lobby and the other pages. */
export const familyOf = (id) => BY_ID.get(id) || (id.endsWith('boost') && BY_ID.get(id.slice(0, -5))) || null;

// The arcade family's own pieces on the canvas games (Plinko, Coin Pusher, Pachinko, Gem Breaker): a token and a pellet, drawn in place of
// the game's picture only while the open route is in the arcade family. A piece keeps the game's picture until the family's has loaded.
const FAMILY_PICTURES = { arcade: { token: 'assets/family/arcade-token.webp', pellet: 'assets/family/arcade-pellet.webp' } };
const pictures = new Map();
const routeId = () => (typeof location === 'undefined' ? '' : location.hash.replace(/^#\//, ''));
const loaded = (img) => !!img && img.complete && img.naturalWidth > 0;

/** The family picture ('token' or 'pellet') as an Image on the arcade route, loading from its first call; null on any other route. */
export function familyImage(name) {
  if (familyOf(routeId()) !== 'arcade') return null;
  const url = FAMILY_PICTURES.arcade[name];
  if (!url) return null;
  if (!pictures.has(url)) pictures.set(url, Object.assign(new Image(), { src: url }));
  return pictures.get(url);
}

/** The loaded family picture for the open route, or null until it has loaded (and on any route outside the arcade family). */
export function familyPicture(name) {
  const img = familyImage(name);
  return loaded(img) ? img : null;
}

/** The url a game draws with: the family's picture once it is on this route and loaded, otherwise the game's own `fallback` url. */
export function pieceUrl(name, fallback) {
  return loaded(familyImage(name)) ? FAMILY_PICTURES.arcade[name] : fallback;
}
