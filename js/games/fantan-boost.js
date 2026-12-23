// Fan-Tan Boost: the same heap and bets with the player-favored pays (BOOST_PAYS), exactly 102% on every bet (tools/simulate-fantan.mjs).
import { mountFanTan } from './fantan.js';
import { BOOST_PAYS } from './fantan-math.js';

export function mount(root, ctx) {
  return mountFanTan(root, ctx, {
    pays: BOOST_PAYS,
    title: 'Fan-Tan Boost',
    subtitle: 'Count off by fours · 102% return',
    note: 'Fan-Tan with every bet paying more. A heap of beads is raked away four at a time, and the 1, 2, 3 or 4 left at the end decide the bet. Pays include the stake; a push gives the stake back. Every bet returns exactly 102% on average.',
  });
}
