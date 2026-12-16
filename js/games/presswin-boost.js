// Press Your Win Boost: the Press Your Win rule with pays of 2.04x (take it), 4.08x (press with a coin) and 12.24x (press with a die), a 102.0000% return for every choice, exact over the 12 outcomes (tools/simulate-presswin.mjs).
import { mountPress } from './presswin.js';
import { BOOST_PAYS } from './presswin-math.js';

export function mount(root, ctx) {
  return mountPress(root, ctx, { pays: BOOST_PAYS, title: 'Press Your Win Boost', pct: 102 });
}
