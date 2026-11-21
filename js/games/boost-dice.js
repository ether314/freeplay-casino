// Boost Dice: the same Dice Roll table, but it returns 102% on average. Player-favoured: the house loses money over time.
import * as dice from './dice.js';

export const BOOST_RTP = 1.02;

export function mount(root, ctx) {
  return dice.mount(root, { ...ctx, rtp: BOOST_RTP, title: 'Boost Dice' });
}
