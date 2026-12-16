// Dial Window Boost: the Dial Window rule with each window width paying 12.24 / w: 12.24x, 6.12x, 4.08x, 3.06x and 2.04x, a 102.0000% return for every width and place, exact over the twelve stops
// (tools/simulate-dialwindow.mjs).
import { mountDial } from './dialwindow.js';
import { BOOST_PAYS } from './dialwindow-math.js';

export function mount(root, ctx) {
  return mountDial(root, ctx, { pays: BOOST_PAYS, title: 'Dial Window Boost', pct: 102 });
}
