// Horse Race Boost: the Horse Race rule with a win returning 6.12 times the stake, for a 102.0000% return, exact
// (tools/simulate-horses.mjs).
import { mountHorses } from './horses.js';
import { BOOST_MULTIPLE } from './horses-math.js';

export function mount(root, ctx) {
  return mountHorses(root, ctx, {
    multiple: BOOST_MULTIPLE,
    title: 'Horse Race Boost',
    subtitle: 'Six horses · 102% return',
    note: 'Player-favoured: each horse has a one-in-six chance, and a winning bet returns 6.12 times the stake, so the return is 102% on average. Play money.',
  });
}
