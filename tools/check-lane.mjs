// Runs the games lane's checks in one go and reports each result. Usage:
//   node tools/check-lane.mjs            all checks, including the simulator check (about five minutes)
//   node tools/check-lane.mjs --quick    the static checks only (blurbs, sound names, free-play balance, music tracks, lobby ids, deal sleeps after leave, roll and flip ticks, the free-play and blurb self-test)
//   node tools/check-lane.mjs --browser  the headless browser checks too (needs Playwright with Chromium; several minutes)
//   node tools/check-lane.mjs --browser --only=Triple   only the checks whose label contains the text (a run that fits a tool call)
// Exits 1 when any check fails.
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const quick = process.argv.includes('--quick');
const browser = process.argv.includes('--browser');
const checks = [
  ['blurbs agree with the README', 'check-blurbs.mjs'],
  ['sound names exist', 'check-sfx.mjs'],
  ['free-play games never touch the balance', 'check-freeplay.mjs'],
  ['every lobby game has a music track', 'check-tracks.mjs'],
  ['every lobby id is listed once', 'check-unique.mjs'],
  ['a deal stops its sleeps when the player leaves', 'check-deal-leave.mjs'],
  ['the deal-leave check catches planted games', 'check-deal-leave-selftest.mjs'],
  ['a roll or flip plays its own effect, not a tick per step', 'check-roll-flip-tick.mjs'],
  ['the roll-flip tick check catches planted games', 'check-roll-flip-tick-selftest.mjs'],
  ['the free-play, blurb, track, id and sound checks fail when they check nothing', 'check-checks-selftest.mjs'],
];
if (!quick) checks.push(['every README figure matches its simulator', 'simulate-all.mjs']);
const playtest = (file) => join('playtest', file);
if (browser) {
  checks.push(['Double Pick and its boost play', playtest('doublepick.cjs')]);
  checks.push(['Triple Pick and its boost play', playtest('triplepick.cjs')]);
  checks.push(['Blackjack deals and settles', playtest('blackjack.cjs')]);
  checks.push(['Roulette and Pick a Three of Ten play', playtest('roulette-pick.cjs')]);
  checks.push(['free-play routes take presses without errors', playtest('freeplay.cjs')]);
  checks.push(['First Tail and its boost play', playtest('firsttail.cjs')]);
  checks.push(['Coin Pattern and its boost play', playtest('coinpattern.cjs')]);
  checks.push(['Random Walk and its boost play', playtest('walk.cjs')]);
  checks.push(['Three of a Color and its boost play', playtest('threecolor.cjs')]);
  checks.push(['21 Plus Three and its boost play', playtest('plus3.cjs')]);
  checks.push(['Rock Paper Scissors and its boost play', playtest('rps.cjs')]);
  checks.push(['Pick a Suit and its boost play', playtest('picksuit.cjs')]);
  checks.push(['Pick a Color and its boost play', playtest('pickcolor.cjs')]);
}

// --only=<text> runs the checks whose label contains the text, so a long browser run can be split into several calls.
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice('--only='.length).toLowerCase() : '';
const selected = only ? checks.filter(([label]) => label.toLowerCase().includes(only)) : checks;
if (only && selected.length === 0) {
  console.log(`no check's label contains "${only}"`);
  process.exit(2);
}

let failed = 0;
for (const [label, file] of selected) {
  try {
    const out = execFileSync(process.execPath, [join(here, file)], { encoding: 'utf8', timeout: 900000, stdio: ['ignore', 'pipe', 'pipe'] });
    // The browser checks print JSON and exit 0 even when a page reports an error, so read the errors lists too.
    if (/"errors":\s*\[\s*"/.test(out)) throw Object.assign(new Error('page errors'), { stdout: out, stderr: '' });
    console.log(`PASS  ${label}: ${out.trim().split('\n').pop()}`);
  } catch (err) {
    failed++;
    const out = `${err.stdout || ''}${err.stderr || ''}`.trim().split('\n').slice(-3).join(' | ');
    console.log(`FAIL  ${label}: ${out}`);
  }
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
