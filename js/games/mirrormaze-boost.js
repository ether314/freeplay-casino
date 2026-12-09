// Mirror Maze Boost: the Mirror Maze rule with 6 to 7 bounces paying 5.09x and 8 or more paying 15.84x (instead of 4.24x and 13.2x), for a 102.0000% return, exact
// (tools/simulate-mirrormaze.mjs, all 19,683 layouts).
import { mountMaze } from './mirrormaze.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './mirrormaze-math.js';

export function mount(root, ctx) {
  return mountMaze(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Mirror Maze Boost', pct: 102 });
}
