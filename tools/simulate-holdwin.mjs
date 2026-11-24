// Exact return of Vault Rush (Hold & Win) and its boost, from the reel strips in js/games/holdwin-math.js and the paytables in
// js/games/slots-math.js. Two parts, both exact:
//  Lines. The five reels are independent, and each reel's symbol at any row is distributed as its strip's counts over the strip
//  length. So a payline's expected pay is the sum over its 9^5 symbol sequences of the probability of the sequence times its pay,
//  scored with the same rule as evaluate() (a wild run from the left, or the first symbol's run, whichever pays more).
//  Hold & Win. The coins on the base grid are the convolution of the five reels' coin counts. From k0 coins (a feature starts at
//  6 or more), the respin chain is solved exactly: its state is the coins filled and the respins left, each empty cell lands a
//  coin with probability 0.09 per respin, and a landing resets the respins to three. Each coin pays its mean value times the scale,
//  and GRAND pays when all 15 cells fill.
// A Monte Carlo run through the game's own functions (gridAt, evaluate, coinCells, pickCoin, runBonus) cross-checks both.
// Usage: node tools/simulate-holdwin.mjs
import { STRIPS, STRIP_LENGTH, COIN, COIN_TABLE, TRIGGER, CELLS, START_RESPINS, RESPIN_PER_10000, GRAND, BOOST_SCALE, gridAt, evaluate, coinCells, pickCoin, runBonus } from '../js/games/holdwin-math.js';
import { PAYLINES, LINES, WILD, SCATTER, PAYTABLE, BOOST_PAYTABLE } from '../js/games/slots-math.js';

const L = STRIP_LENGTH;
// Every strip has the same symbols in the same counts, so one table of symbol frequencies serves all five reels.
const countOf = (strip) => strip.reduce((m, s) => m.set(s, (m.get(s) || 0) + 1), new Map());
const freq = countOf(STRIPS[0]);
for (const strip of STRIPS) {
  const c = countOf(strip);
  if (c.size !== freq.size || [...freq].some(([s, n]) => c.get(s) !== n)) throw new Error('the reel strips do not share their symbol counts');
}
const SYMBOLS = [...freq.keys()];
const probOf = (s) => (freq.get(s) || 0) / L;

// The line pay of a sequence of five symbols, as evaluate() scores one payline (no scatter on these strips).
function linePay(seq, pay) {
  let wildCount = 0;
  while (wildCount < 5 && seq[wildCount] === WILD) wildCount++;
  const wildPay = pay[WILD]?.[wildCount] || 0;
  const target = seq.find((s) => s !== WILD);
  let count = 0;
  let symPay = 0;
  if (target && target !== SCATTER) {
    while (count < 5 && (seq[count] === target || seq[count] === WILD)) count++;
    symPay = pay[target]?.[count] || 0;
  }
  if (!wildPay && !symPay) return 0;
  return wildPay >= symPay ? wildPay : symPay;
}

/** The expected line pay per unit of total bet. Each payline is worth 1/LINES of the total bet. */
function lineReturn(pay) {
  let expected = 0;
  for (let li = 0; li < PAYLINES.length; li++) {
    // The reel cell a payline reads is one row of each reel; the row does not change a reel's symbol distribution.
    const seqs = (depth, seq, prob) => {
      if (depth === 5) {
        expected += (prob * linePay(seq, pay)) / LINES;
        return;
      }
      for (const s of SYMBOLS) {
        const p = probOf(s);
        if (p > 0) seqs(depth + 1, [...seq, s], prob * p);
      }
    };
    seqs(0, [], 1);
  }
  return expected;
}

// The coin count on one reel's three visible cells, for each stop, as a distribution over 0 to 3.
const coinDist = (strip) => {
  const g = [0, 0, 0, 0];
  for (let s = 0; s < L; s++) {
    let c = 0;
    for (let k = 0; k < 3; k++) if (strip[(s + k) % L] === COIN) c++;
    g[c]++;
  }
  return g.map((x) => x / L);
};
// The distribution of the coins on the base grid, by convolving the five reels.
let coinsOnGrid = [1];
for (const strip of STRIPS) {
  const g = coinDist(strip);
  const next = new Array(coinsOnGrid.length + 3).fill(0);
  coinsOnGrid.forEach((pa, a) => g.forEach((pb, b) => (next[a + b] += pa * pb)));
  coinsOnGrid = next;
}

