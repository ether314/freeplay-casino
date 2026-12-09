// Exact check of Bracket: (1) enumerates the 8 x 7 = 56 equally likely pairs of slots for seeds 1 and 2 and adds up what each pays; (2) cross-checks over all
// 8! = 40,320 draws of the eight seeds into the eight slots. The rule and the pays come from js/games/bracket-math.js, the code the game runs.
import { PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, meetRound, strongestMeet, returnFor } from '../js/games/bracket-math.js';

const count = { 1: 0, 2: 0, 3: 0 };
let pairs = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
  if (a === b) continue;
  pairs++;
  const r = meetRound(a, b);
  count[r]++;
  back += Math.round(100 * PAYS[r]);
  boostBack += Math.round(100 * BOOST_PAYS[r]);
  wildBack += Math.round(100 * WILD_PAYS[r]);
  boostWildBack += Math.round(100 * BOOST_WILD_PAYS[r]);
}
console.log(`slot pairs for seeds 1 and 2: ${pairs}; meet in round 1: ${count[1]}, round 2: ${count[2]}, final: ${count[3]} (pays ${PAYS[1]}, ${PAYS[2]}, ${PAYS[3]})`);
console.log(`Bracket return: ${((back / 100 / pairs) * 100).toFixed(4)}%  (exact over all ${pairs} pairs)`);
console.log(`Bracket Boost return: ${((boostBack / 100 / pairs) * 100).toFixed(4)}%  (exact; a round-1 meeting pays ${BOOST_PAYS[1]}x)`);
// cross-check over every order of the eight seeds
let orders = 0, back2 = 0;
const a = [1, 2, 3, 4, 5, 6, 7, 8];
(function go(k) {
  if (k === 8) { orders++; back2 += returnFor(100, a); return; }
  for (let i = k; i < 8; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; }
})(0);
const ok = orders === 40320 && Math.abs(back2 / 100 / orders - back / 100 / pairs) < 1e-9;
console.log(`orders: ${orders}; return over all of them: ${((back2 / 100 / orders) * 100).toFixed(4)}%  ${ok ? 'ok, the same as above' : 'MISMATCH'}`);
if (!ok) process.exit(1);
console.log(`Bracket Wild return: ${((wildBack / 100 / pairs) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS[1]}, ${WILD_PAYS[2]}, ${WILD_PAYS[3]})`);
console.log(`Bracket Boost Wild return: ${((boostWildBack / 100 / pairs) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS[1]}, ${BOOST_WILD_PAYS[2]}, ${BOOST_WILD_PAYS[3]})`);
if (wildBack !== back || boostWildBack !== boostBack) process.exit(1);
