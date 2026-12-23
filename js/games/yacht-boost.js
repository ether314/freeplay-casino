// Yacht Boost: the same dice with the player-favored pays (BOOST_PAYS), about 102% with best play (tools/simulate-yacht.mjs).
import { mountYacht } from './yacht.js';
import { BOOST_PAYS } from './yacht-math.js';

export function mount(root, ctx) {
  return mountYacht(root, ctx, {
    pays: BOOST_PAYS,
    title: 'Yacht Boost',
    subtitle: 'Hold and re-roll · 102% return with best play',
    note: 'Yacht with richer pays, stake included: Yacht (five alike) 10×, four of a kind 1.75×, a straight (1 to 5 or 2 to 6) 1.5×, a full house 0.81×. Roll five dice, then tap the ones to hold and roll the rest, up to twice more. With best play the return is 102.00%; keeping the biggest group each time returns 100.40%. If you leave mid-turn, the dice as they lie are paid.',
  });
}
