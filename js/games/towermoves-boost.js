// Tower Moves Boost: the Tower Moves rule with an already built tower paying 30.02x (the Wild table 19.62x), for a 102.0000% return, exact on both tables
// (tools/simulate-towermoves.mjs, all 81 arrangements).
import { mountTower } from './towermoves.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './towermoves-math.js';

export function mount(root, ctx) {
  return mountTower(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Tower Moves Boost', pct: 102 });
}
