// Exact check of Ropes and Slides: enumerates all 6^2 = 36 rolls of two dice, moves a token from square 0 by the first die and then the second (stopping at square 12 at most, with the ropes 3 to 8 and 5 to
// 10 and the slides 7 to 2 and 11 to 4 applied after each move) and adds up what the final square pays. Independent check, without using the game's move function: a dynamic program over the distribution of
// the token's square, written out here with its own copy of the board, gives the number of rolls ending on each square: 2: 5, 4: 5, 6: 3, 8: 5, 9: 3, 10: 6, 12: 9. The counts add up to 36, and the lit dice are
// both. The rule and the pays come from js/games/ropeslides-math.js, the code the game runs.
import { ROLLS, HANDS, SQUARES, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, handOf, finalOf, rollOf, scoringAt, returnFor, route } from '../js/games/ropeslides-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true, routeOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  count[handOf(d)]++;
  if (scoringAt(d).join() !== '0,1') litOk = false;
  const { first, second } = route(d);
  if (second.to !== finalOf(d) || first.landed > 12 || second.landed > 12) routeOk = false;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
// the board, written out again here
const jump = new Array(13).fill(null).map((_, i) => i);
jump[3] = 8; jump[5] = 10; jump[7] = 2; jump[11] = 4;
let dist = new Array(13).fill(0n); dist[0] = 1n;
for (let step = 0; step < 2; step++) {
  const next = new Array(13).fill(0n);
  for (let sq = 0; sq <= 12; sq++) if (dist[sq] > 0n) for (let die = 1; die <= 6; die++) next[jump[Math.min(12, sq + die)]] += dist[sq];
  dist = next;
}
const dpOk = SQUARES.every((sq, k) => dist[sq] === BigInt(COUNTS[k])) && dist.reduce((a, b) => a + b, 0n) === 36n && dist.every((w, sq) => w === 0n || SQUARES.includes(sq));
const okCount = n === ROLLS && count.every((c, k) => c === COUNTS[k]) && dpOk && litOk && routeOk;
console.log(`rolls: ${n}; by final square (${SQUARES.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the independent dynamic program over the board; no other square can be final' : 'MISMATCH'})`);
console.log(`Ropes and Slides return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Ropes and Slides Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Ropes and Slides Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Ropes and Slides Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== n * 96 || boostBack !== n * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
