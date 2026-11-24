// Exact check of Three Card Poker with the table's play rule (play on Queen-6-4 or better, otherwise fold).
// Every player hand (22,100 of them) is paired with every dealer hand from the 49 cards left (18,424 each): 407 million
// deals. Each hand's score is looked up in a table built with the same scoreHand() the table uses, and each deal is settled
// with the same rules (js/games/tcp-rules.js). The return is on the total wagered (the ante, plus the play bet when you
// play), and includes the ante bonus. The enumeration records how often each result happens for each played hand, so the
// return at any pay on a win comes from the same counts. The boost's pay is the closest two-decimal pay to 102%, and this
// script checks that BOOST_PAY is that pay.
// Usage: node tools/simulate-tcp.mjs
import { scoreHand, dealerQualifies, anteBonus, shouldPlay, settlePlayed, BOOST_PAY } from '../js/games/tcp-rules.js';

const t0 = Date.now();
const key = (i, j, k) => i * 2704 + j * 52 + k; // i < j < k
const SCORE = new Float64Array(52 * 52 * 52);
for (let i = 0; i < 52; i++)
  for (let j = i + 1; j < 52; j++)
    for (let k = j + 1; k < 52; k++) SCORE[key(i, j, k)] = scoreHand([i, j, k]);

// The qualifying rule from a score, so the loops never recompute a hand. Checked against dealerQualifies() below.
const qualifiesFromScore = (s) => Math.floor(s / 3375) >= 1 || Math.floor(s / 225) % 15 >= 12;
// The result of a played hand from the two scores: 0 the dealer does not qualify, 1 win, 2 tie, 3 loss.
const outcomeFromScore = (p, d) => (!qualifiesFromScore(d) ? 0 : p > d ? 1 : p === d ? 2 : 3);
const NET_AT_BASE_PAY = [1, 2, 0, -2]; // the net in antes for each outcome at pay 1 (settlePlayed's values)

// Cross-check the fast path against the table's own rules on a sample of deals.
let mismatches = 0;
for (let n = 0; n < 20000; n++) {
  const cards = [];
  while (cards.length < 6) {
    const c = Math.floor(Math.random() * 52);
    if (!cards.includes(c)) cards.push(c);
  }
  const p = cards.slice(0, 3).sort((x, y) => x - y);
  const d = cards.slice(3).sort((x, y) => x - y);
  const fast = outcomeFromScore(SCORE[key(...p)], SCORE[key(...d)]);
  if (NET_AT_BASE_PAY[fast] !== settlePlayed(p, d) || qualifiesFromScore(SCORE[key(...d)]) !== dealerQualifies(d)) mismatches++;
}
if (mismatches) {
  console.error(`MISMATCH on ${mismatches} sampled deals: the fast path disagrees with the rules`);
  process.exit(1);
}

// One entry per player hand: the bonus, and for a played hand the share of its deals with each outcome.
const hands = [];
let playedHands = 0;
let bonusSum = 0;
let qualCount = 0;
let dealCount = 0;

for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++) {
      const player = [a, b, c];
      const bonus = anteBonus(player);
      bonusSum += bonus;
      if (!shouldPlay(player)) {
        hands.push({ played: false, bonus });
        continue;
      }
      playedHands++;
      const ps = SCORE[key(a, b, c)];
      const counts = [0, 0, 0, 0];
      let deals = 0;
      for (let i = 0; i < 52; i++) {
        if (i === a || i === b || i === c) continue;
        for (let j = i + 1; j < 52; j++) {
          if (j === a || j === b || j === c) continue;
          for (let k = j + 1; k < 52; k++) {
            if (k === a || k === b || k === c) continue;
            const ds = SCORE[key(i, j, k)];
            counts[outcomeFromScore(ps, ds)]++;
            if (qualifiesFromScore(ds)) qualCount++;
            deals++;
          }
        }
      }
      dealCount += deals;
      hands.push({ played: true, bonus, share: counts.map((x) => x / deals) });
    }

/** The return on the wager when a win pays `pay` to 1, and the ante when the dealer does not qualify pays the same. */
function returnAt(pay) {
  let netSum = 0; // sum over player hands of the expected net, in antes (the ante bonus included)
  let wagerSum = 0; // sum over player hands of the expected amount wagered, in antes
  for (const h of hands) {
    if (!h.played) {
      netSum += -1 + h.bonus; // fold: lose the ante, keep the bonus
      wagerSum += 1;
      continue;
    }
    const [notQualified, win, tie, loss] = h.share;
    netSum += notQualified * pay + win * 2 * pay + tie * 0 + loss * -2 + h.bonus;
    wagerSum += 2;
  }
  return 1 + netSum / wagerSum;
}

const pct = (x) => (x * 100).toFixed(4) + '%';
const rtp = returnAt(1);
console.log(`Player hands: ${hands.length.toLocaleString('en-US')}; played ${((playedHands / hands.length) * 100).toFixed(2)}% of them`);
console.log(`Dealer qualifies on ${((qualCount / dealCount) * 100).toFixed(3)}% of the deals that were played`);
console.log(`Ante bonus, average per ante: ${(bonusSum / hands.length).toFixed(5)}`);
console.log(`Return: ${pct(rtp)}  house edge ${pct(1 - rtp)}`);

// The boost: the closest two-decimal pay to a 102% return, searched from 1.00 to 1.30 to 1.
let best = 1;
let bestGap = Infinity;
for (let cents = 100; cents <= 130; cents++) {
  const pay = cents / 100;
  const gap = Math.abs(returnAt(pay) - 1.02);
  if (gap < bestGap) {
    bestGap = gap;
    best = pay;
  }
}
console.log(`Closest two-decimal pay to 102%: ${best.toFixed(2)} to 1, return ${pct(returnAt(best))}`);
console.log(`Boost return (pays ${BOOST_PAY.toFixed(2)} to 1 on a win, and on the ante when the dealer does not qualify): ${pct(returnAt(BOOST_PAY))}`);
console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s; fast path checked on 20,000 random deals)`);
if (Math.abs(best - BOOST_PAY) > 1e-9) {
  console.error(`MISMATCH: BOOST_PAY is ${BOOST_PAY}, but the closest two-decimal pay to 102% is ${best.toFixed(2)}`);
  process.exit(1);
}
