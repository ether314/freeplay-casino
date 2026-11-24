// Exact check of Blackjack under the suggested play (js/games/blackjack-rules.js). Each hand is dealt from a fresh six-deck
// shoe: 312 cards, 24 of each rank. The enumeration takes the four opening cards in order, then the player's and the dealer's
// draws, with the chance of each card taken from the cards left in the shoe. States that repeat are remembered, so each is
// worked out once. The return is the expected amount back divided by the expected amount wagered.
// Usage: node tools/simulate-blackjack.mjs
import { DECKS, RANK_VALUE, BASE_NATURAL_PAY, BOOST_NATURAL_PAY, totalOf, suggestedAction } from '../js/games/blackjack-rules.js';

const counts = Array.from({ length: 13 }, () => 4 * DECKS);
const sumOf = (c) => c.reduce((a, b) => a + b, 0);
const keyOf = (c) => c.join(',');

// The dealer's final total, as a distribution: index 0 to 4 is 17 to 21, index 5 is a bust.
const BUST = [0, 0, 0, 0, 0, 1];
const ONE_AT = [0, 1, 2, 3, 4].map((i) => {
  const a = [0, 0, 0, 0, 0, 0];
  a[i] = 1;
  return a;
});
const dealerMemo = new Map();
function dealerDist(hard, aces, c) {
  const { total } = totalOf(hard, aces);
  if (total > 21) return BUST;
  if (total >= 17) return ONE_AT[total - 17];
  const key = `${hard}:${aces}|${keyOf(c)}`;
  const seen = dealerMemo.get(key);
  if (seen) return seen;
  const n = sumOf(c);
  const out = [0, 0, 0, 0, 0, 0];
  for (let r = 0; r < 13; r++) {
    if (!c[r]) continue;
    const p = c[r] / n;
    c[r]--;
    const sub = dealerDist(hard + RANK_VALUE[r], aces + (r === 0 ? 1 : 0), c);
    c[r]++;
    for (let i = 0; i < 6; i++) out[i] += p * sub[i];
  }
  dealerMemo.set(key, out);
  return out;
}

// Units back (stake included) for a hand of total pt (21 or less) with wager w, against the dealer's final distribution.
function backVsDealer(pt, dist, w) {
  let back = dist[5] * 2 * w;
  for (let i = 0; i < 5; i++) {
    const dt = 17 + i;
    if (pt > dt) back += dist[i] * 2 * w;
    else if (pt === dt) back += dist[i] * w;
  }
  return back;
}

// The expected [units back, units wagered] for a player hand, with the dealer's up card (value up) and hand (dHard, dAces).
const playerMemo = new Map();
function playerEV(hard, aces, cards, up, dHard, dAces, c) {
  const { total, soft } = totalOf(hard, aces);
  if (total > 21) return [0, 1];
  const key = `${hard}:${aces}:${cards}:${up}|${dHard}:${dAces}|${keyOf(c)}`;
  const seen = playerMemo.get(key);
  if (seen) return seen;
  const action = total === 21 ? 'stand' : suggestedAction(total, soft, cards, up);
  let res;
  if (action === 'stand') {
    res = [backVsDealer(total, dealerDist(dHard, dAces, c), 1), 1];
  } else {
    const n = sumOf(c);
    let back = 0;
    let wagered = 0;
    for (let r = 0; r < 13; r++) {
      if (!c[r]) continue;
      const p = c[r] / n;
      c[r]--;
      const nh = hard + RANK_VALUE[r];
      const na = aces + (r === 0 ? 1 : 0);
      let sub;
      if (action === 'hit') sub = playerEV(nh, na, cards + 1, up, dHard, dAces, c);
      else {
        // A double takes one card, then the hand stands with twice the wager.
        const t2 = totalOf(nh, na).total;
        sub = t2 > 21 ? [0, 2] : [backVsDealer(t2, dealerDist(dHard, dAces, c), 2), 2];
      }
      c[r]++;
      back += p * sub[0];
      wagered += p * sub[1];
    }
    res = [back, wagered];
  }
  playerMemo.set(key, res);
  return res;
}

// Over every opening deal: the parts of the return that depend on the natural's pay.
const parts = { hands: 0, backOther: 0, wagerOther: 0, naturalOnly: 0, bothNatural: 0, dealerNaturalOnly: 0 };
const t0 = Date.now();
for (let a = 0; a < 13; a++) {
  if (!counts[a]) continue;
  let p1 = counts[a] / 312;
  counts[a]--;
  for (let u = 0; u < 13; u++) {
    if (!counts[u]) continue;
    const pu = counts[u] / (312 - 1);
    counts[u]--;
    for (let b = 0; b < 13; b++) {
      if (!counts[b]) continue;
      const pb = counts[b] / (312 - 2);
      counts[b]--;
      for (let h = 0; h < 13; h++) {
        if (!counts[h]) continue;
        const ph = counts[h] / (312 - 3);
        counts[h]--;
        const w = p1 * pu * pb * ph;
        const pHard = totalOf(RANK_VALUE[a] + RANK_VALUE[b], (a === 0 ? 1 : 0) + (b === 0 ? 1 : 0));
        const dHard = RANK_VALUE[u] + RANK_VALUE[h];
        const dAces = (u === 0 ? 1 : 0) + (h === 0 ? 1 : 0);
        const dTotal = totalOf(dHard, dAces).total;
        const playerNatural = pHard.total === 21;
        const dealerNatural = dTotal === 21;
        parts.hands++;
        if (playerNatural && dealerNatural) parts.bothNatural += w;
        else if (playerNatural) parts.naturalOnly += w;
        else if (dealerNatural) parts.dealerNaturalOnly += w;
        else {
          const [back, wagered] = playerEV(RANK_VALUE[a] + RANK_VALUE[b], (a === 0 ? 1 : 0) + (b === 0 ? 1 : 0), 2, RANK_VALUE[u], dHard, dAces, counts);
          parts.backOther += w * back;
          parts.wagerOther += w * wagered;
        }
        counts[h]++;
      }
      counts[b]++;
    }
    counts[u]++;
  }
  counts[a]++;
}

