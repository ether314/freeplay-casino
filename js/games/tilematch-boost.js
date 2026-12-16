// Tile Match Boost: the Tile Match rule with four colors of one shape paying 8.4x (Wild 8.1x), a 102.0000% return, exact on both tables
// (tools/simulate-tilematch.mjs, all 70 rolls).
import { mountTiles } from './tilematch.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './tilematch-math.js';

export function mount(root, ctx) {
  return mountTiles(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Tile Match Boost', pct: 102 });
}
