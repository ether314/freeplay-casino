// Exact check of Press Your Win: for each choice after a head (take, press with a coin, press with a die) and each of the 12 equally likely outcomes (a coin, then a six-face roll), adds up what the choice pays.
// A tail loses whatever the choice, so a choice is judged over all 12 outcomes. Every choice must return exactly 96.0000% (Boost 102.0000%). Independent checks, without the game's helpers: (1) the winning outcomes are counted again below
// by loops: take wins in 6 of 12, the coin press in 3 of 12 (1/2 x 1/2) and the die press in 1 of 12 (1/2 x 1/6); (2) pay x wins = 11.52 (Boost 12.24) for all three, exact hundredths.
// The rule and the pays come from js/games/presswin-math.js, the code the game runs.
import { OUTCOMES, PAYS, BOOST_PAYS, returnFor } from '../js/games/presswin-math.js';

let ok = true;
const rows = [];
const expectWins = [6, 3, 1];
for (let choice = 0; choice < 3; choice++) {
  let wins = 0, calm = 0, boost = 0;
  for (let coin = 0; coin < 2; coin++) for (let roll = 0; roll < 6; roll++) {
    const n = coin + 2 * roll;
    const w = coin === 1 && (choice === 0 || (choice === 1 && roll % 2 === 0) || (choice === 2 && roll === 0));
    if (w) wins++;
    calm += returnFor(100, n, choice, PAYS);
    boost += returnFor(100, n, choice, BOOST_PAYS);
  }
  if (wins !== expectWins[choice]) ok = false;
  if (Math.round(PAYS[choice] * wins * 100) !== 1152 || Math.round(BOOST_PAYS[choice] * wins * 100) !== 1224) ok = false;
  if (calm !== OUTCOMES * 96 || boost !== OUTCOMES * 102) ok = false;
  rows.push(`${['take it', 'press with a coin', 'press with a die'][choice]}: wins ${wins} of 12; return ${(calm / 12).toFixed(4)}%, Boost ${(boost / 12).toFixed(4)}% (pays ${PAYS[choice]}x, ${BOOST_PAYS[choice]}x)`);
}
console.log(`three choices over 12 outcomes: ${ok ? 'each returns 96.0000% (Boost 102.0000%); pay x wins = 11.52 (Boost 12.24)' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
