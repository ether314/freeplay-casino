// Mailbox Mix: six letters (A to F) are put into six mailboxes in a random order (6! = 720 equally likely mixes). Follow each box to the letter inside, and that letter's own box, and so on: the boxes
// fall into loops, called cycles. The number of cycles, 1 to 6, pays: 120 / 274 / 225 / 85 / 15 / 1 mixes (the unsigned Stirling numbers of the first kind). Pays are multiples of the stake (stake back
// inside), exact over all mixes (tools/simulate-mailboxmix.mjs). Pure functions only, so the simulator runs the same code as the game.
export const BOXES = 6;
export const MIXES = 720;

/** Mixes by number of cycles, 1..6 (index 0 is one cycle), counted in tools/simulate-mailboxmix.mjs. */
export const COUNTS = [120, 274, 225, 85, 15, 1];
/** Pay (a multiple of the stake) by cycles 1..6. 96.0000%: 120 x 0.5 + 274 x 0.3 + 225 x 0.6 + 85 x 2 + 15 x 9 + 1 x 109 = 691.2 = 0.96 x 720. */
export const PAYS = [0.5, 0.3, 0.6, 2, 9, 109];
/** The Boost, 102.0000%: 0.16 more on one cycle, 0.3 more on five and 19.5 more on six (120 x 0.16 + 15 x 0.3 + 19.5 = 43.2 more). */
export const BOOST_PAYS = [0.66, 0.3, 0.6, 2, 9.3, 128.5];
/** The Wild table, 96.0000%: one or two cycles (394 mixes in 720) pay nothing and the money moves to the others. */
export const WILD_PAYS = [0, 0, 0.6, 2.4, 9, 217.2];
/** The Boost's Wild table, 102.0000%: 0.3 more on five cycles and 38.7 more on six. */
export const BOOST_WILD_PAYS = [0, 0, 0.6, 2.4, 9.3, 255.9];

/** The loops of a mix (an array of BOXES letters, letter i in box i): arrays of box numbers 0 to 5, each loop starting at its lowest box. */
export function cyclesOf(perm) {
  const seen = new Array(perm.length).fill(false);
  const out = [];
  for (let i = 0; i < perm.length; i++) {
    if (seen[i]) continue;
    const loop = [];
    for (let j = i; !seen[j]; j = perm[j]) { seen[j] = true; loop.push(j); }
    out.push(loop);
  }
  return out;
}
export const cycleCount = (perm) => cyclesOf(perm).length;
/** The boxes to light: the first longest loop, in box order (none when every box holds its own letter). */
export function litAt(perm) {
  let best = [];
  for (const loop of cyclesOf(perm)) if (loop.length > best.length) best = loop;
  return best.length < 2 ? [] : best.slice().sort((a, b) => a - b);
}

/** Units returned for a stake in units (whole ₿) and a mix. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, perm, pays = PAYS) => Math.round(stake * pays[cycleCount(perm) - 1]);

/** Every mix, as arrays of the letters 0 to 5 (Heap's algorithm). */
export function* allMixes() {
  const a = Array.from({ length: BOXES }, (_, i) => i);
  const c = new Array(BOXES).fill(0);
  yield a.slice();
  let i = 0;
  while (i < BOXES) {
    if (c[i] < i) {
      const k = i % 2 ? c[i] : 0;
      [a[k], a[i]] = [a[i], a[k]];
      yield a.slice();
      c[i]++;
      i = 0;
    } else { c[i] = 0; i++; }
  }
}
