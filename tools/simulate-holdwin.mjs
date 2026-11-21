// Monte Carlo RTP check for Vault Rush:  node tools/simulate-holdwin.mjs [spins]
import { STRIP_LENGTH, TRIGGER, CELLS, gridAt, evaluate, coinCells, pickCoin, runBonus } from '../js/games/holdwin-math.js';

const spins = Number(process.argv[2]) || 4_000_000;
const rand = (n) => Math.floor(Math.random() * n);
const bet = 10;
let base = 0;
let bonus = 0;
let triggers = 0;
let grands = 0;
let biggest = 0;
let hits = 0;

for (let i = 0; i < spins; i++) {
  const grid = gridAt([0, 0, 0, 0, 0].map(() => rand(STRIP_LENGTH)));
  const { total } = evaluate(grid, bet);
  base += total;
  let win = total;
  const coins = coinCells(grid);
  if (coins.length >= TRIGGER) {
    triggers++;
    const start = new Array(CELLS).fill(null);
    for (const idx of coins) start[idx] = pickCoin(rand);
    const r = runBonus(start, rand);
    const b = r.totalMult * bet;
    bonus += b;
    win += b;
    if (r.grand) grands++;
  }
  if (win > 0) hits++;
  biggest = Math.max(biggest, win / bet);
}

const pct = (x) => ((100 * x) / (spins * bet)).toFixed(2) + '%';
console.log(`spins            ${spins.toLocaleString()}`);
console.log(`RTP              ${pct(base + bonus)}  (lines ${pct(base)}, Hold & Win ${pct(bonus)})`);
console.log(`bonus frequency  1 in ${(spins / triggers).toFixed(0)}  (avg bonus ${(bonus / bet / triggers).toFixed(1)}x bet)`);
console.log(`grid fills       ${grands} (1 in ${grands ? (spins / grands).toFixed(0) : 'never'})`);
console.log(`hit frequency    ${((100 * hits) / spins).toFixed(2)}%`);
console.log(`biggest win      ${biggest.toFixed(0)}x total bet`);
