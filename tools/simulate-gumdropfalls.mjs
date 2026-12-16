// Gumdrop Falls and Gumdrop Falls Boost: the return of the paid spin, the ante bet and the bought free spins, by simulation.
//
// The grid has 30 cells that refill as symbols burst, so the outcomes cannot be listed one by one the way a three-reel game's can.
// This plays the game's own rules (js/games/gumdropfalls-math.js, the code the game runs) many millions of times instead, and
// gives each return with its standard error.
//
//   node tools/simulate-gumdropfalls.mjs            a short run (about 20 seconds): fails if a return is off its target
//   node tools/simulate-gumdropfalls.mjs --long     the long run behind the figures in the README (a few minutes on four cores)
//   --spins N   paid spins per mode      --free N   free-spin rounds      --jobs N   worker threads      --seed N
//   --boost        measure Gumdrop Falls Boost (the 102% paytable, BOOST_MODEL) in place of Gumdrop Falls; its target is 102%
//   --model FILE   a JSON file of { weights, stacks, bombWeights, pays, lollyPays } to try in place of the shipped numbers (for tuning)
//   --json         print the measured parts as one line of JSON and nothing else (for tuning)
//   --breakdown FILE   measure what each line of the paytable contributes instead: how often each (symbol, pay band) wins on a paid
//                  spin in each mode and, weighted by the bombs, in a free-spin round, with the lollipop pays and what the 10,000x cap
//                  takes. Writes the counts to FILE as JSON and prints each mode's return rebuilt from them. A return is a sum of
//                  (count x pay) over the lines, so the return of any other paytable follows from the same counts: this is how the
//                  Boost paytable was set (docs/lanes/art.md, "Gumdrop Falls Boost").
//
// Two estimates are printed for each mode:
//   direct      whole rounds, played exactly as the game plays them. Simple, but noisy: one round in a few hundred holds the free spins.
//   by parts    (mean win of the paid spin) + (chance of the free spins) x (mean win of a free-spin round), each part measured on its
//               own large sample. This is the tighter figure. It ignores one thing: the 10,000x cap is applied to the free spins
//               alone, not to the paid spin plus the free spins, which moves the result by less than one millionth of the bet.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import * as M from '../js/games/gumdropfalls-math.js';

/** A fast seeded generator (sfc32). ri(n) is a uniform whole number below n: a mask for a power of two, rejection otherwise. */
function makeRi(seed) {
  let a = (0x9e3779b9 ^ seed) | 0;
  let b = (0x243f6a88 + Math.imul(seed, 7919)) | 0;
  let c = (0xb7e15162 ^ (seed << 13) ^ (seed >>> 7)) | 0;
  let d = 1;
  const next = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return t >>> 0;
  };
  for (let i = 0; i < 32; i++) next();
  return (n) => {
    if ((n & (n - 1)) === 0) return next() & (n - 1);
    const limit = 4294967296 - (4294967296 % n);
    let x;
    do x = next();
    while (x >= limit);
    return x % n;
  };
}

/** The model a run measures: a trial file's, the Boost game's, or the shipped game's. */
const modelFor = ({ model: override, boost }) => (override ? M.buildModel(override) : boost ? M.BOOST_MODEL : M.MODEL);

/**
 * One worker's share of a --breakdown run. For each mode's paid spin: how many times each line (symbol * 3 + pay band) won, and how
 * many spins ended with 4, 5 and 6 or more lollipops. For the free-spin rounds: the same counts with each win weighted by its spin's
 * bomb multiplier (1 without a bomb), and the amount the cap took (the excess over MAX_WIN on the spin that reached it).
 */
