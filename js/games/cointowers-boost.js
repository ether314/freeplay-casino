// Coin Towers Boost: the Coin Towers rule with 1, 3, 4 and 5 rounds paying 9.46x, 0.52x, 8.95x and 5.3x (the Wild table 5.1x, 0.52x, 8.95x and 6.3x), for a 102.0000% return, exact on
// both tables (tools/simulate-cointowers.mjs, all 46,656 drops).
import { mountTowers } from './cointowers.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './cointowers-math.js';

export function mount(root, ctx) {
  return mountTowers(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Coin Towers Boost', pct: 102 });
}
