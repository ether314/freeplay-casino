// Exact return of the Gem Rush paytables: enumerates every combination of reel stops (79,235,168 of them),
// tallying each payline by its outcome, then scores the default and boosted paytables from that tally.
// Takes about a minute.  node tools/simulate-slots-exact.mjs
import { STRIP_LENGTH, gridAt, PAYLINES, WILD, SCATTER, LINES, PAYTABLE, SCATTER_PAY, BOOST_PAYTABLE, BOOST_SCATTER_PAY, GEM_PAYTABLE, GEM_SCATTER_PAY } from '../js/games/slots-math.js';

const L = STRIP_LENGTH;
const line = new Map(); // "wildRun|symbol|count" -> frequency over (grid, payline) pairs
const scat = new Map(); // scatter count -> frequency over grids
const stops = [0, 0, 0, 0, 0];
for (let a = 0; a < L; a++) for (let b = 0; b < L; b++) for (let c = 0; c < L; c++) for (let d = 0; d < L; d++) for (let e = 0; e < L; e++) {
  stops[0] = a; stops[1] = b; stops[2] = c; stops[3] = d; stops[4] = e;
  const grid = gridAt(stops);
  for (const rows of PAYLINES) {
    const syms = rows.map((row, reel) => grid[reel][row]);
    let w = 0;
    while (w < 5 && syms[w] === WILD) w++;
    const target = syms.find((s) => s !== WILD);
    let count = 0;
    if (target && target !== SCATTER) while (count < 5 && (syms[count] === target || syms[count] === WILD)) count++;
    const key = `${w}|${target ?? '-'}|${count}`;
    line.set(key, (line.get(key) || 0) + 1);
  }
  let sc = 0;
  for (const col of grid) for (const s of col) if (s === SCATTER) sc++;
  scat.set(Math.min(sc, 5), (scat.get(Math.min(sc, 5)) || 0) + 1);
}

const N = L ** 5;
function score(pay, sp, bet = 10) {
  const lineBet = bet / LINES;
  let total = 0;
  for (const [key, freq] of line) {
    const [w, target, count] = key.split('|');
    const wild = Number(w), cnt = Number(count);
    const wp = (wild >= 3 ? pay[WILD]?.[wild] : 0) || 0;
    const tp = target !== '-' && target !== SCATTER ? (pay[target]?.[cnt] || 0) : 0;
    if (!wp && !tp) continue;
    total += (wp >= tp ? wp : tp) * lineBet * freq;
  }
  for (const [s, f] of scat) if (s >= 3) total += sp[s] * bet * f;
  return total / (N * bet);
}
console.log(`Gem Rush        exact return ${(100 * score(GEM_PAYTABLE, GEM_SCATTER_PAY)).toFixed(4)}%`);
console.log(`Default machines exact return ${(100 * score(PAYTABLE, SCATTER_PAY)).toFixed(4)}% (Pretty Girls, Seven Sins, Vault Rush)`);
console.log(`Gem Rush Boost  exact return ${(100 * score(BOOST_PAYTABLE, BOOST_SCATTER_PAY)).toFixed(4)}%`);