// The respin chain. Returns [expected coins at the end, chance all cells fill] from `coins` filled and `respins` left.
const Q = RESPIN_PER_10000 / 10000;
const chainMemo = new Map();
const binom = (n, k) => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
};
function chain(coins, respins) {
  if (coins === CELLS) return [CELLS, 1];
  if (respins === 0) return [coins, 0];
  const key = `${coins}:${respins}`;
  const hit = chainMemo.get(key);
  if (hit) return hit;
  const empty = CELLS - coins;
  let endCoins = 0;
  let fill = 0;
  for (let j = 0; j <= empty; j++) {
    const p = binom(empty, j) * Q ** j * (1 - Q) ** (empty - j);
    const [e, f] = j > 0 ? chain(coins + j, START_RESPINS) : chain(coins, respins - 1);
    endCoins += p * e;
    fill += p * f;
  }
  const out = [endCoins, fill];
  chainMemo.set(key, out);
  return out;
}

const COIN_MEAN = COIN_TABLE.reduce((a, c) => a + c.w * c.mult, 0) / COIN_TABLE.reduce((a, c) => a + c.w, 0);
/** The expected Hold & Win pay per unit of total bet, for a coin scale: the feature starts at TRIGGER coins or more. */
function featureReturn(scale) {
  let expected = 0;
  for (let k0 = TRIGGER; k0 <= CELLS; k0++) {
    const [endCoins, fill] = chain(k0, START_RESPINS);
    expected += coinsOnGrid[k0] * scale * (COIN_MEAN * endCoins + GRAND * fill);
  }
  return expected;
}

const pct = (x) => (x * 100).toFixed(4) + '%';
const cases = [
  ['Vault Rush', PAYTABLE, 1],
  ['Vault Rush Boost', BOOST_PAYTABLE, BOOST_SCALE],
];
const exact = {};
for (const [name, pay, scale] of cases) {
  const lines = lineReturn(pay);
  const feature = featureReturn(scale);
  exact[name] = lines + feature;
  console.log(`${name} lines exact ${pct(lines)}; Hold & Win exact ${pct(feature)} (a feature starts on ${pct(coinsOnGrid.slice(TRIGGER).reduce((a, b) => a + b, 0))} of spins); return ${pct(lines + feature)}`);
}

// Monte Carlo cross-check through the game's own functions. The bonus is rare and large, so the spread is wide: the check
// allows four standard errors, not a fixed tolerance.
const MC = 4_000_000;
const rand = (n) => Math.floor(Math.random() * n);
function spin(pay, scale) {
  const grid = gridAt([0, 0, 0, 0, 0].map(() => rand(L)));
  const line = evaluate(grid, 1, pay).total;
  const coins = coinCells(grid);
  let feature = 0;
  if (coins.length >= TRIGGER) {
    const start = Array(CELLS).fill(null);
    for (const i of coins) start[i] = pickCoin(rand, scale);
    feature = runBonus(start, rand, scale).totalMult;
  }
  return line + feature;
}
for (const [name, pay, scale] of cases) {
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < MC; i++) {
    const x = spin(pay, scale);
    sum += x;
    sumSq += x * x;
  }
  const mean = sum / MC;
  const se = Math.sqrt((sumSq / MC - mean * mean) / MC);
  console.log(`${name} Monte Carlo (${MC.toLocaleString('en-US')} spins): return ${pct(mean)} (standard error ${pct(se)})`);
  if (Math.abs(mean - exact[name]) > 4 * se) {
    console.error(`MISMATCH: the Monte Carlo return for ${name} is more than four standard errors from the exact return`);
    process.exit(1);
  }
}
