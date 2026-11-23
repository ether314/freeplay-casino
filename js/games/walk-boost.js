// Random Walk Boost: the same steps with pays of 1.72 (ends at -1 or +1) and 7.16 (ends at -3 or +3), for a 102.00% return
// on every pick, exact (tools/simulate-walk.mjs).
import { mountWalk } from './walk.js';
import { BOOST_PAY } from './walk-math.js';

export function mount(root, ctx) {
  return mountWalk(root, ctx, {
    pay: BOOST_PAY,
    title: 'Random Walk Boost',
    subtitle: 'Three steps · 102% return',
    note: 'Three fair steps, each +1 or -1 on a number line. Pick where the walk ends: -1 or +1 pays 1.72 to 1 on your stake, with the stake back; -3 or +3 pays 7.16 to 1. Any other end loses. Each pick returns 102.00% on average. Play money.',
  });
}
