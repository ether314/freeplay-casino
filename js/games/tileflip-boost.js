// Tile Flip Boost: the Tile Flip rule with the pair pays star 5.5x, crown 2.1x, gem 1.2x, coin 0.72x, for a 102.0000% return, exact
// (tools/simulate-tileflip.mjs).
import { mountTiles } from './tileflip.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './tileflip-math.js';

export function mount(root, ctx) {
  return mountTiles(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Tile Flip Boost', pct: 102 });
}
