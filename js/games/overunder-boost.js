// Over or Under Seven Boost: the same bets at 1.45:1, a 102.08% return. Player-favoured. Checked in tools/simulate-overunder.mjs.
import { mountOverUnder } from './overunder.js';
import { BOOST_PAY } from './overunder-math.js';

export function mount(root, ctx) {
  return mountOverUnder(root, ctx, {
    pay: BOOST_PAY,
    title: 'Over or Under Seven Boost',
    subtitle: 'Player-favoured · 102% return',
    note: 'Player-favoured: the same two dice and bets, with 1.45 to 1 on a win. The return is 102.08% on average, so over time the house pays back more than it takes. Play money.',
  });
}
