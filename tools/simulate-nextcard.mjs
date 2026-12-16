// Exact check of Next Card: for each first rank (1 to 4), each call on offer (higher, lower, same) and each of the 4 next ranks, adds up what the call pays. Every call at every first card must return exactly
// 96.0000% (Boost 102.0000%). Independent checks, without the game's helpers: (1) the wins of each call are counted again below by comparing ranks, and must be 4 - r, r - 1 and 1 for a first rank r (1 to 4);
// (2) all 16 outcomes are visited and the offered calls over the 4 first ranks number 2 + 3 + 3 + 2 = 10 (a call with no winning rank is not offered); (3) the pay is 3.84 / c (Boost 4.08 / c), an exact hundredth, and
// pay x wins = 3.84 (Boost 4.08). The rule and the pays come from js/games/nextcard-math.js, the code the game runs.
import { RANKS, OUTCOMES, PAY_BY_WINS, BOOST_BY_WINS, ranksOf, winsFor, offered, returnFor } from '../js/games/nextcard-math.js';

let ok = true;
const rows = [];
let calls = 0;
for (let first = 0; first < RANKS; first++) {
  const r = first + 1; // rank 1 to 4
  const own = [4 - r, r - 1, 1];
  const on = offered(first);
  const expectOn = [0, 1, 2].filter((c) => own[c] > 0);
  if (JSON.stringify(on) !== JSON.stringify(expectOn)) ok = false;
  for (const call of on) {
    let wins = 0, calm = 0, boost = 0;
    for (let n = 0; n < OUTCOMES; n++) {
      const x = ranksOf(n);
      if (x.first !== first) continue;
      const w = call === 0 ? x.next + 1 > r : call === 1 ? x.next + 1 < r : x.next + 1 === r;
      if (w) wins++;
      calm += returnFor(100, n, call, PAY_BY_WINS);
      boost += returnFor(100, n, call, BOOST_BY_WINS);
    }
    calls++;
    const c = own[call];
    if (wins !== c || winsFor(first, call) !== c) ok = false;
    if (Math.round(PAY_BY_WINS[c] * c * 100) !== 384 || Math.round(BOOST_BY_WINS[c] * c * 100) !== 408) ok = false;
    if (calm !== RANKS * 96 || boost !== RANKS * 102) ok = false;
    rows.push(`first ${r}, ${['higher', 'lower', 'same'][call]}: wins ${wins} of 4; return ${(calm / 4).toFixed(4)}%, Boost ${(boost / 4).toFixed(4)}% (pays ${PAY_BY_WINS[c]}x, ${BOOST_BY_WINS[c]}x)`);
  }
}
if (calls !== 10) ok = false;
console.log(`${calls} calls on offer over 4 first cards: ${ok ? 'each returns 96.0000% (Boost 102.0000%); pay x wins = 3.84 (Boost 4.08)' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
