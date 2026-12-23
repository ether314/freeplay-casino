#!/usr/bin/env bash
# Runs the playtest of every game the games lane added on 2026-12-08 (Pack Rip, Cluster Pop, Domino Chain, Ring Echo, Multiplier Duo, Tile Flip, Orbit Match,
# Color Runs, Compass Pick, Gap Fill, Zigzag, Tangle, Cycle Count, Balance Beam, Bracket, Dial Spread, Switch Grid), four at a time, and prints one line each.
# Each playtest plays the real screen (and its Boost), and checks that the wallet moves by exactly what the game's own math pays.
# Usage: bash tools/playtest/new-games.sh          (run from the repo root; needs Playwright with Chromium; about three minutes; exits 1 if any playtest fails)
set -u
cd "$(dirname "$0")/../.."
GAMES="packrip clusterpop dominochain ringecho multiplierduo tileflip orbitmatch colorruns compasspick gapfill zigzag tangle cyclecount balancebeam bracket dialspread switchgrid geartrain cheapestroute symmetrygrid mirrormaze tidepools roombooking mapcolors hailstone treeheight stacksort heapswaps linkup towermoves pancakesort nimheaps slidepuzzle latincheck roundrobin codebreaker magicsquare subsetsum pairingup mirrorrun ladderclimb chainreact waterjugs bitflip stablematch parkinglot longestclimb cointowers bridgehands ropeknots lanternrow elevatorstops tilespiral dominolinks seatingchart weighingscale beadstring tightrope rollingdie tugofwar hatcheck dicehands oddone coupondice ladderrungs mailboxmix pairingdice lowdrop rundice mirrordice sumedge gapdice spreaddice evenoddsplit secondhigh dicedifference headsrow cardpair luckypairs diceorder latticewalk urndraw ropeslides threedoors tilematch fourdoors treasuredig hotcold balloonpump pairflip dialwindow bucketpick bracketpick trackpick hintshop nextcard presswin twinwheels scratchsix combolock dartaim frogpond sealedbid respinwheel videopoker andarbahar fantan shutbox yacht"
OUT="$(mktemp -d)"
run() {
  g="$1"; out="$2"
  if timeout 280 node "tools/playtest/$g.cjs" "$out/shots-$g" > "$out/$g.log" 2>&1; then echo "PASS  $g"; else echo "FAIL  $g  (see $out/$g.log)"; tail -3 "$out/$g.log"; fi
}
export -f run
printf '%s\n' $GAMES | xargs -P 4 -I{} bash -c 'run {} "'"$OUT"'"' | tee "$OUT/summary.txt"
if grep -q '^FAIL' "$OUT/summary.txt"; then echo "some playtests failed"; exit 1; fi
echo "all $(printf '%s\n' $GAMES | wc -l) playtests passed"
