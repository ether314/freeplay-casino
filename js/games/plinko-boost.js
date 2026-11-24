// Plinko Boost: the same pegs and bins with the multipliers 6.43, 2.12, 1.15, 1.07 and 0.43: exactly 102% (tools/simulate-plinko.mjs).
import { mountPlinko } from './plinko.js';
import { BOOST_MULTS } from './plinko-math.js';

export function mount(root, ctx) {
  return mountPlinko(root, ctx, {
    mults: BOOST_MULTS,
    title: 'Plinko Boost',
    subtitle: '9 bins · 102% return',
    note: 'Each peg sends the ball left or right at random, so the middle bins are the most likely. The edge bins pay 6.43× and the centre pays 0.43×. The return is 102% on average. Play money.',
  });
}
