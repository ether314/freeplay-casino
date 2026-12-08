// Exact check of Orbit Match: enumerates all 4^6 x 4^6 = 16,777,216 equally likely pairs of rings and adds up what each pays (about 4 seconds).
// The rule and the pays come from js/games/orbitmatch-math.js, the code the game runs.
import { SYMBOLS, SLOTS, PAYS, BOOST_PAYS, best, ringFromNumber } from '../js/games/orbitmatch-math.js';

const T = SYMBOLS ** SLOTS;
const rings = Array.from({ length: T }, (_, n) => ringFromNumber(n));
const count = Array(SLOTS + 1).fill(0);
for (let o = 0; o < T; o++) for (let n = 0; n < T; n++) count[best(rings[o], rings[n]).score]++;
const total = T * T;
const ret = (pays) => count.reduce((s, c, k) => s + c * Math.round(100 * pays[k]), 0) / 100 / total; // a stake of 100 units, cents rounded as the game pays
console.log(`ring pairs: ${total}; best score 0..6: ${count.join(', ')} (${count.map((c) => ((c / total) * 100).toFixed(3) + '%').join(', ')})`);
console.log(`Orbit Match return: ${(ret(PAYS) * 100).toFixed(4)}%  (exact over all ${total} pairs; pays ${PAYS.join(', ')})`);
console.log(`Orbit Match Boost return: ${(ret(BOOST_PAYS) * 100).toFixed(4)}%  (exact; a score of 6 pays ${BOOST_PAYS[6]}x)`);
console.log(`a score of 6: 1 pair in ${Math.round(total / count[6])}`);
