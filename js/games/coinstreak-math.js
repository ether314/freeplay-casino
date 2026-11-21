// Coin Streak: five fair coin flips. Each flip that lands your way holds (chance 1/2). Cash out after any flip to keep its
// multiplier; a miss loses the stake. Multiplier after k flips is 0.96 ÷ 0.5^k, so cashing out after any flip returns 96%.
// The multipliers are whole cents for whole-dollar stakes (0.96 × 2^k × 100 is an integer), so the figures are exact.
import { multiplierAt, returnFor } from './ladder-math.js';

export const FLIPS = 5;
export const P_HOLD = 0.5;
export { multiplierAt, returnFor };
