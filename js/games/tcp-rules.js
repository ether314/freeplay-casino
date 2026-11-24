// Three Card Poker: an ante and a play bet against the dealer's three cards. Pure rules, no DOM, shared by the table and
// tools/simulate-tcp.mjs.
//
// Cards are ids 0 to 51: rank = (id % 13) + 2 (so Ace = 14), suit = floor(id / 13). Hands rank, best first: straight
// flush, three of a kind, straight, flush, pair, high card. Ace-low straights (A-2-3) rank lowest of the straights.
//
// Rules used here (a common casino version):
//  - Dealer qualifies with a Queen high or better. If the dealer does not qualify, the ante pays 1 to 1 and the play bet
//    is returned. If the dealer qualifies, the better hand wins both bets (1 to 1); a tie returns both.
//  - You can fold (lose the ante) or play (a bet equal to the ante). The strategy the table suggests is to play on
//    Queen-6-4 or better, and fold otherwise.
//  - The ante bonus pays on your hand whether you play or fold: straight flush 5 to 1, three of a kind 4 to 1, straight
//    1 to 1.

export const cardRank = (id) => (id % 13) + 2;
export const cardSuit = (id) => Math.floor(id / 13);

export const CAT = { high: 0, pair: 1, flush: 2, straight: 3, trips: 4, straightFlush: 5 };
const BASE = 15; // digits 2 to 14 fit in base 15

/** The highest card of a straight, from three distinct sorted-desc ranks; 0 if it is not a straight. A-2-3 is a straight, high 3. */
function straightHigh(r) {
  if (r[0] === 14 && r[1] === 3 && r[2] === 2) return 3;
  return r[0] - r[1] === 1 && r[1] - r[2] === 1 ? r[0] : 0;
}

/** Scores a three-card hand. Higher is better; the score orders hands fully. */
export function scoreHand(cards) {
  const r = cards.map(cardRank).sort((a, b) => b - a);
  const flush = cardSuit(cards[0]) === cardSuit(cards[1]) && cardSuit(cards[1]) === cardSuit(cards[2]);
  const top = straightHigh(r);
  let cat;
  let k1;
  let k2 = 0;
  let k3 = 0;
  if (top && flush) {
    cat = CAT.straightFlush;
    k1 = top;
  } else if (r[0] === r[1] && r[1] === r[2]) {
    cat = CAT.trips;
    k1 = r[0];
  } else if (top) {
    cat = CAT.straight;
    k1 = top;
  } else if (flush) {
    cat = CAT.flush;
    [k1, k2, k3] = r;
  } else if (r[0] === r[1] || r[1] === r[2]) {
    cat = CAT.pair;
    const pr = r[0] === r[1] ? r[0] : r[1];
    const kicker = r[0] === r[1] ? r[2] : r[0];
    k1 = pr;
    k2 = kicker;
  } else {
    cat = CAT.high;
    [k1, k2, k3] = r;
  }
  return cat * BASE ** 3 + k1 * BASE ** 2 + k2 * BASE + k3;
}

export const handCategory = (score) => Math.floor(score / BASE ** 3);

/** The dealer's Queen-high-or-better rule. */
export function dealerQualifies(cards) {
  const s = scoreHand(cards);
  return handCategory(s) >= CAT.pair || Math.floor(s / BASE ** 2) % BASE >= 12;
}

/** The ante bonus, in units of the ante: paid on your own hand, whether you play or fold. */
export function anteBonus(cards) {
  const cat = handCategory(scoreHand(cards));
  if (cat === CAT.straightFlush) return 5;
  if (cat === CAT.trips) return 4;
  if (cat === CAT.straight) return 1;
  return 0;
}

/** The table's suggested play rule: play on a pair or better, or on Queen-6-4 or better. */
export function shouldPlay(cards) {
  const s = scoreHand(cards);
  if (handCategory(s) >= CAT.pair) return true;
  const r = [Math.floor(s / BASE ** 2) % BASE, Math.floor(s / BASE) % BASE, s % BASE];
  const q64 = [12, 6, 4];
  for (let i = 0; i < 3; i++) {
    if (r[i] !== q64[i]) return r[i] > q64[i];
  }
  return true;
}

/**
 * The boost's pay on a win: 1.10 to 1 (the closest two-decimal pay to a 102% return, from tools/simulate-tcp.mjs).
 * The base pays 1 to 1.
 */
export const BOOST_PAY = 1.1;

/**
 * Settles a played hand. Returns the net result in units of the ante, excluding the ante bonus. `pay` is the pay to 1:
 * +pay when the dealer does not qualify (the ante wins at pay to 1, the play bet is returned), +2 × pay win, 0 tie, -2 loss.
 */
export function settlePlayed(playerCards, dealerCards, pay = 1) {
  if (!dealerQualifies(dealerCards)) return pay;
  const p = scoreHand(playerCards);
  const d = scoreHand(dealerCards);
  return p > d ? 2 * pay : p < d ? -2 : 0;
}

const CAT_NAME = ['High card', 'Pair', 'Flush', 'Straight', 'Three of a kind', 'Straight flush'];
/** The name of a three-card hand, for the table. */
export const handName = (cards) => CAT_NAME[handCategory(scoreHand(cards))];

/**
 * What a settled hand pays, in units of the ante, counting the stakes that come back. Played: 2 staked, so the return is
 * 2 + the net (3 when the dealer does not qualify, 4 on a win, 2 on a tie, 0 on a loss). Folded: 1 staked, lost (0).
 * The ante bonus is added on top in every case.
 */
export function payoutUnits({ played, net, bonus }) {
  const staked = played ? 2 : 1;
  const back = played ? staked + net : 0;
  return Math.max(0, back) + bonus;
}
