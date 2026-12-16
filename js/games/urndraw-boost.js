// Urn Draw Boost: the Urn Draw rule with three red paying 3.4x and two blue with the gold 7.4x (Wild 3.4x and 5.6x), a 102.0000% return, exact on both tables
// (tools/simulate-urndraw.mjs, all 120 rolls).
import { mountUrn } from './urndraw.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './urndraw-math.js';

export function mount(root, ctx) {
  return mountUrn(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Urn Draw Boost', pct: 102 });
}
