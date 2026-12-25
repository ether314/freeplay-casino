// Proves check-deal-leave.mjs still catches the deal-sleep-runs-after-leave shape. Each case writes a small fixture game into a
// temporary root and runs the checker on it:
//   bare-sleep   an owed-round game whose deal awaits a plain sleep(): the checker must report it and exit 1
//   no-flag      a deal waits on sleepHere(ms, () => !dead) but unmount() never sets dead = true: the checker must report it and exit 1
//   clean        the same deal with unmount() setting dead = true: the checker must exit 0 with no findings
// Further cases pin the masking of comments and literals: a brace in a comment or template literal inside unmount(), a flag named only
// in a string, and a sleep( named only in a comment.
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
  {
    name: 'a brace in a comment in unmount() does not hide a missing flag',
    file: 'commentbrace.js',
    body: owed + "export const game = {\n  mount() { let dead = false; owedRound(); },\n  async deal() { await sleepHere(300, () => !dead); },\n  unmount() { stop(); /* { */ },\n  reset() { dead = true; },\n};\n",
    expect: 'js/games/commentbrace.js: no-flag:',
  },
  {
    name: 'a flag named only inside a string in unmount() does not count',
    file: 'stringflag.js',
    body: owed + "export const game = {\n  mount() { let dead = false; owedRound(); },\n  async deal() { await sleepHere(300, () => !dead); },\n  unmount() { note(\"dead = true\"); },\n};\n",
    expect: 'js/games/stringflag.js: no-flag:',
  },
  {
    name: 'a sleep( named only in a comment is not a bare sleep',
    file: 'commentsleep.js',
    body: owed + "export const game = {\n  mount() { let dead = false; owedRound(); },\n  // the old deal awaited sleep(300) here\n  async deal() { await sleepHere(300, () => !dead); }, /* sleep(900) */\n  unmount() { dead = true; },\n};\n",
    expect: null,
  },
  {
    name: 'a brace in a template literal in unmount() does not end the body early',
    file: 'templatebrace.js',
    body: owed + "export const game = {\n  mount() { let dead = false; owedRound(); },\n  async deal() { await sleepHere(300, () => !dead); },\n  unmount() { log(`}`); dead = true; },\n};\n",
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
