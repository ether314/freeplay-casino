// Map Colors Boost: the Map Colors rule with 1 or 6 colors paying 1,699.28x and 5 colors paying 34x (instead of 1,058.24x and 30x), for a 102.0000% return, exact
// (tools/simulate-mapcolors.mjs, all 32,768 maps).
import { mountMap } from './mapcolors.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './mapcolors-math.js';

export function mount(root, ctx) {
  return mountMap(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Map Colors Boost', pct: 102 });
}
