// Andar Bahar: from a fresh 52-card deck one card, the joker, is turned face up; the rest are dealt one at a time, to Andar then Bahar then Andar, until
// a card of the joker's rank appears. Bet on the side that gets it, or on how many cards are dealt before it does. Pure functions only (no DOM), shared by
// the game and tools/simulate-andarbahar.mjs. A card is an integer 0..51: rank = card % 13 (0 = two … 12 = ace), suit = floor(card / 13).
export const RANK_LABEL = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS = ['♠', '♥', '♦', '♣'];
export const SUIT_NAME = ['spades', 'hearts', 'diamonds', 'clubs'];

/** The bets: a side (0 Andar, dealt first; 1 Bahar) or a range of cards dealt up to and including the match (1 to 49). */
export const BETS = [
  { id: 'andar', name: 'Andar', side: 0 },
  { id: 'bahar', name: 'Bahar', side: 1 },
  { id: 'r1', name: '1 to 5', from: 1, to: 5 },
  { id: 'r2', name: '6 to 10', from: 6, to: 10 },
  { id: 'r3', name: '11 to 15', from: 11, to: 15 },
  { id: 'r4', name: '16 to 25', from: 16, to: 25 },
  { id: 'r5', name: '26 to 35', from: 26, to: 35 },
  { id: 'r6', name: '36 or more', from: 36, to: 49 },
];

/** What a stake of 1 returns when the bet wins, the stake included. The sides are the real table's 0.9 to 1 and 1 to 1 (97.85% and 97.00%); the ranges about 96%. */
export const PAYS = { andar: 1.9, bahar: 2, r1: 3.54, r2: 4.42, r3: 5.68, r4: 4.4, r5: 9.8, r6: 35.7 };
/** The player-favored table: every bet returns about 102%. */
export const BOOST_PAYS = { andar: 1.98, bahar: 2.1, r1: 3.76, r2: 4.7, r3: 6.04, r4: 4.68, r5: 10.42, r6: 37.93 };

/** Play a round from a shuffled deck: the joker is the first card, then cards go to Andar and Bahar in turn until one matches its rank. */
export function play(deck) {
  const joker = deck[0];
  const cards = [];
  for (let i = 1; i < deck.length; i++) {
    cards.push(deck[i]);
    if (deck[i] % 13 === joker % 13) break;
  }
  return { joker, cards, count: cards.length, side: (cards.length - 1) % 2 };
}

export const betById = (id) => BETS.find((b) => b.id === id);
export const wins = (id, round) => { const b = betById(id); return b.side === undefined ? round.count >= b.from && round.count <= b.to : round.side === b.side; };
/** Cents paid back for a stake in cents, the stake included. */
export const returnFor = (stake, id, round, pays = PAYS) => (wins(id, round) ? Math.round(stake * pays[id]) : 0);
