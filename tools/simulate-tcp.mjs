// Exact check of Three Card Poker with the table's play rule (play on Queen-6-4 or better, otherwise fold).
// Every player hand (22,100 of them) is paired with every dealer hand from the 49 cards left (18,424 each): 407 million
// deals. Each hand's score is looked up in a table built with the same scoreHand() the table uses, and each deal is settled
// with the same rules (js/games/tcp-rules.js). The return is on the total wagered (the ante, plus the play bet when you
// play). The ante bonus is included.
// Usage: node tools/simulate-tcp.mjs
import { scoreHand, dealerQualifies, anteBonus, shouldPlay, handCategory, settlePlayed } from '../js/games/tcp-rules.js';

const t0 = Date.now();
const key = (i, j, k) => i * 2704 + j * 52 + k; // i < j < k
const SCORE = new Float64Array(52 * 52 * 52);
for (let i = 0; i < 52; i++)
  for (let j = i + 1; j < 52; j++)
    for (let k = j + 1; k < 52; k++) SCORE[key(i, j, k)] = scoreHand([i, j, k]);

// The qualifying rule from a score, so the loops never recompute a hand. Checked against dealerQualifies() below.
const qualifiesFromScore = (s) => Math.floor(s / 3375) >= 1 || Math.floor(s / 225) % 15 >= 12;
const settleFromScore = (p, d) => (!qualifiesFromScore(d) ? 1 : p > d ? 2 : p < d ? -2 : 0);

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
  const fast = settleFromScore(SCORE[key(...p)], SCORE[key(...d)]);
  if (fast !== settlePlayed(p, d) || qualifiesFromScore(SCORE[key(...d)]) !== dealerQualifies(d)) mismatches++;
}
if (mismatches) {
  console.error(`MISMATCH on ${mismatches} sampled deals: the fast path disagrees with the rules`);
  process.exit(1);
}

let netSum = 0; // sum over player hands of the expected net, in antes
let wagerSum = 0; // sum over player hands of the expected amount wagered, in antes
let playedHands = 0;
let playerHands = 0;
let bonusSum = 0;
let qualCount = 0;
let dealCount = 0;

for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++) {
      playerHands++;
      const player = [a, b, c];
      const bonus = anteBonus(player);
      bonusSum += bonus;
      if (!shouldPlay(player)) {
        netSum += -1 + bonus; // fold: lose the ante, keep the bonus
        wagerSum += 1;
        continue;
      }
      playedHands++;
      const ps = SCORE[key(a, b, c)];
      let net = 0;
      let deals = 0;
      for (let i = 0; i < 52; i++) {
        if (i === a || i === b || i === c) continue;
        for (let j = i + 1; j < 52; j++) {
          if (j === a || j === b || j === c) continue;
          for (let k = j + 1; k < 52; k++) {
            if (k === a || k === b || k === c) continue;
            const ds = SCORE[key(i, j, k)];
            net += settleFromScore(ps, ds);
            if (qualifiesFromScore(ds)) qualCount++;
            deals++;
          }
        }
      }
      dealCount += deals;
      netSum += net / deals + bonus; // the average over the dealer's hands
      wagerSum += 2;
    }

const expectedNet = netSum / playerHands;
const expectedWager = wagerSum / playerHands;
const rtp = 1 + expectedNet / expectedWager;
const pct = (x) => (x * 100).toFixed(4) + '%';
console.log(`Player hands: ${playerHands.toLocaleString('en-US')}; played ${((playedHands / playerHands) * 100).toFixed(2)}% of them`);
console.log(`Dealer qualifies on ${((qualCount / dealCount) * 100).toFixed(3)}% of the deals that were played`);
console.log(`Ante bonus, average per ante: ${(bonusSum / playerHands).toFixed(5)}`);
console.log(`Expected net per ante: ${expectedNet.toFixed(6)}; average wagered per ante: ${expectedWager.toFixed(5)}`);
console.log(`Return: ${pct(rtp)}  house edge ${pct(1 - rtp)}`);
console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s; fast path checked on 20,000 random deals)`);
