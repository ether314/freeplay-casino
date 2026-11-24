// Exact check of Horse Race and Horse Race Boost: each of the six horses is equally likely to win (1/6), so for every horse you
// could back the return is the chance times the multiple returned on a win. The rule and multiples come from js/games/horses-math.js.
// Run: node tools/simulate-horses.mjs
import { HORSES, MULTIPLE, BOOST_MULTIPLE, returnFor } from '../js/games/horses-math.js';

const STAKE = 100; // units, so payouts are whole cents
let base = 0;
let boost = 0;
for (let pick = 0; pick < HORSES; pick++)
  for (let winner = 0; winner < HORSES; winner++) {
    base += returnFor(STAKE, MULTIPLE) * (pick === winner ? 1 : 0);
    boost += returnFor(STAKE, BOOST_MULTIPLE) * (pick === winner ? 1 : 0);
  }
const bets = HORSES * HORSES;
console.log(`Horse Race return: ${((base / bets / STAKE) * 100).toFixed(4)}%  (exact: 1/${HORSES} × ${MULTIPLE.toFixed(2)})`);
console.log(`Horse Race Boost return: ${((boost / bets / STAKE) * 100).toFixed(4)}%  (exact: 1/${HORSES} × ${BOOST_MULTIPLE.toFixed(2)})`);
