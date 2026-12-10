// Mirror Dice Boost: the Mirror Dice rule with one match paying 0.9x, two 5.3x and three 23.32x (Wild 1.6x, 4.3x and 35.82x), a 102.0000% return, exact on both tables
// (tools/simulate-mirrordice.mjs, all 46,656 rolls).
import { mountMirror } from './mirrordice.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './mirrordice-math.js';

export function mount(root, ctx) {
  return mountMirror(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Mirror Dice Boost', pct: 102 });
}
