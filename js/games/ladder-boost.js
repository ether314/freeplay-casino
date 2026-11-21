// Ladder Boost: the Ladder climb with cash-out multipliers for a 102% return. Player-favoured. Checked in
// tools/simulate-ladder.mjs.
import { mountLadder } from './ladder.js';
import { BOOST_TARGET } from './ladder-math.js';

export function mount(root, ctx) {
  return mountLadder(root, ctx, {
    target: BOOST_TARGET,
    title: 'Ladder Boost',
    subtitle: 'Player-favoured · 102% return',
    note: 'Player-favoured: the same five rungs, with richer multipliers. Cashing out at any rung returns about 102% on average, so over time the house pays back more than it takes. Play money.',
  });
}
