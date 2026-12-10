// Mailbox Mix Boost: the Mailbox Mix rule with one cycle paying 0.66x, five 9.3x and six 128.5x (the Wild table 9.3x and 255.9x), for a 102.0000% return, exact on both tables
// (tools/simulate-mailboxmix.mjs, all 720 mixes).
import { mountMail } from './mailboxmix.js';
import { BOOST_PAYS, BOOST_WILD_PAYS } from './mailboxmix-math.js';

export function mount(root, ctx) {
  return mountMail(root, ctx, { pays: BOOST_PAYS, wild: BOOST_WILD_PAYS, title: 'Mailbox Mix Boost', pct: 102 });
}
