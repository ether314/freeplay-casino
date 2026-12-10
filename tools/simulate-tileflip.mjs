// Exact check of Tile Flip, two ways. (1) All C(8,3) = 56 three-tile picks of the canonical arrangement. (2) Every distinct arrangement of the four
// symbols over eight tiles (2,520 of them) with the player's picks fixed at tiles 0, 1 and 2, which is what a shuffled board gives the player
// whichever tiles they tap. Both must give the same return. The rule and the pays come from js/games/tileflip-math.js.
import { PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, ARRANGEMENT, TILES, returnFor } from '../js/games/tileflip-math.js';

let picks = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0;
for (let a = 0; a < TILES; a++) for (let b = a + 1; b < TILES; b++) for (let c = b + 1; c < TILES; c++) {
  const f = [ARRANGEMENT[a], ARRANGEMENT[b], ARRANGEMENT[c]];
  picks++;
  back += returnFor(100, f);
  boostBack += returnFor(100, f, BOOST_PAYS);
  wildBack += returnFor(100, f, WILD_PAYS);
  boostWildBack += returnFor(100, f, BOOST_WILD_PAYS);
}
console.log(`three-tile picks: ${picks}`);
console.log(`Tile Flip return: ${((back / 100 / picks) * 100).toFixed(4)}%  (exact over all ${picks} picks; pays ${PAYS.join(', ')} add to ${PAYS.reduce((x, y) => x + y).toFixed(2)})`);
console.log(`Tile Flip Boost return: ${((boostBack / 100 / picks) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')} add to ${BOOST_PAYS.reduce((x, y) => x + y).toFixed(2)})`);

// every distinct arrangement, by permuting the multiset
const seen = new Set();
const arr = [...ARRANGEMENT];
function permute(k) {
  if (k === arr.length) { seen.add(arr.join('')); return; }
  const used = new Set();
  for (let i = k; i < arr.length; i++) {
    if (used.has(arr[i])) continue;
    used.add(arr[i]);
    [arr[k], arr[i]] = [arr[i], arr[k]];
    permute(k + 1);
    [arr[k], arr[i]] = [arr[i], arr[k]];
  }
}
permute(0);
let b2 = 0;
for (const s of seen) b2 += returnFor(100, [Number(s[0]), Number(s[1]), Number(s[2])]);
const r2 = b2 / 100 / seen.size;
const ok = Math.abs(r2 - back / 100 / picks) < 1e-9;
console.log(`arrangements: ${seen.size}; return with the picks fixed at tiles 1 to 3: ${(r2 * 100).toFixed(4)}%  ${ok ? 'ok, the same as above' : 'MISMATCH'}`);
if (!ok || seen.size !== 2520) process.exit(1);
// the Wild tables: the same sum of pays, so the same return
console.log(`Tile Flip Wild return: ${((wildBack / 100 / picks) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')} add to ${WILD_PAYS.reduce((x, y) => x + y).toFixed(2)})`);
console.log(`Tile Flip Boost Wild return: ${((boostWildBack / 100 / picks) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')} add to ${BOOST_WILD_PAYS.reduce((x, y) => x + y).toFixed(2)})`);
if (wildBack !== back || boostWildBack !== boostBack) { console.log('FAIL: a Wild table does not return what its Calm table does'); process.exit(1); }
