// Yacht: five dice, three rolls. After the first and second roll, hold any dice and re-roll the rest; the dice after the third roll are paid by the best
// hand they make. Pure functions only (no DOM), shared by the game and tools/simulate-yacht.mjs.
export const HANDS = [
  { id: 'yacht', name: 'Yacht', what: 'five of a kind' },
  { id: 'four', name: 'Four of a kind', what: 'four alike' },
  { id: 'straight', name: 'Straight', what: '1 to 5 or 2 to 6' },
  { id: 'full', name: 'Full house', what: 'three and two' },
];

/** The best hand the dice make, or null. */
export function handOf(dice) {
  const n = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) n[d]++;
  const top = Math.max(...n);
  if (top === 5) return 'yacht';
  if (top === 4) return 'four';
  if (top === 1 && (!n[1] || !n[6])) return 'straight';
  if (top === 3 && n.includes(2)) return 'full';
  return null;
}

/** What a stake of 1 returns for each hand, the stake included. */
export const PAYS = { yacht: 10, four: 1.5, straight: 1.5, full: 0.75 };
/** The player-favored table. */
export const BOOST_PAYS = { yacht: 10, four: 1.75, straight: 1.5, full: 0.81 };
export const payOf = (dice, pays = PAYS) => pays[handOf(dice)] || 0;
/** Cents paid back for a stake in cents, the stake included. */
export const returnFor = (stake, dice, pays = PAYS) => Math.round(stake * payOf(dice, pays));

// ---- the solver: every position with best play ----
/** Every sorted multiset of k dice, with the number of ordered rolls that make it. */
function multisets(k) {
  const out = [];
  const walk = (dice, from) => {
    if (dice.length === k) {
      let ways = 1;
      for (let i = 0; i < k; i++) ways *= i + 1;
      for (let f = 1; f <= 6; f++) for (let i = 1, c = dice.filter((d) => d === f).length; i <= c; i++) ways /= i;
      out.push({ dice, ways });
      return;
    }
    for (let f = from; f <= 6; f++) walk([...dice, f], f);
  };
  walk([], 1);
  return out;
}
const SETS = [0, 1, 2, 3, 4, 5].map(multisets);
const FIVE = SETS[5];
const INDEX = new Map(FIVE.map((s, i) => [s.dice.join(''), i]));
const keyOf = (dice) => [...dice].sort((a, b) => a - b).join('');
/** For each five-dice hand, its different holds; for each hold, the hands the re-roll can make: [hand, ways out of 6^(5 - held)]. */
let tables = null;
function build() {
  if (tables) return tables;
  const holds = new Map(); // hold key -> outcomes
  for (let k = 0; k <= 5; k++) {
    for (const held of SETS[k]) holds.set(held.dice.join(''), { size: k, outs: SETS[5 - k].map((r) => [INDEX.get(keyOf([...held.dice, ...r.dice])), r.ways]) });
  }
  const byHand = FIVE.map(({ dice }) => {
    const seen = new Set();
    for (let m = 0; m < 32; m++) seen.add(dice.filter((_, i) => m & (1 << i)).join(''));
    return [...seen];
  });
  return (tables = { holds, byHand });
}
/** The value, in stakes, of holding these dice when the hands after the re-roll are worth `next`. */
function holdValue(key, next) {
  const { size, outs } = build().holds.get(key);
  let v = 0;
  for (const [hand, ways] of outs) v += ways * next[hand];
  return v / 6 ** (5 - size);
}
/** values[r][hand]: what a sorted hand is worth with r re-rolls left. start: the value before the first roll. */
export function solve(pays = PAYS) {
  const values = [FIVE.map((s) => payOf(s.dice, pays))];
  for (let r = 1; r <= 2; r++) {
    const memo = new Map();
    const value = (key) => memo.get(key) ?? memo.set(key, holdValue(key, values[r - 1])).get(key);
    values.push(build().byHand.map((keys) => Math.max(...keys.map(value))));
  }
  return { values, start: holdValue('', values[2]) };
}
/** The best dice to hold (as true/false for each die) with `left` re-rolls left (1 or 2). Holding more dice wins a tie. */
export function bestHold(solved, dice, left) {
  let pick = 0;
  let top = -1;
  for (let m = 31; m >= 0; m--) {
    const held = dice.filter((_, i) => m & (1 << i));
    const v = holdValue(keyOf(held), solved.values[left - 1]);
    if (v > top + 1e-12 || (v > top - 1e-12 && held.length > dice.filter((_, i) => pick & (1 << i)).length)) { top = Math.max(top, v); pick = m; }
  }
  return dice.map((_, i) => !!(pick & (1 << i)));
}
export { SETS, keyOf };
