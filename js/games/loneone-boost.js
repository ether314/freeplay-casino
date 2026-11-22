// Lone One Boost: the Lone One dice at 1.94:1 for exactly one 1, a 102.08% return. Player-favoured. Checked in tools/simulate-loneone.mjs.
import { mountLoneOne } from './loneone.js';
import { BOOST_PAY } from './loneone-math.js';

export function mount(root, ctx) {
  return mountLoneOne(root, ctx, {
    pay: BOOST_PAY,
    title: 'Lone One Boost',
    subtitle: 'Player-favoured · 102% return',
    note: 'Player-favoured: the same three dice, with 1.94 to 1 for exactly one 1. The return is 102.08% on average, so over time the house pays back more than it takes. Play money.',
  });
}
