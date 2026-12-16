// Exact check of Twin Wheels: for each of the six bets on the menu and each of the 12 equally likely outcomes (a red wheel of 3 sectors, a blue wheel of 4), adds up what the bet pays. Every bet must return exactly 96.0000%
// (Boost 102.0000%). Independent checks, without the game's helpers: (1) each bet's winning outcomes are counted again below from the bet written out as a plain rule over red 1 to 3 and blue 1 to 4, and must be
// 1, 3, 3, 4, 6, 6; (2) pay x wins = 11.52 (Boost 12.24) for every bet, an exact hundredth. The rule and the pays come from js/games/twinwheels-math.js, the code the game runs.
import { OUTCOMES, BETS, COUNTS, PAYS, BOOST_PAYS, wheelsOf, returnFor } from '../js/games/twinwheels-math.js';

const rules = [
  (r, b) => r === 3 && b === 4,
  (r, b) => r === b,
  (r, b) => r + b === 5,
  (r) => r === 3,
  (r, b) => b === 2 || b === 4,
  (r, b) => (r + b) % 2 === 1,
];
let ok = true;
const rows = [];
for (let bet = 0; bet < BETS.length; bet++) {
  let own = 0, wins = 0, calm = 0, boost = 0;
  for (let r = 1; r <= 3; r++) for (let b = 1; b <= 4; b++) if (rules[bet](r, b)) own++;
  for (let n = 0; n < OUTCOMES; n++) {
    const w = wheelsOf(n);
    if (w.red < 1 || w.red > 3 || w.blue < 1 || w.blue > 4) ok = false;
    const c = returnFor(100, n, bet, PAYS), bo = returnFor(100, n, bet, BOOST_PAYS);
    if (c) wins++;
    calm += c; boost += bo;
  }
  if (own !== COUNTS[bet] || wins !== COUNTS[bet]) ok = false;
  if (Math.round(PAYS[bet] * own * 100) !== 1152 || Math.round(BOOST_PAYS[bet] * own * 100) !== 1224) ok = false;
  if (calm !== OUTCOMES * 96 || boost !== OUTCOMES * 102) ok = false;
  rows.push(`${BETS[bet].name}: wins ${wins} of 12; return ${(calm / 12).toFixed(4)}%, Boost ${(boost / 12).toFixed(4)}% (pays ${PAYS[bet]}x, ${BOOST_PAYS[bet]}x)`);
}
console.log(`six bets over 12 outcomes: ${ok ? 'each returns 96.0000% (Boost 102.0000%); pay x wins = 11.52 (Boost 12.24)' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
