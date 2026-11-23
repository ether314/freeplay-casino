// Triple Heads Boost: the Triple Heads rule with a player-favoured pay: 7.16:1 profit, for a 102.00% return, exact (tools/simulate-tripleheads.mjs).
import { mountTripleHeads } from './tripleheads.js';
import { BOOST_PAY } from './tripleheads-math.js';

export function mount(root, ctx) {
  return mountTripleHeads(root, ctx, {
    pay: BOOST_PAY,
    title: 'Triple Heads Boost',
    subtitle: 'Three coins · 102% return',
    note: 'Three fair coins. Three heads pays 7.16 to 1 on your stake, with the stake back. Any other result loses. One outcome in eight wins, so the return is 102% on average. Play money.',
  });
}
