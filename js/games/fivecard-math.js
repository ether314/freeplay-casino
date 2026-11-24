// Five Card Deal: five cards dealt from a fresh 52-card deck and paid by the best hand they make. No draw, no choices.
// Pure functions only (no DOM), so tools/simulate-fivecard.mjs can enumerate every one of the 2,598,960 deals.
// A card is an integer 0..51: rank = card % 13 (0 = two … 12 = ace), suit = floor(card / 13).

export const RANK_LABEL = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const JACKS = 9; // rank index of the jack

export const HAND = {
  HIGH: 'High card',
  PAIR: 'Pair of jacks or better',
  TWO_PAIR: 'Two pair',
  LOW_PAIR: 'Pair below jacks',
  TRIPS: 'Three of a kind',
  STRAIGHT: 'Straight',
  FLUSH: 'Flush',
  FULL: 'Full house',
  QUADS: 'Four of a kind',
  STRAIGHT_FLUSH: 'Straight flush',
};

/**
 * Profit multiple for each hand (the stake comes back on a win as well). A pair pays only when it is jacks or
 * better; lower pairs and high card lose. The table gives 96.17% and is checked in tools/simulate-fivecard.mjs.
 */
export const BOOST_PAY = { HIGH: 0, PAIR: 2.18, TWO_PAIR: 3.25, TRIPS: 8.54, STRAIGHT: 12.77, FLUSH: 19.16, FULL: 42.48, QUADS: 159.13, STRAIGHT_FLUSH: 530.36 };
// Player-favoured variant: each pay is close to one scale factor (1.0605 on each 1 + pay), within 0.03 of it, chosen to give the
// return closest to 102%: 101.999954% over all 2,598,960 hands (the simulator prints it as 102.0000%).
export const PAY = {
  HIGH: 0,
  PAIR: 2,
  TWO_PAIR: 3,
  TRIPS: 8,
  STRAIGHT: 12,
  FLUSH: 18,
  FULL: 40,
  QUADS: 150,
  STRAIGHT_FLUSH: 500,
};

/** Hand name and the key into PAY, for five card numbers. */
export function classify(hand) {
  const ranks = hand.map((c) => c % 13).sort((a, b) => a - b);
  const flush = hand.every((c) => Math.floor(c / 13) === Math.floor(hand[0] / 13));
  const counts = new Map();
  for (const r of ranks) counts.set(r, (counts.get(r) || 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]); // [rank, count], biggest group first
  const shape = groups.map((g) => g[1]).join('');
  let straight = false;
  if (counts.size === 5) {
    if (ranks[4] - ranks[0] === 4) straight = true;
    else if (ranks.join() === '0,1,2,3,12') straight = true; // ace low: A-2-3-4-5
  }
  let key;
  if (straight && flush) key = 'STRAIGHT_FLUSH';
  else if (shape === '41') key = 'QUADS';
  else if (shape === '32') key = 'FULL';
  else if (flush) key = 'FLUSH';
  else if (straight) key = 'STRAIGHT';
  else if (shape === '311') key = 'TRIPS';
  else if (shape === '221') key = 'TWO_PAIR';
  else if (shape === '2111') key = groups[0][0] >= JACKS ? 'PAIR' : 'LOW_PAIR'; // a low pair does not pay
  else key = 'HIGH';
  // LOW_PAIR and HIGH both pay 0; LOW_PAIR is only a name, so the result can say why it lost.
  return { key: key === 'LOW_PAIR' ? 'HIGH' : key, name: HAND[key] };
}

/** Units paid for a stake on a dealt hand, the stake included. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, key, table = PAY) => (table[key] === 0 ? 0 : Math.round(stake * (table[key] + 1)));
