// Video Poker Boost: the same deal and draw with the player-favored pays (BOOST_PAYS), 102.01% with the best holds
// (tools/simulate-videopoker.mjs).
import { mountVideoPoker } from './videopoker.js';
import { BOOST_PAYS } from './videopoker-math.js';

export function mount(root, ctx) {
  return mountVideoPoker(root, ctx, {
    pays: BOOST_PAYS,
    title: 'Video Poker Boost',
    subtitle: 'Jacks or Better · 102% return with the best holds',
    note: 'Video Poker with a full house paying 9, a flush 6, a straight 5 and four of a kind 30. Pays include your stake: a pair of jacks or better gives it back. With the best holds on every hand the return is 102.01%; a poor hold returns less. Keys 1 to 5 hold cards.',
  });
}
