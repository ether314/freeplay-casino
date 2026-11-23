// First Tail Boost: the same coins with each pick paying 1.02 × 2^n − 1, for a 102.00% return on every pick, exact
// (tools/simulate-firsttail.mjs).
import { mountFirstTail } from './firsttail.js';
import { BOOST_PAY } from './firsttail-math.js';

export function mount(root, ctx) {
  return mountFirstTail(root, ctx, {
    pay: BOOST_PAY,
    title: 'First Tail Boost',
    subtitle: 'Six coins · 102% return',
    note: 'Pick the flip on which the first tail lands, 1 to 6. Up to six fair coins are flipped, stopping at the first tail. If it lands on your flip you win, paying 1.04 to 1 for flip one, 3.08 to 1 for flip two, and so on: flip six pays 64.28 to 1. Each pick returns 102.00% on average. Play money.',
  });
}
