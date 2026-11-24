// High-Low Boost: the same calls with the payout set for a 102% return on every call, ties counted in. Exact: the payout is
// (1.02 − P(tie)) / P(win) (tools/simulate-hilo.mjs).
import { mountHiLo } from './hilo.js';
import { BOOST_RTP } from './hilo-math.js';

export function mount(root, ctx) {
  return mountHiLo(root, ctx, {
    rtp: BOOST_RTP,
    title: 'High-Low Boost',
    subtitle: '102% return · ties push',
    note: 'Call higher or lower than your card. Equal ranks push. The odds shown are exact, so every call returns 102% on average, ties included. Player-favoured. Play money.',
  });
}
