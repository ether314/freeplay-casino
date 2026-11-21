// Exact check of Ladder: for each cash-out point k (1 to 5 rungs), the chance of reaching rung k is 0.8^k, and the
// return is that chance times the payout. The multipliers come from js/games/ladder-math.js, the same code the game runs.
import { RUNGS, P_HOLD, multiplierAt, returnFor } from '../js/games/ladder-math.js';

const STAKE = 100; // units, so payouts are whole cents
let worst = Infinity;
let best = -Infinity;
for (let k = 1; k <= RUNGS; k++) {
  const reach = P_HOLD ** k;
  const exact = reach * returnFor(STAKE, k) / STAKE; // expected return for a cash-out after k rungs
  worst = Math.min(worst, exact);
  best = Math.max(best, exact);
  console.log(`cash out after ${k} rung${k > 1 ? 's' : ''}: multiplier ${multiplierAt(k).toFixed(4)}×, chance ${(reach * 100).toFixed(2)}%, return ${(exact * 100).toFixed(4)}%`);
}
console.log(`Ladder return per cash-out point: ${(worst * 100).toFixed(4)}% to ${(best * 100).toFixed(4)}% (target 96%, cents rounded down)`);
