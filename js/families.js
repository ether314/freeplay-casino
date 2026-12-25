// The game families: one registry that says which family every game route belongs to. css/families.css gives each family its
// own colour tokens, lettering accent and table backdrop, inside the game's own dark parts only (the parts js/theme.js marks
// with data-isle). The lobby, header, footer, dialogs and the shared light controls keep the tokens of css/theme.css.
// A route is listed once, by its base id: "<id>boost" is in the family of <id>. tools/playtest/families-check.cjs fails on a
// lobby route with no family and on an id listed here that is not a route. Each list is in lobby order: the seats beside the
// tables take turns down it (js/cast.js).

const LIST = {
  cards: `blackjack letitride hilo dragontiger baccarat threecard fivecard reddog samecolor acehunt suithunt rising bridgehands cardpair nextcard
    sealedbid videopoker andarbahar multiplierduo packrip twin redfive faces aces5 thirteen oddthree samesuit over14 topcard pairparity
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
