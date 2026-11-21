// Exact check of Coin Streak: for each cash-out point k (1 to 5 flips), the chance of k holds is 0.5^k and the return is
// that chance times the payout. The rules come from js/games/coinstreak-math.js (and the ladder math it reuses).
import { FLIPS, P_HOLD, multiplierAt, returnFor } from '../js/games/coinstreak-math.js';

const STAKE = 100; // units, so payouts are whole cents
let worst = Infinity;
let best = -Infinity;
for (let k = 1; k <= FLIPS; k++) {
  const exact = (P_HOLD ** k * returnFor(STAKE, k, 0.96, P_HOLD)) / STAKE;
  worst = Math.min(worst, exact);
  best = Math.max(best, exact);
  console.log(`cash out after ${k} flip${k > 1 ? 's' : ''}: multiplier ${multiplierAt(k, 0.96, P_HOLD).toFixed(4)}×, chance ${(P_HOLD ** k * 100).toFixed(2)}%, return ${(exact * 100).toFixed(4)}%`);
}
console.log(`Coin Streak return per cash-out point: ${(worst * 100).toFixed(4)}% to ${(best * 100).toFixed(4)}% (exact, whole cents)`);
