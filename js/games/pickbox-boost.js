// Pick a Box Boost: the Pick a Box screen on a boosted prize list. Every prize is 1.02/0.96 of the normal one, so the
// house pays back 102% on average. Player-favoured: the house loses money on it over time.
// The prize list and its exact return are checked in tools/simulate-pickbox.mjs.
import { mountBox } from './pickbox.js';
import { BOOST_PRIZES } from './pickbox-math.js';

export function mount(root, ctx) {
  return mountBox(root, ctx, {
    prizes: BOOST_PRIZES,
    title: 'Pick a Box Boost',
    subtitle: 'Player-favoured · 102% return',
    pays: ['3.06× · 1 box in 6', '2.04× · 1 in 6', '1.02× · 1 in 6', 'Empty · 3 in 6'],
    note: 'Player-favoured: six boxes, three empty, and the prizes are 2% richer than Pick a Box. The return is 102% on average, so over time the house pays back more than it takes. Play money.',
  });
}
