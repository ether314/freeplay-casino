// Exact check of Orbit Match: enumerates all 4^6 x 4^6 = 16,777,216 equally likely pairs of rings and adds up what each pays (about 4 seconds).
// The rule and the pays come from js/games/orbitmatch-math.js, the code the game runs.
import { SYMBOLS, SLOTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, best, ringFromNumber } from '../js/games/orbitmatch-math.js';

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
// the Wild tables return exactly what the Calm tables do (the same sum over all pairs, in hundredths of a stake unit)
const sumOf = (pays) => count.reduce((s, c, k) => s + c * Math.round(100 * pays[k]), 0);
console.log(`Orbit Match Wild return: ${(ret(WILD_PAYS) * 100).toFixed(4)}%  (pays ${WILD_PAYS.join(', ')})`);
console.log(`Orbit Match Boost Wild return: ${(ret(BOOST_WILD_PAYS) * 100).toFixed(4)}%  (pays ${BOOST_WILD_PAYS.join(', ')})`);
if (sumOf(WILD_PAYS) !== sumOf(PAYS) || sumOf(BOOST_WILD_PAYS) !== sumOf(BOOST_PAYS)) { console.log('FAIL: a Wild table does not match its Calm table'); process.exit(1); }
console.log('Wild tables sum exactly to the Calm tables: ok');