function breakdown(data) {
  const { seed, spins, free } = data;
  const model = modelFor(data);
  const ri = makeRi(seed);
  const out = {};
  const tally = new Int32Array(27);
  for (const mode of ['base', 'ante', 'buy']) {
    const n = mode === 'buy' ? Math.ceil(spins / 10) : spins;
    const lol = [0, 0, 0];
    tally.fill(0);
    for (let i = 0; i < n; i++) {
      const s = M.playSpin(ri, mode, false, model, tally);
      if (s.lollies >= M.TRIGGER) lol[Math.min(s.lollies, 6) - 4]++;
    }
    out[mode] = { n, lines: Array.from(tally), lol };
  }
  const lines = new Float64Array(27);
  const lol = [0, 0, 0];
  let excess = 0;
  let capped = 0;
  tally.fill(0);
  for (let i = 0; i < free; i++) {
    let left = M.FREE_SPINS;
    let total = 0;
    while (left > 0 && total < M.MAX_WIN) {
      left--;
      const s = M.playSpin(ri, 'free', false, model, tally);
      total += s.win;
      if (s.cascade > 0) {
        for (let k = 0; k < 27; k++) {
          if (tally[k]) {
            lines[k] += tally[k] * s.multiplier;
            tally[k] = 0;
          }
        }
      }
      if (s.lollies >= M.TRIGGER) lol[Math.min(s.lollies, 6) - 4]++;
      if (s.lollies >= M.RETRIGGER) left += M.EXTRA_SPINS;
    }
    if (total >= M.MAX_WIN) {
      excess += total - M.MAX_WIN;
      capped++;
    }
  }
  out.free = { n: free, lines: Array.from(lines), lol, excess, capped };
  return out;
}

/** One worker's share: sums for the paid spin in each mode, whole rounds in each mode, and free-spin rounds on their own. */
function work(data) {
  if (data.breakdown) return breakdown(data);
  const { seed, spins, free } = data;
  const model = modelFor(data);
  const ri = makeRi(seed);
  const out = {};
  for (const mode of ['base', 'ante', 'buy']) {
    // the paid spin alone
    const n = mode === 'buy' ? Math.ceil(spins / 10) : spins;
    let sum = 0;
    let sq = 0;
    let hits = 0;
    let quiet = 0;
    let trig = 0;
    for (let i = 0; i < n; i++) {
      const s = M.playSpin(ri, mode, false, model);
      sum += s.win;
      sq += s.win * s.win;
      if (s.win > 0) hits++;
      if (s.win > 0 && s.win <= 100) quiet++;
      if (s.lollies >= M.TRIGGER) trig++;
    }
    out[mode] = { n, sum, sq, hits, quiet, trig };
    // whole rounds, as the game plays them
    const opts = { ante: mode === 'ante', buy: mode === 'buy' };
    const rn = mode === 'buy' ? Math.ceil(free / 4) : Math.ceil(spins / 2);
    let rsum = 0;
    let rsq = 0;
    let top = 0;
    for (let i = 0; i < rn; i++) {
      const w = M.playRound(ri, opts, false, model).win;
      rsum += w;
      rsq += w * w;
      if (w > top) top = w;
    }
    out[mode + 'Round'] = { n: rn, sum: rsum, sq: rsq, top };
  }
  // a free-spin round on its own: ten spins, five more for three lollipops, capped at MAX_WIN
  let fsum = 0;
  let fsq = 0;
  let fspins = 0;
  let fhits = 0;
  let capped = 0;
  let retrig = 0;
  let over100 = 0;
  let over1000 = 0;
  for (let i = 0; i < free; i++) {
    let left = M.FREE_SPINS;
    let total = 0;
    while (left > 0 && total < M.MAX_WIN) {
      left--;
      fspins++;
      const s = M.playSpin(ri, 'free', false, model);
      total += s.win;
      if (s.win > 0) fhits++;
      if (s.lollies >= M.RETRIGGER) {
        left += M.EXTRA_SPINS;
        retrig++;
      }
    }
    if (total >= M.MAX_WIN) {
      total = M.MAX_WIN;
      capped++;
    }
    if (total >= 10000) over100++;
    if (total >= 100000) over1000++;
    fsum += total;
    fsq += total * total;
  }
  out.free = { n: free, sum: fsum, sq: fsq, spins: fspins, hits: fhits, capped, retrig, over100, over1000 };
  return out;
}