// Every deal is one of the four groups, so the weights add to one; the wager is one unit per hand plus the doubles.
const wagered = parts.wagerOther + parts.naturalOnly + parts.bothNatural + parts.dealerNaturalOnly;
const returnAt = (nat) => (parts.backOther + parts.naturalOnly * (1 + nat) + parts.bothNatural) / wagered;
const pct = (x) => (x * 100).toFixed(4) + '%';

console.log(`Deals: ${parts.hands} opening deals, each from a fresh six-deck shoe (${(Date.now() - t0) / 1000} s)`);
console.log(`Hands with a player natural only ${pct(parts.naturalOnly)}; both naturals ${pct(parts.bothNatural)}; dealer natural only ${pct(parts.dealerNaturalOnly)}`);
console.log(`Return, naturals pay 3 to 2: ${pct(returnAt(BASE_NATURAL_PAY))}  house edge ${pct(1 - returnAt(BASE_NATURAL_PAY))}`);

// The boost: the closest two-decimal natural pay to a 102% return.
let best = 1.5;
let bestGap = Infinity;
for (let cents = 100; cents <= 400; cents++) {
  const nat = cents / 100;
  const gap = Math.abs(returnAt(nat) - 1.02);
  if (gap < bestGap) {
    bestGap = gap;
    best = nat;
  }
}
console.log(`Closest two-decimal natural pay to 102%: ${best.toFixed(2)} to 1, return ${pct(returnAt(best))}`);
console.log(`Boost return (naturals pay ${BOOST_NATURAL_PAY.toFixed(2)} to 1): ${pct(returnAt(BOOST_NATURAL_PAY))}`);
if (Math.abs(best - BOOST_NATURAL_PAY) > 1e-9) {
  console.error(`MISMATCH: BOOST_NATURAL_PAY is ${BOOST_NATURAL_PAY}, but the closest pay is ${best.toFixed(2)}`);
  process.exit(1);
}

// Monte Carlo cross-check: play random hands through the same rules, drawing each card from the cards left in a fresh shoe.
const drawFrom = (w, n) => {
  let u = Math.random() * n;
  for (let r = 0; r < 13; r++) {
    if (u < w[r]) { w[r]--; return r; }
    u -= w[r];
  }
  for (let r = 12; r >= 0; r--) if (w[r]) { w[r]--; return r; }
  throw new Error('shoe is empty');
};
const MC = 1_000_000;
let mcBack = 0;
let mcWager = 0;
for (let hand = 0; hand < MC; hand++) {
  const w = counts.slice();
  let n = sumOf(w);
  const draw = () => {
    n--;
    return drawFrom(w, n + 1);
  };
  const p = [draw(), draw()];
  const d = [draw(), draw()];
  const pt = totalOf(RANK_VALUE[p[0]] + RANK_VALUE[p[1]], (p[0] === 0) + (p[1] === 0));
  const dt = totalOf(RANK_VALUE[d[0]] + RANK_VALUE[d[1]], (d[0] === 0) + (d[1] === 0));
  if (pt.total === 21 || dt.total === 21) {
    mcWager += 1;
    if (pt.total === 21 && dt.total === 21) mcBack += 1;
    else if (pt.total === 21) mcBack += 1 + BASE_NATURAL_PAY;
    continue;
  }
  let hard = RANK_VALUE[p[0]] + RANK_VALUE[p[1]];
  let aces = (p[0] === 0) + (p[1] === 0);
  let cards = 2;
  let wager = 1;
  let doubled = false;
  for (;;) {
    const t = totalOf(hard, aces);
    if (t.total > 21) break;
    const action = t.total === 21 ? 'stand' : suggestedAction(t.total, t.soft, cards, RANK_VALUE[d[0]]);
    if (action === 'stand') break;
    const r = draw();
    hard += RANK_VALUE[r];
    aces += r === 0 ? 1 : 0;
    cards++;
    if (action === 'double') {
      wager = 2;
      doubled = true;
      break;
    }
  }
  void doubled;
  const player = totalOf(hard, aces);
  if (player.total > 21) {
    mcWager += wager;
    continue;
  }
  let dHard = RANK_VALUE[d[0]] + RANK_VALUE[d[1]];
  let dAces = (d[0] === 0) + (d[1] === 0);
  while (totalOf(dHard, dAces).total < 17) {
    const r = draw();
    dHard += RANK_VALUE[r];
    dAces += r === 0 ? 1 : 0;
  }
  const dealer = totalOf(dHard, dAces).total;
  mcWager += wager;
  if (dealer > 21 || player.total > dealer) mcBack += 2 * wager;
  else if (player.total === dealer) mcBack += wager;
}
const mcReturn = mcBack / mcWager;
console.log(`Monte Carlo (${MC.toLocaleString('en-US')} hands, same rules): return ${pct(mcReturn)}`);
if (Math.abs(mcReturn - returnAt(BASE_NATURAL_PAY)) > 0.003) {
  console.error('MISMATCH: the Monte Carlo return is more than 0.3 points from the exact return');
  process.exit(1);
}
