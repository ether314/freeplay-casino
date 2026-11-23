// Any Pair Boost: the Any Pair rule with a player-favoured pay: 1.3:1 profit, for a 102.00% return, exact (tools/simulate-anypair.mjs).
import { mountAnyPair } from './anypair.js';
import { BOOST_PAY } from './anypair-math.js';

export function mount(root, ctx) {
  return mountAnyPair(root, ctx, {
    pay: BOOST_PAY,
    title: 'Any Pair Boost',
    subtitle: 'Three dice · 102.22% return',
    note: 'Three dice. If at least two faces match (96 of 216 rolls) it pays 1.3 to 1 on your stake, with the stake back. All three different loses. The return is 102.22% on average. Play money.',
  });
}
