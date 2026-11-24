// Let It Ride Boost: the same deal and decisions, with a pair of tens or better paying 1.5 to 1 instead of 1 to 1. That is the
// closest two-decimal pay to a 102% return under the suggested strategy (101.9903%, tools/simulate-letitride.mjs).
import { mountLetItRide } from './letitride.js';
import { BOOST_PAY } from './letitride-math.js';

export function mount(root, ctx) {
  return mountLetItRide(root, ctx, {
    table: BOOST_PAY,
    title: 'Let It Ride Boost',
    subtitle: 'Three bets · ride or withdraw · 102% return',
    note: 'The same deal and decisions, with a pair of tens or better paying 1.5 to 1 instead of 1 to 1. Every other pay is the usual table. The return is 101.99% under the house\'s suggested strategy (the suggestion is shown on each decision).',
  });
}
