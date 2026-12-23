// Shut the Box Boost: the same box with the player-favored pays (BOOST_PAYS), about 102% with best play (tools/simulate-shutbox.mjs).
import { mountShutBox } from './shutbox.js';
import { BOOST_PAYS } from './shutbox-math.js';

export function mount(root, ctx) {
  return mountShutBox(root, ctx, {
    pays: BOOST_PAYS,
    title: 'Shut the Box Boost',
    subtitle: 'Roll and shut · 102% return with best play',
    note: 'Shut the Box with richer pays: shutting the whole box pays 5.75× your stake, finishing with 1 to 4 left open pays 2.5×, and 5 to 7 pays 1.04× (stake included). Close open tiles that add up to each roll: two dice, or one once the open tiles add to 6 or less. With best play the return is 101.99%; always closing the largest tile returns 99.14%. If you leave mid-game, it is finished by that largest-tile\u00a0rule.',
  });
}
