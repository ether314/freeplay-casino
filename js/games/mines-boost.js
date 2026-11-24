// Mines Boost: the same grid with the cash-out multiplier set for a 102% return at every cash-out point (tools/simulate-mines.mjs).
import { mountMines } from './mines.js';
import { BOOST_RTP } from './mines-math.js';

export function mount(root, ctx) {
  return mountMines(root, ctx, {
    rtp: BOOST_RTP,
    title: 'Mines Boost',
    subtitle: 'Reveal safe cells · 102% return',
    note: 'Every safe cell raises the multiplier, and every mine ends the round. Cash out whenever you like. Each cash-out point returns 102% of the stake on average. Player-favoured. Play money.',
  });
}
