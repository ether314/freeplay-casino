// Quad Heads Boost: the Quad Heads rule with a player-favoured pay: four heads pays 15.32:1 (16.32× back), for a 102.00% return,
// exact (tools/simulate-quadheads.mjs).
import { mountQuadHeads } from './quadheads.js';
import { BOOST_PAY } from './quadheads-math.js';

export function mount(root, ctx) {
  return mountQuadHeads(root, ctx, {
    pay: BOOST_PAY,
    title: 'Quad Heads Boost',
    subtitle: 'Four coins · 102% return',
    note: 'Four fair coins. All four heads (1 in 16) pays 15.32 to 1 on your stake, with the stake back. Anything else loses. The return is 102% on average. Play money.',
  });
}
