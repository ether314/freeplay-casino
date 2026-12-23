// Video Poker (Jacks or Better): five cards from a fresh 52-card deck, hold any of them, the rest are drawn again from the other 47, and the final
// hand pays by the table. Pure functions only (no DOM), shared by the game and tools/simulate-videopoker.mjs, which solves every one of the
// 2,598,960 deals for its best hold and so prints the exact return.
// A card is an integer 0..51: rank = card % 13 (0 = two … 12 = ace), suit = floor(card / 13).

export const RANK_LABEL = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS = ['♠', '♥', '♦', '♣'];
export const SUIT_NAME = ['spades', 'hearts', 'diamonds', 'clubs'];
const TEN = 8;
export const JACK = 9;

/** The paying hands, best first. */
export const HANDS = ['ROYAL', 'STRAIGHT_FLUSH', 'QUADS', 'FULL', 'FLUSH', 'STRAIGHT', 'TRIPS', 'TWO_PAIR', 'JACKS'];
export const HAND_NAME = {
  ROYAL: 'Royal flush', STRAIGHT_FLUSH: 'Straight flush', QUADS: 'Four of a kind', FULL: 'Full house', FLUSH: 'Flush',
  STRAIGHT: 'Straight', TRIPS: 'Three of a kind', TWO_PAIR: 'Two pair', JACKS: 'Jacks or better',
};

/** What each hand returns for a stake of 1, the stake included, as video poker states its pays. The 7/5 table: 96.15% with the best holds. */
export const PAYS = { ROYAL: 800, STRAIGHT_FLUSH: 50, QUADS: 25, FULL: 7, FLUSH: 5, STRAIGHT: 4, TRIPS: 3, TWO_PAIR: 2, JACKS: 1 };

/** The player-favored table: 102.01% with the best holds (a straight pays 5 and four of a kind 30, over the 9/6 full house and flush). */
export const BOOST_PAYS = { ROYAL: 800, STRAIGHT_FLUSH: 50, QUADS: 30, FULL: 9, FLUSH: 6, STRAIGHT: 5, TRIPS: 3, TWO_PAIR: 2, JACKS: 1 };

/** The paying hand five cards make (a key of PAYS), or null. */
export function classify(hand) {
  const r = hand.map((c) => c % 13).sort((a, b) => a - b);
  const suit = Math.floor(hand[0] / 13);
  const flush = hand.every((c) => Math.floor(c / 13) === suit);
  let pairs = 0, trips = 0, quads = 0, highPair = false;
  for (let i = 0, j; i < 5; i = j) {
    for (j = i + 1; j < 5 && r[j] === r[i]; j++);
    if (j - i === 2) { pairs++; if (r[i] >= JACK) highPair = true; }
    else if (j - i === 3) trips++;
    else if (j - i === 4) quads++;
  }
  // a straight: five different ranks in a row, or A-2-3-4-5 (the ace low)
  const straight = !pairs && !trips && !quads && (r[4] - r[0] === 4 || (r[3] === 3 && r[4] === 12));
  if (straight && flush) return r[0] === TEN ? 'ROYAL' : 'STRAIGHT_FLUSH';
  if (quads) return 'QUADS';
  if (trips && pairs) return 'FULL';
  if (flush) return 'FLUSH';
  if (straight) return 'STRAIGHT';
  if (trips) return 'TRIPS';
  if (pairs === 2) return 'TWO_PAIR';
  return highPair ? 'JACKS' : null;
}

/** The cards that take part in the paying hand, so the screen can light them: all five for straights, flushes and full houses, the matched ranks otherwise. */
export function winningCards(hand, key) {
  if (!key) return [];
  if (['ROYAL', 'STRAIGHT_FLUSH', 'FULL', 'FLUSH', 'STRAIGHT'].includes(key)) return [0, 1, 2, 3, 4];
  const n = {};
  for (const c of hand) n[c % 13] = (n[c % 13] || 0) + 1;
  return [0, 1, 2, 3, 4].filter((i) => n[hand[i] % 13] >= 2 && (key !== 'JACKS' || hand[i] % 13 >= JACK));
}

/** The final hand: the held cards stay in their places and the others are replaced, in order, by `next` (the deck after the deal). */
export const drawHand = (hand, held, next) => { let k = 0; return hand.map((c, i) => (held[i] ? c : next[k++])); };

/** Cents paid back for a stake on a final hand, the stake included. */
export const returnFor = (stake, key, pays = PAYS) => (key ? Math.round(stake * pays[key]) : 0);
