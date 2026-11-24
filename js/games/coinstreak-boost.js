// Coin Streak Boost: the Coin Streak climb with cash-out multipliers of 1.02 ÷ 0.5^k, for a 102% return after any flip.
// Player-favoured. Checked in tools/simulate-coinstreak.mjs.
import { mountLadder } from './ladder.js';
import { BOOST_TARGET } from './ladder-math.js';
import { FLIPS, P_HOLD } from './coinstreak-math.js';

export function mount(root, ctx) {
  return mountLadder(root, ctx, {
    target: BOOST_TARGET,
    p: P_HOLD,
    rungs: FLIPS,
    title: 'Coin Streak Boost',
    subtitle: 'Five coin flips · 102% return',
    note: 'Player-favoured: the same five flips, each holding half the time, with richer multipliers. Cash out after any flip to keep its multiplier; a miss loses the stake. Cashing out after any flip returns 102% on average. Play money.',
  });
}
