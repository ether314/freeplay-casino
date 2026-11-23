// Star Double Boost: the Star Double rule with player-favoured pays (seven 190, bar 36, bell 18, cherry 9.5, three stars 355),
// for a 102.00% return, exact (tools/simulate-stardouble.mjs).
import { mountStarDouble } from './stardouble.js';
import { BOOST_PAY } from './stardouble-math.js';

export function mount(root, ctx) {
  return mountStarDouble(root, ctx, {
    pay: BOOST_PAY,
    title: 'Star Double Boost',
    subtitle: 'Stars wild and double · 102% return',
    note: 'Three reels, one payline. Stars are wild: they stand in for any symbol. A winning line with a star pays double, and three stars pay the top prize. The return is 102% on average. Play money.',
  });
}
