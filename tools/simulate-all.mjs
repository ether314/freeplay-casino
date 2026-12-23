// Runs every tools/simulate-*.mjs and checks that the exact figures in its README row appear in its output.
// Usage: node tools/simulate-all.mjs [name-filter]
//   PASS      every exact percentage in the README row (a figure with a decimal point) is in the simulator's output
//   NOFIGURE  the README row gives no exact figure, so there is nothing to compare
//   FAIL      a README figure is not in the output at its own precision: the claim and the simulator disagree (or the output format changed)
//   ERROR     the simulator exited non-zero or took longer than the limit
//   SAMPLED   the README figures come from a long sampled run (the row says "simulated:"), which a short run cannot reproduce digit for digit; the
//             simulator's own tolerance check must pass (with --boost too when the row names it). Re-run it with --long after changing the game.
// Each simulator runs in its own process with a time limit, so one slow enumeration cannot stall the rest.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const LIMIT_MS = 180000;
const filter = process.argv[2] || '';

// README rows that name a simulator; collect the claim text of each row.
const rows = readFileSync(join(root, 'README.md'), 'utf8').split('\n').filter((l) => l.startsWith('|') && l.includes('tools/simulate-'));
// A row's claim is its third table cell (name | what it is | claim). Rows that cite more than two simulators are summary
// rows, such as the Boost Dice row's list of every simulator; their figures belong to no single simulator, so they are skipped.
const claimCell = (r) => r.split('|')[3] || '';
const simsIn = (r) => new Set([...r.matchAll(/tools\/(simulate-[\w-]+\.mjs)/g)].map((m) => m[1]));
const claimsFor = (name) => rows.filter((r) => simsIn(r).has(name) && simsIn(r).size <= 2).map(claimCell);

const names = readdirSync(join(here))
  .filter((f) => /^simulate-.*\.mjs$/.test(f) && f !== 'simulate-all.mjs' && f.includes(filter))
  .sort();

const tally = { PASS: 0, SAMPLED: 0, NOFIGURE: 0, FAIL: 0, ERROR: 0 };
for (const file of names) {
  const claims = claimsFor(file);
  // Exact figures: a percentage with a decimal point, e.g. 96.0000% or 101.98%. Skip rounded ones like "about 99%".
  const figures = [...new Set(claims.flatMap((c) => [...c.matchAll(/(\d+\.\d+)%/g)].map((m) => m[1])))];
  let out = '';
  let status;
  const sampled = claims.some((c) => c.includes('simulated:'));
  const run = (args) => execFileSync(process.execPath, [join(here, file), ...args], { cwd: root, encoding: 'utf8', timeout: LIMIT_MS, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    out = run([]);
    if (sampled && claims.some((c) => c.includes('--boost'))) out += run(['--boost']);
  } catch (err) {
    status = 'ERROR';
    out = String(err.stdout || '') + String(err.stderr || '');
    console.log(`ERROR     ${file}: ${err.signal === 'SIGTERM' ? `timed out after ${LIMIT_MS / 1000}s` : `exit ${err.status}`}`);
    tally.ERROR++;
    continue;
  }
  if (sampled) {
    console.log(`SAMPLED   ${file}: within its own tolerance (README, long run: ${figures.join(', ')}%)`);
    tally.SAMPLED++;
    continue;
  }
  if (figures.length === 0) {
    console.log(`NOFIGURE  ${file}: no exact figure in the README row`);
    tally.NOFIGURE++;
    continue;
  }
  // A README figure is compared at its own precision: the simulator's value rounded to the same number of decimals must equal it.
  const printed = [...out.matchAll(/(\d+\.\d+)/g)].map((m) => m[1]);
  const found = (f) => {
    const d = f.split('.')[1].length;
    return printed.some((x) => Number(x).toFixed(d) === f);
  };
  const missing = figures.filter((f) => !found(f));
  if (missing.length === 0) {
    console.log(`PASS      ${file}: ${figures.join(', ')}%`);
    tally.PASS++;
  } else {
    console.log(`FAIL      ${file}: README says ${missing.join(', ')}%, output does not contain it`);
    tally.FAIL++;
  }
}
console.log(`\n${names.length} simulators: ${tally.PASS} pass, ${tally.SAMPLED} sampled, ${tally.FAIL} fail, ${tally.NOFIGURE} no exact figure, ${tally.ERROR} error`);
