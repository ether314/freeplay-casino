// Builds Plinko's multiplier tables: one for each of 8 to 16 rows at low, medium and high risk, for Plinko (96%) and Plinko Boost (102%).
// The shape of each table (how fast the multipliers grow from the middle bucket to the edge) is the one online casinos use for this game at a
// 99% return. Each table here is that shape moved to this site's return: every multiplier is a round figure (one decimal below 20, whole numbers
// above, tens above 200), the multipliers never rise toward the middle, and among the tables whose exact return is within 0.02 points of the
// target the one closest to the scaled shape is taken. js/games/plinko-math.js holds the result; tools/simulate-plinko.mjs checks it.
//
// Usage: node tools/plinko-tables.mjs          (prints the tables as the source of plinko-math.js holds them, and each one's exact return)
const SHAPE = {
  low: {
    8: [5.6, 2.1, 1.1, 1, 0.5], 9: [5.6, 2, 1.6, 1, 0.7], 10: [8.9, 3, 1.4, 1.1, 1, 0.5], 11: [8.4, 3, 1.9, 1.3, 1, 0.7], 12: [10, 3, 1.6, 1.4, 1.1, 1, 0.5],
    13: [8.1, 4, 3, 1.9, 1.2, 0.9, 0.7], 14: [7.1, 4, 1.9, 1.4, 1.3, 1.1, 1, 0.5], 15: [15, 8, 3, 2, 1.5, 1.1, 1, 0.7], 16: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5],
  },
  medium: {
    8: [13, 3, 1.3, 0.7, 0.4], 9: [18, 4, 1.7, 0.9, 0.5], 10: [22, 5, 2, 1.4, 0.6, 0.4], 11: [24, 6, 3, 1.8, 0.7, 0.5], 12: [33, 11, 4, 2, 1.1, 0.6, 0.3],
    13: [43, 13, 6, 3, 1.3, 0.7, 0.4], 14: [58, 15, 7, 4, 1.9, 1, 0.5, 0.2], 15: [88, 18, 11, 5, 3, 1.3, 0.5, 0.3], 16: [110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3],
  },
  high: {
    8: [29, 4, 1.5, 0.3, 0.2], 9: [43, 7, 2, 0.6, 0.2], 10: [76, 10, 3, 0.9, 0.3, 0.2], 11: [120, 14, 5.2, 1.4, 0.4, 0.2], 12: [170, 24, 8.1, 2, 0.7, 0.2, 0.2],
    13: [260, 37, 11, 4, 1, 0.2, 0.2], 14: [420, 56, 18, 5, 1.9, 0.3, 0.2, 0.2], 15: [620, 83, 27, 8, 3, 0.5, 0.2, 0.2], 16: [1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2],
  },
};
const TARGET = { base: 0.96, boost: 1.02 };
const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
const step = (v) => (v >= 200 ? 10 : v >= 20 ? 1 : 0.1);
const tidy = (v) => Math.round(v * 10) / 10;

/** The half table (edge first, middle last) for `rows` at this target, from the 99% shape. */
function build(shape, rows, target) {
  const half = shape.length; // rows / 2 + 1 buckets when rows is even, (rows + 1) / 2 when odd
  const weight = shape.map((_, k) => binom(rows, k) * (rows % 2 === 0 && k === half - 1 ? 1 : 2));
  const want = shape.map((v) => (v * target) / 0.99);
  // each bucket's choices: round figures from 22% under to 22% over the scaled value (at least one step each way), never under 0.1
  const choices = want.map((w) => {
    const st = step(w);
    const out = [];
    const lo = Math.max(0.1, Math.floor(Math.min(w * 0.78, w - st) / st) * st);
    for (let v = lo; v <= Math.max(w * 1.22, w + st) + 1e-9; v += st) out.push(tidy(v));
    return [...new Set(out)];
  });
  const total = 2 ** rows;
  let best = null;
  const pick = new Array(half);
  // from the middle outward, so a bucket is never under the one nearer the middle
  const walk = (k, sum, cost) => {
    if (best && best.near && cost >= best.cost) return;
    if (k < 0) {
      const off = Math.abs(sum / total - target);
      const near = off <= 0.0002;
      if (!best || (near && (!best.near || cost < best.cost)) || (!near && !best.near && off < best.off)) best = { half: pick.slice(), off, near, cost, rtp: sum / total };
      return;
    }
    for (const v of choices[k]) {
      if (k < half - 1 && v < pick[k + 1]) continue;
      pick[k] = v;
      walk(k - 1, sum + v * weight[k], cost + Math.log(v / want[k]) ** 2);
    }
  };
  walk(half - 1, 0, 0);
  return best;
}

const out = {};
let worst = 0;
for (const variant of ['base', 'boost']) {
  out[variant] = {};
  for (const risk of ['low', 'medium', 'high']) {
    out[variant][risk] = {};
    for (let rows = 8; rows <= 16; rows++) {
      const b = build(SHAPE[risk][rows], rows, TARGET[variant]);
      out[variant][risk][rows] = b.half;
      worst = Math.max(worst, b.off);
      console.error(`${variant} ${risk} ${rows}: ${(b.rtp * 100).toFixed(4)}%  ${b.half.join(' ')}`);
    }
  }
}
console.error(`largest gap from the target: ${(worst * 100).toFixed(4)} points`);
const lines = [];
for (const variant of ['base', 'boost']) {
  lines.push(`  ${variant}: {`);
  for (const risk of ['low', 'medium', 'high']) {
    lines.push(`    ${risk}: {`);
    for (let rows = 8; rows <= 16; rows++) lines.push(`      ${rows}: [${out[variant][risk][rows].join(', ')}],`);
    lines.push('    },');
  }
  lines.push('  },');
}
console.log(lines.join('\n'));
