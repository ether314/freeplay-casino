// Scratch Card Boost: the same cards and grid rules with a prize table that adds up to exactly 102%: 1.58×, 3.21×, 10.65× and 53.1×
// (tools/simulate-scratch.mjs).
import { mountScratch } from './scratch.js';
import { BOOST_TIERS } from './scratch-math.js';

export function mount(root, ctx) {
  return mountScratch(root, ctx, {
    tiers: BOOST_TIERS,
    title: 'Scratch Card Boost',
    subtitle: 'Three of a kind wins · 102% return',
    note: 'Drag across the foil to scratch. The prize is set when you buy, so scratching only reveals it. Three of a kind pays 1.58×, 3.21×, 10.65× or 53.1×. The return is 102% on average. Play money.',
  });
}
