// 21 Plus Three Boost: the same hands with the straight paying 11 to 1, for a 101.99% return, exact over every deal
// (tools/simulate-plus3.mjs).
import { mountPlus3 } from './plus3.js';
import { BOOST_PAY } from './plus3-math.js';

export function mount(root, ctx) {
  return mountPlus3(root, ctx, {
    table: BOOST_PAY,
    title: '21 Plus Three Boost',
    subtitle: 'Three cards · 102% return',
    note: "Your two cards and the dealer's up card make a three-card poker hand. A straight flush pays 40 to 1, three of a kind 30 to 1, a straight 11 to 1 and a flush 5 to 1. A pair returns your stake. Any other hand loses. An ace can be high or low in a straight. The return is 102.00% on average. Play money.",
  });
}
