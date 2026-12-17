// Ropes and Slides Boost: the Ropes and Slides rule with the end square 12 paying 1.78x (Wild 2.08x), a 102.0000% return, exact on both tables
// (tools/simulate-ropeslides.mjs, all 36 rolls).
import { mountSlides } from './ropeslides.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './ropeslides-math.js';

export function mount(root, ctx) {
  return mountSlides(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Ropes and Slides Boost', pct: 102 });
}
