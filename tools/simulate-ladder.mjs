// Exact check of Ladder: for each cash-out point k (1 to 5 rungs), the chance of reaching rung k is 0.8^k, and the
// return is that chance times the payout. The multipliers come from js/games/ladder-math.js, the same code the game runs.
import { RUNGS, P_HOLD, multiplierAt, returnFor, BOOST_TARGET } from '../js/games/ladder-math.js';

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
console.log(`Ladder return per cash-out point: ${(worst * 100).toFixed(4)}% to ${(best * 100).toFixed(4)}% (target 96%, cents rounded to nearest)`);

// Player-favoured variant: the same climb with a 102% target.
const boostRtp = [];
for (let k = 1; k <= RUNGS; k++) boostRtp.push((P_HOLD ** k * returnFor(STAKE, k, BOOST_TARGET)) / STAKE);
console.log(`Ladder Boost return per cash-out point: ${(Math.min(...boostRtp) * 100).toFixed(4)}% to ${(Math.max(...boostRtp) * 100).toFixed(4)}%`);
