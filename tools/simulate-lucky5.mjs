// Exact check of Lucky Five: enumerates every reel-stop combination (20^5 = 3,200,000) across three paylines.
// The strips, paytable and line rule come from js/games/lucky5-math.js, the same code the game runs.
// Return = total paid across three lines ÷ total wagered (three bets). Each line pays its own bet back plus profit.
import { STOPS, REELS, linePay, lines, BOOST_PAY } from '../js/games/lucky5-math.js';

const n = STOPS ** REELS;
function rtpFor(pay) {
  let total = 0;
  for (let a = 0; a < STOPS; a++) for (let b = 0; b < STOPS; b++) for (let c = 0; c < STOPS; c++) for (let d = 0; d < STOPS; d++) for (let e = 0; e < STOPS; e++)
    for (const line of lines([a, b, c, d, e])) { const p = linePay(line, pay); if (p > 0) total += p + 1; }
  return total / (n * 3);
}
let paid = 0; // sum over lines of (profit + 1) for winning lines, in units of one bet per line
const stops = [0, 0, 0, 0, 0];
const t0 = Date.now();
for (let a = 0; a < STOPS; a++)
  for (let b = 0; b < STOPS; b++)
    for (let c = 0; c < STOPS; c++)
      for (let d = 0; d < STOPS; d++)
        for (let e = 0; e < STOPS; e++) {
          const s = [a, b, c, d, e];
          for (const line of lines(s)) {
            const p = linePay(line);
            if (p > 0) paid += p + 1;
          }
        }
const wagered = n * 3;
console.log(`reel stops: ${n.toLocaleString('en-US')} (${STOPS} per reel, ${REELS} reels, 3 paylines)`);
console.log(`Lucky Five return: ${((paid / wagered) * 100).toFixed(4)}%  (enumerated in ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
console.log(`Lucky Five Boost return: ${(rtpFor(BOOST_PAY) * 100).toFixed(4)}%`);
