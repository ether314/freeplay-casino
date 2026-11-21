// Coin Streak: five fair coin flips. Each flip that holds pays a bigger multiplier; cash out after any flip, or lose the
// stake on a miss. Shares the Ladder screen (ladder.js); the multipliers and exact return are in coinstreak-math.js.
import { mountLadder } from './ladder.js';
import { FLIPS, P_HOLD } from './coinstreak-math.js';

export function mount(root, ctx) {
  return mountLadder(root, ctx, {
    target: 0.96,
    p: P_HOLD,
    rungs: FLIPS,
    title: 'Coin Streak',
    subtitle: 'Five coin flips · 96% return',
    note: 'Each flip holds half the time. Cash out after any flip to keep its multiplier; a miss loses the stake. Cashing out after any flip returns 96% on average. Play money.',
  });
}
