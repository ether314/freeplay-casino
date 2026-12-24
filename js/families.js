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
