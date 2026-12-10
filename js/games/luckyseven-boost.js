// Lucky Seven Pairs Boost: the Lucky Seven Pairs rule with one lucky pair paying 0.66x, two 2.12x and three 33.57x (Wild 0.81x, 3.12x and 30.42x), a 102.0000% return, exact on both tables
// (tools/simulate-luckyseven.mjs, all 46,656 rolls).
import { mountSeven } from './luckyseven.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './luckyseven-math.js';

export function mount(root, ctx) {
  return mountSeven(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Lucky Seven Pairs Boost', pct: 102 });
}
