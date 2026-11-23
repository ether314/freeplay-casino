// Coin Pattern Boost: the same coins with the exact pattern paying 7.16 to 1, for a 102.00% return, exact
// (tools/simulate-coinpattern.mjs).
import { mountCoinPattern } from './coinpattern.js';
import { BOOST_PAY } from './coinpattern-math.js';

export function mount(root, ctx) {
  return mountCoinPattern(root, ctx, {
    pay: BOOST_PAY,
    title: 'Coin Pattern Boost',
    subtitle: 'Three coins · 102% return',
    note: 'Pick one of the eight ways three coins can fall, in order (heads or tails for each coin). Three fair coins are flipped; if they match your pattern exactly, it pays 7.16 to 1 on your stake, with the stake back. Anything else loses. Each pattern has a chance of 1 in 8, and the return is 102.00% on average. Play money.',
  });
}
