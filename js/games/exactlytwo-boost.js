// Exactly Two Boost: the Exactly Two rule with a player-favoured pay: exactly two heads pays 1.72:1 (2.72× back), for a 102.00%
// return, exact (tools/simulate-exactlytwo.mjs).
import { mountExactlyTwo } from './exactlytwo.js';
import { BOOST_PAY } from './exactlytwo-math.js';

export function mount(root, ctx) {
  return mountExactlyTwo(root, ctx, {
    pay: BOOST_PAY,
    title: 'Exactly Two Boost',
    subtitle: 'Three coins · 102% return',
    note: 'Three fair coins. Exactly two heads (3 of 8 outcomes) pays 1.72 to 1 on your stake, with the stake back. Zero, one or three heads lose. The return is 102% on average. Play money.',
  });
}
