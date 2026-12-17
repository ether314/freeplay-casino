// Track Pick Boost: the Track Pick rule with pays of 408 / w: 13.60x for Turtle, 3.40x for Fox and 2.04x for Falcon, a 102.0000% return for every choice, exact over the 400 outcomes (tools/simulate-trackpick.mjs).
import { mountTrack } from './trackpick.js';
import { BOOST_PAYS } from './trackpick-math.js';

export function mount(root, ctx) {
  return mountTrack(root, ctx, { pays: BOOST_PAYS, title: 'Track Pick Boost', pct: 102 });
}