if (!isMainThread) {
  parentPort.postMessage(work(workerData));
} else {
  const args = process.argv.slice(2);
  const flag = (name) => args.includes('--' + name);
  const opt = (name, dflt) => {
    const i = args.indexOf('--' + name);
    return i >= 0 ? Number(args[i + 1]) : dflt;
  };
  const long = flag('long');
  const jobs = opt('jobs', Math.max(1, Math.min(8, cpus().length)));
  const spins = opt('spins', long ? 2e8 : 1.2e7);
  const free = opt('free', long ? 6e7 : 2.4e6);
  const seed = opt('seed', 20261213);
  const mi = args.indexOf('--model');
  const model = mi >= 0 ? JSON.parse(readFileSync(args[mi + 1], 'utf8')) : null;
  const boost = flag('boost');
  const bi = args.indexOf('--breakdown');
  const breakdownFile = bi >= 0 ? args[bi + 1] : null;
  const name = boost ? 'Gumdrop Falls Boost' : 'Gumdrop Falls';
  const target = boost ? 1.02 : 0.96;

  const t0 = Date.now();
  const parts = await Promise.all(
    Array.from({ length: jobs }, (_, j) =>
      new Promise((resolve, reject) => {
        const w = new Worker(new URL(import.meta.url), { workerData: { seed: seed + j * 104729, spins: Math.ceil(spins / jobs), free: Math.ceil(free / jobs), model, boost, breakdown: Boolean(breakdownFile) } });
        w.once('message', resolve);
        w.once('error', reject);
      }),
    ),
  );
  if (breakdownFile) {
    // add the workers' counts, write them, and rebuild each mode's return from them on this model's own paytable
    const sum = {};
    for (const p of parts) for (const [k, v] of Object.entries(p)) {
      sum[k] ??= { n: 0, lines: new Array(27).fill(0), lol: [0, 0, 0], excess: 0, capped: 0 };
      sum[k].n += v.n;
      v.lines.forEach((x, i) => (sum[k].lines[i] += x));
      v.lol.forEach((x, i) => (sum[k].lol[i] += x));
      sum[k].excess += v.excess ?? 0;
      sum[k].capped += v.capped ?? 0;
    }
    const used = modelFor({ model, boost });
    const lollyPays = [used.lollyPays[4], used.lollyPays[5], used.lollyPays[6]];
    writeFileSync(breakdownFile, JSON.stringify({ seed, spins, free, pays: used.pays, lollyPays, maxWin: M.MAX_WIN, anteCost: M.ANTE_COST, buyCost: M.BUY_COST, counts: sum }));
    const flat = used.pays.flat();
    // a part's mean win in multiples of the bet: its lines, its lollipop pays, less what the cap took
    const mean = (part) => (part.lines.reduce((a, x, i) => a + x * flat[i], 0) + part.lol.reduce((a, x, i) => a + x * lollyPays[i], 0) - part.excess) / part.n / 100;
    const F = mean(sum.free);
    console.log(`${name}, line by line (${sum.base.n.toLocaleString('en-US')} paid spins a mode, ${sum.free.n.toLocaleString('en-US')} free-spin rounds, seed ${seed}, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    console.log(`free-spin round: ${F.toFixed(3)}x the bet (the cap takes ${(sum.free.excess / sum.free.n / 100).toFixed(3)}x a round)`);
    for (const [mode, cost] of [['base', 1], ['ante', M.ANTE_COST / 100], ['buy', M.BUY_COST / 100]]) {
      const p = mode === 'buy' ? 1 : sum[mode].lol.reduce((a, b) => a + b, 0) / sum[mode].n;
      console.log(`${mode}: the spin ${mean(sum[mode]).toFixed(4)}x, free spins on ${mode === 'buy' ? 'every round' : '1 spin in ' + (1 / p).toFixed(1)}, return ${(((mean(sum[mode]) + p * F) / cost) * 100).toFixed(3)}%`);
    }
    console.log(`counts written to ${breakdownFile}`);
    process.exit(0);
  }
  const total = {};
  for (const p of parts) for (const [k, v] of Object.entries(p)) {
    total[k] ??= {};
    for (const [f, x] of Object.entries(v)) total[k][f] = f === 'top' ? Math.max(total[k][f] ?? 0, x) : (total[k][f] ?? 0) + x;
  }
  // means and standard errors, in multiples of the bet
  const stat = ({ n, sum, sq }) => {
    const mean = sum / n / 100;
    const sd = Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2)) / 100;
    return { mean, sd, se: sd / Math.sqrt(n) };
  };
  const pct = (x, d = 3) => (x * 100).toFixed(d) + '%';
  const F = stat(total.free);
  const cost = { base: 1, ante: M.ANTE_COST / 100, buy: M.BUY_COST / 100 };
  const result = {};
  for (const mode of ['base', 'ante', 'buy']) {
    const S = stat(total[mode]);
    const R = stat(total[mode + 'Round']);
    const p = mode === 'buy' ? 1 : total[mode].trig / total[mode].n;
    const pSe = mode === 'buy' ? 0 : Math.sqrt((p * (1 - p)) / total[mode].n);
    const parts = (S.mean + p * F.mean) / cost[mode];
    const partsSe = Math.sqrt(S.se ** 2 + (p * F.se) ** 2 + (F.mean * pSe) ** 2) / cost[mode];
    result[mode] = { S, R, p, parts, partsSe, direct: R.mean / cost[mode], directSe: R.se / cost[mode], hit: total[mode].hits / total[mode].n, quiet: total[mode].quiet / total[mode].n, top: total[mode + 'Round'].top / 100 };
  }

  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  if (flag('json')) {
    const brief = (r) => ({ spin: r.S.mean, spinSe: r.S.se, p: r.p, parts: r.parts, partsSe: r.partsSe, direct: r.direct, directSe: r.directSe, hit: r.hit, quiet: r.quiet });
    console.log(JSON.stringify({ free: { mean: F.mean, se: F.se, sd: F.sd, spins: total.free.spins / total.free.n, hit: total.free.hits / total.free.spins }, base: brief(result.base), ante: brief(result.ante), buy: brief(result.buy), secs: Number(secs) }));
    process.exit(0);
  }
  console.log(`${name}, ${jobs} worker${jobs === 1 ? '' : 's'}, seed ${seed}, ${secs} s`);
  console.log(`free-spin round (${total.free.n.toLocaleString('en-US')} rounds): mean ${F.mean.toFixed(3)}x the bet, standard error ${F.se.toFixed(3)}x, standard deviation ${F.sd.toFixed(1)}x`);
  console.log(`  ${(total.free.spins / total.free.n).toFixed(3)} spins a round; ${pct(total.free.hits / total.free.spins, 2)} of free spins pay; ${pct(total.free.retrig / total.free.spins, 2)} add five spins`);
  console.log(`  rounds of 100x or more: ${pct(total.free.over100 / total.free.n, 2)}; 1,000x or more: ${pct(total.free.over1000 / total.free.n, 3)}; at the 10,000x cap: 1 in ${total.free.capped ? Math.round(total.free.n / total.free.capped).toLocaleString('en-US') : 'none seen'}`);
  for (const [mode, label] of [['base', 'Paid spin'], ['ante', 'Ante bet (1.25x the bet)'], ['buy', 'Bought free spins (100x the bet)']]) {
    const r = result[mode];
    console.log(`${label}:`);
    if (mode !== 'buy') {
      console.log(`  the spin itself returns ${r.S.mean.toFixed(4)}x the bet; ${pct(r.hit, 2)} of spins pay, ${pct(r.quiet, 2)} pay the bet or less`);
      console.log(`  free spins start on 1 spin in ${(1 / r.p).toFixed(1)} (${total[mode].n.toLocaleString('en-US')} spins)`);
    } else console.log(`  the spin that lands the four lollipops returns ${r.S.mean.toFixed(4)}x the bet`);
    console.log(`  return by parts ${pct(r.parts)} ± ${pct(r.partsSe)}   direct ${pct(r.direct)} ± ${pct(r.directSe)} (${total[mode + 'Round'].n.toLocaleString('en-US')} rounds, largest ${r.top.toLocaleString('en-US')}x)`);
  }
  console.log(`ante bet to paid spin, chance of the free spins: ${(result.ante.p / result.base.p).toFixed(3)} times`);

  if (model) process.exit(0); // a trial model is only measured
  // The targets: each mode returns 96% (102% with --boost). The by-parts figure must be within the larger of 0.15 points and four standard errors.
  let bad = false;
  for (const mode of ['base', 'ante', 'buy']) {
    const r = result[mode];
    const tol = Math.max(0.0015, 4 * r.partsSe);
    if (Math.abs(r.parts - target) > tol) {
      console.error(`MISMATCH: ${mode} returns ${pct(r.parts)}, expected ${pct(target, 0)} within ${pct(tol)}`);
      bad = true;
    }
    if (Math.abs(r.direct - r.parts) > 5 * Math.hypot(r.directSe, r.partsSe) + 0.0005) {
      console.error(`MISMATCH: ${mode} direct ${pct(r.direct)} and by parts ${pct(r.parts)} disagree`);
      bad = true;
    }
  }
  const ratio = result.ante.p / result.base.p;
  if (Math.abs(ratio - 2) > 0.1) {
    console.error(`MISMATCH: the ante bet starts the free spins ${ratio.toFixed(3)} times as often, expected 2 times`);
    bad = true;
  }
  process.exit(bad ? 1 : 0);
}
