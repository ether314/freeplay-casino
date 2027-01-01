// The game families: one registry that says which family every game route belongs to. css/families.css gives each family its
// own colour tokens, lettering accent and table backdrop, inside the game's own dark parts only (the parts js/theme.js marks
// with data-isle). The lobby, header, footer, dialogs and the shared light controls keep the tokens of css/theme.css.
// A route is listed once, by its base id: "<id>boost" is in the family of <id>. tools/playtest/families-check.cjs fails on a
// lobby route with no family and on an id listed here that is not a route. Each list is in lobby order: the seats beside the
// tables take turns down it (js/cast.js).

const LIST = {
  cards: `blackjack letitride hilo dragontiger baccarat threecard fivecard reddog samecolor acehunt suithunt rising bridgehands cardpair nextcard
    sealedbid videopoker deuceswildboost andarbahar multiplierduo packrip twin redfive faces aces5 thirteen oddthree samesuit over14 topcard pairparity
    luckyseven twinorsuit doubleace flushthree bothblack pickcard aceorking bothlow bothhigh cardrun acefirst pickrank picksuit pickcolor
    plus3 threecolor`,
  dice: `diceclimb sumtoten dicerace newhigh rollflip sixagain edgewalk dice boostdice coinflip chuckaluck sicbo repeatroll topdie craps twodice
    sixsymbols overunder sixcount coinstreak diceduel doubles tightrope rollingdie tugofwar dicehands oddone coupondice ladderrungs
    pairingdice lowdrop rundice mirrordice sumedge gapdice spreaddice evenoddsplit secondhigh dicedifference headsrow luckypairs diceorder
    ropeslides hintshop presswin shutbox yacht neighbour alldiff hightotal lowdice oddtotal tripleheads majoritycoins doubleheads bigdie
    odddie bothbig eitherbig justonebig mixedcoins loneone anypair allsame quadheads smalldoubles nosix dicethirteen pickcoin facepick
    twofaces threefaces fourfaces fivefaces headshigh headsred tailseven sevenoreleven samehalf coinmatch3 exactlytwo lowthree dicerun
    fourdice longestrun doublepick triplepick rps firsttail coinpattern walk`,
  wheels: `roulette dialwindow trackpick twinwheels combolock dartaim respinwheel dialspread compasspick orbitmatch ringecho wheel`,
  slots: `slots gem3d vaultrush gumdropfalls vaultboost girls gemhd scratch triple lucky5 nudge wildtriple bellbonus stardouble scratchsix
    clusterpop tworeel cherryscatter envy gluttony greed lust pride sloth wrath`,
  arcade: `crash plinko mines horses gemstack gembreaker bingo marbles lottery penalty gemswap pachinko coinpusher pickbox ladder threedoors
    fourdoors treasuredig balloonpump bucketpick bracketpick frogpond vaultkey whack stack reaction catch echo strike lockpick dig memory`,
  numbers: `twobag keno pickthree switchgrid geartrain cheapestroute symmetrygrid mirrormaze tidepools roombooking mapcolors hailstone treeheight
    stacksort heapswaps linkup towermoves pancakesort nimheaps slidepuzzle latincheck roundrobin codebreaker magicsquare subsetsum pairingup
    mirrorrun ladderclimb chainreact waterjugs bitflip stablematch parkinglot longestclimb cointowers ropeknots lanternrow elevatorstops
    tilespiral dominolinks seatingchart weighingscale beadstring hatcheck mailboxmix latticewalk urndraw tilematch hotcold pairflip fantan
    bracket balancebeam cyclecount tangle zigzag gapfill colorruns tileflip dominochain starpair`,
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
