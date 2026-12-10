// Bead String Boost: the Bead String rule with the six rare outcomes (period 6 with a mirror down to one color) paying 5.5x, 11x, 13x, 32x, 110x and 223.06x (the Wild table 12.5x, 16x, 19x, 32x, 110x
// and 195.46x), for a 102.0000% return, exact on both tables (tools/simulate-beadstring.mjs, all 4,096 strings).
import { mountBeads } from './beadstring.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './beadstring-math.js';

export function mount(root, ctx) {
  return mountBeads(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Bead String Boost', pct: 102 });
}
