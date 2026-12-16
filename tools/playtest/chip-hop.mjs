// Checks the hop of Blackjack's bet stack (js/bj3d-motion.js, used by js/bj3d.js dropChips): it never goes below the cloth, touches the cloth between its
// two hops, the first hop is about 9 mm and the second about 3 mm, and it rests at 0 at both ends. Also checks that bj3d.js really calls it.
//   node tools/playtest/chip-hop.mjs
import { readFileSync } from 'node:fs';
import { CHIP_HOP_MS, chipHop } from '../../js/bj3d-motion.js';

let bad = 0;
const fail = (m) => { bad++; console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

let min = Infinity, peak1 = 0, peak2 = 0, at1 = 0;
for (let k = 0; k <= 1000; k++) {
  const p = k / 1000, v = chipHop(p);
  if (!Number.isFinite(v)) fail(`chipHop(${p}) is ${v}`);
  min = Math.min(min, v);
  if (p < 0.55) { if (v > peak1) { peak1 = v; at1 = p; } } else peak2 = Math.max(peak2, v);
}
if (chipHop(0) !== 0 || chipHop(1) !== 0 || chipHop(-0.2) !== 0 || chipHop(1.4) !== 0) fail('the hop does not rest on the cloth at both ends and outside 0..1');
else ok('rests on the cloth at p = 0, 1 and outside');
if (min < 0) fail(`the stack goes below the cloth (${min})`); else ok('never below the cloth');
if (Math.abs(chipHop(0.55)) > 1e-12) fail(`the stack does not touch the cloth between the hops (${chipHop(0.55)})`); else ok('touches the cloth between its two hops');
if (peak1 < 0.0085 || peak1 > 0.0095) fail(`first hop is ${(peak1 * 1000).toFixed(2)} mm, expected about 9`); else ok(`first hop ${(peak1 * 1000).toFixed(2)} mm at p ${at1.toFixed(3)}`);
if (peak2 < 0.0025 || peak2 > 0.0035) fail(`second hop is ${(peak2 * 1000).toFixed(2)} mm, expected about 3`); else ok(`second hop ${(peak2 * 1000).toFixed(2)} mm`);
if (!(peak2 < peak1 / 2)) fail('the second hop is not much smaller than the first'); else ok('damped: the second hop is under half the first');
if (!(CHIP_HOP_MS >= 200 && CHIP_HOP_MS <= 450)) fail(`hop length ${CHIP_HOP_MS} ms is outside 200 to 450`); else ok(`hop lasts ${CHIP_HOP_MS} ms`);

const src = readFileSync(new URL('../../js/bj3d.js', import.meta.url), 'utf8');
if (!/import \{[^}]*chipHop[^}]*\} from '\.\/bj3d-motion\.js'/.test(src) || !/chipHop\(p\)/.test(src)) fail('js/bj3d.js does not use chipHop');
else ok('js/bj3d.js uses chipHop in dropChips');
if (!/userData\.moving/.test(src)) fail('a stack that slides can still be hopped (no moving flag)'); else ok('a sliding stack is not hopped');
if (bad) { console.log(`${bad} FAILED`); process.exit(1); }
console.log('chip-hop: all good');
