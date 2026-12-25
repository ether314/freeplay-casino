// Proves check-deal-leave.mjs still catches the deal-sleep-runs-after-leave shape. Each case writes a small fixture game into a
// temporary root and runs the checker on it:
//   bare-sleep   an owed-round game whose deal awaits a plain sleep(): the checker must report it and exit 1
//   no-flag      a deal waits on sleepHere(ms, () => !dead) but unmount() never sets dead = true: the checker must report it and exit 1
//   clean        the same deal with unmount() setting dead = true: the checker must exit 0 with no findings
// The fixtures live in the OS temp directory and are removed afterwards; the repo is not touched.
// Usage: node tools/check-deal-leave-selftest.mjs   (exit 1 when any case fails)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const checker = path.join(here, 'check-deal-leave.mjs');

const owed = "import { owedRound } from './owed.js';\n";
const cases = [
  {
    name: 'bare sleep in an owed-round game',
    file: 'bad.js',
    body: `${owed}export const game = {\n  mount() { owedRound(); },\n  async deal() { await sleep(300); },\n  unmount() {},\n};\n`,
    expect: 'js/games/bad.js: bare-sleep:',
  },
  {
    name: 'sleepHere waits on a flag that unmount() never sets',
    file: 'noflag.js',
    body: `${owed}export const game = {\n  mount() { let dead = false; owedRound(); },\n  async deal() { await sleepHere(300, () => !dead); },\n  unmount() {},\n};\n`,
    expect: 'js/games/noflag.js: no-flag:',
  },
  {
    name: 'sleepHere with a flag that unmount() sets',
    file: 'good.js',
    body: `${owed}export const game = {\n  mount() { let dead = false; owedRound(); },\n  async deal() { await sleepHere(300, () => !dead); },\n  unmount() { dead = true; },\n};\n`,
    expect: null,
  },
];

let failed = 0;
for (const c of cases) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'deal-leave-selftest-'));
  try {
    fs.mkdirSync(path.join(root, 'js', 'games'), { recursive: true });
    fs.writeFileSync(path.join(root, 'js', 'games', c.file), c.body);
    let out = '';
    let code = 0;
    try {
      out = execFileSync(process.execPath, [checker, root], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (err) {
      out = String(err.stdout || '');
      code = err.status ?? 1;
    }
    const ok = c.expect
      ? code === 1 && out.includes(c.expect)
      : code === 0 && out.includes('0 finding(s)');
    if (ok) {
      console.log(`PASS  ${c.name}`);
    } else {
      failed++;
      console.log(`FAIL  ${c.name}: exit ${code}, output: ${out.trim().split('\n').slice(-3).join(' | ')}`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
console.log(failed ? `deal-leave selftest: ${failed} of ${cases.length} case(s) failed` : `deal-leave selftest: ${cases.length} case(s) passed`);
process.exit(failed ? 1 : 0);
