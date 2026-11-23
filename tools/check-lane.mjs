// Runs the games lane's checks in one go and reports each result. Usage:
//   node tools/check-lane.mjs            all checks, including the simulator check (about five minutes)
//   node tools/check-lane.mjs --quick    the static checks only (blurbs, sound names, free-play balance)
// Exits 1 when any check fails.
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const quick = process.argv.includes('--quick');
const checks = [
  ['blurbs agree with the README', 'check-blurbs.mjs'],
  ['sound names exist', 'check-sfx.mjs'],
  ['free-play games never touch the balance', 'check-freeplay.mjs'],
  ['every lobby game has a music track', 'check-tracks.mjs'],
];
if (!quick) checks.push(['every README figure matches its simulator', 'simulate-all.mjs']);

let failed = 0;
for (const [label, file] of checks) {
  try {
    const out = execFileSync(process.execPath, [join(here, file)], { encoding: 'utf8', timeout: 900000, stdio: ['ignore', 'pipe', 'pipe'] });
    console.log(`PASS  ${label}: ${out.trim().split('\n').pop()}`);
  } catch (err) {
    failed++;
    const out = `${err.stdout || ''}${err.stderr || ''}`.trim().split('\n').slice(-3).join(' | ');
    console.log(`FAIL  ${label}: ${out}`);
  }
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
