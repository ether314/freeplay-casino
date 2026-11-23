// Double Heads Boost: the Double Heads rule with a player-favoured pay: 3.08:1 profit, for a 102.00% return, exact (tools/simulate-doubleheads.mjs).
import { mountDoubleHeads } from './doubleheads.js';
import { BOOST_PAY } from './doubleheads-math.js';

export function mount(root, ctx) {
  return mountDoubleHeads(root, ctx, {
    pay: BOOST_PAY,
    title: 'Double Heads Boost',
    subtitle: 'Two coins · 102% return',
    note: 'Two fair coins. Two heads pays 3.08 to 1 on your stake, with the stake back. Any other result loses. One outcome in four wins, so the return is 102% on average. Play money.',
  });
}
