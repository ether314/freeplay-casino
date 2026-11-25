// Exact check of Nudge Reels: enumerates all 20 × 20 × 20 = 8,000 reel stops.
// The strips, paytables and nudge rule come from js/games/nudge-math.js, the same code the game runs.
import { STOPS, PAY, PAIR, BOOST_PAY, BOOST_PAIR, resolve, returnFor, rtpFor } from '../js/games/nudge-math.js';

const n = STOPS ** 3;
const kinds = { three: 0, nudge: 0, pair: 0, none: 0 };
for (let i = 0; i < STOPS; i++)
  for (let j = 0; j < STOPS; j++)
    for (let k = 0; k < STOPS; k++) kinds[resolve([i, j, k]).kind]++;

console.log(`reel stops: ${n} (${STOPS} per reel)`);
console.log(`three of a kind: ${kinds.three}, nudged to three: ${kinds.nudge}, pair with no nudge: ${kinds.pair}, nothing: ${kinds.none}`);
console.log(`Nudge Reels return: ${(rtpFor(PAY, PAIR) * 100).toFixed(4)}%`);
console.log(`Nudge Reels Boost return: ${(rtpFor(BOOST_PAY, BOOST_PAIR) * 100).toFixed(4)}%  (player-favored paytable, same strips and rule)`);
// Spot-check the stake rounding on a whole-unit stake (one unit = the bet unit).
console.log(`check: a three of sevens on a stake of 100 returns ${returnFor(100, [0, 0, 0], PAY, PAIR)}`);
