// Face Pick Boost: the Face Pick die at 5.12:1 for your face, a 102% return. Player-favoured. Checked in tools/simulate-facepick.mjs.
import { mountFacePick } from './facepick.js';
import { BOOST_PAY } from './facepick-math.js';

export function mount(root, ctx) {
  return mountFacePick(root, ctx, {
    pay: BOOST_PAY,
    title: 'Face Pick Boost',
    subtitle: 'Player-favoured · 102% return',
    note: 'Player-favoured: the same die, with 5.12 to 1 when your face comes up (1 in 6). The return is 102% on average, so over time the house pays back more than it takes. Play money.',
  });
}
