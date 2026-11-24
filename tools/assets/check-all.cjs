// Runs every art-lane guard in turn and prints one line for each and a verdict.
//
//   check-assets.cjs      every referenced asset exists and loads (static, and a crawl of every route)
//   check-3d-flat.cjs     no CSS 3D flip has been flattened by a filter, an opacity and so on
//   check-hero-orbit.cjs  nothing in the lobby hero is cut off by the card's edge
//   check-reels.cjs       the 3D reels and the flat reels land on the symbols the game's own math says
//   check-sharpness.cjs   no raster <img> is stretched past its pixels on a 2x phone screen (every route; the quick run: the lobby)
//   bulb-ring.cjs         (tools/playtest) the Gem Rush bulb ring sits round the outside of the cabinet at 11 widths, and reads lit in both win states (about a minute)
//   weight.cjs            the lobby, three 3D games and Dice stay within their first-load budgets (about 10% over what they measured on 2026-11-23)
//   fingerprint.cjs      (full run only, reported but never failing) routes whose first screen at 390 px differs from tools/assets/fingerprints.json: any lane's change can move a screen, so a moved route is for you to look at, not a failure
//   check-boards.cjs      (full run only, reported but never failing) game boards whose pieces sit on a bare page, by route: a note for the next person to look at
//   check-contrast.cjs    all visible text has at least 4.5:1 (3:1 large) against the pixels behind it: every route and the lobby at 1280 px, and the 28 backdrop routes and the lobby at 320 px (the quick run: eight routes and the lobby)
//
// Usage: node tools/assets/check-all.cjs [--quick]
//   (default)  everything, about 20 minutes: all 146 routes for the first three, three widths for the hero, 3D and flat reels, contrast on all 146 routes at 1280 px
//   --quick    about 3 minutes: the static asset check only, the 3D-flip check on the 14 routes that have one, the hero at 1280 px, the 3D reels only, eight contrast routes
// Exit code 1 if any guard fails; on a failure the tail of that guard's output is printed. Run it from the repo root. Needs Playwright with Chromium.
const { spawnSync } = require('child_process');
const path = require('path');

const quick = process.argv.includes('--quick');
const FLIP_ROUTES = ['coinflip', 'quadheads', 'tripleheads', 'majoritycoins', 'exactlytwo', 'coinmatch3', 'mixedcoins', 'doubleheads', 'tailseven', 'headsred', 'headshigh', 'memory', 'blackjack', 'baccarat'];
// first-load weight limits in KB (gzipped, as nginx.conf serves): about 10% above what each measured on 2026-11-24, so a new 1 MB asset or an eager import of a big library fails here.
// slots (base Gem Rush) is 1,237 KB since its machine pictures became WebP (2026-11-24; they were 3,860 KB as PNG); the limit is about 10% above that.
// The JavaScript on every route grew from about 398 KB (2026-11-23) to 507 KB as the other lanes merged their games and features (main.js still imports every game statically: see the lazy-loading item in docs/lanes/art.md), so the limits moved with it; the art itself (the sprites, 206 KB on the lobby) did not grow.
const WEIGHT_ROUTES = ['-', 'vaultrush', 'gemhd', 'gem3d', 'blackjack', 'dice', 'slots'];
// the Dice limit is 680 KB (2026-11-24): the Dice route measures 646 KB on main and on an export of main from before this session's changes, so the other lanes' games grew it; the lazy-loading item is the fix
// the lobby limit is 1,680 KB since the Blackjack tile's card pictures (`assets/machine/blackjack-card.webp`, 37 KB at three times the size, 2026-11-24): the lobby measured 1,604 KB without them and 1,641 KB with them
const WEIGHT_BUDGET = '--budget=-:1680,vaultrush:1600,gemhd:1600,gem3d:1100,blackjack:1100,dice:680,slots:1360';
// the routes whose scenes were drawn on 2026-11-23, run at a tablet width too (768): the cover crops and the hero's container breakpoints behave differently there
const SCENE_ROUTES = ['catch', 'stack', 'whack', 'memory', 'reaction', 'mines', 'keno', 'lottery', 'gemstack', 'gembreaker', 'plinko', 'crash', 'horses', 'baccarat'];
const CONTRAST_ROUTES = ['baccarat', 'dragontiger', 'dice', 'hilo', 'plinko', 'marbles', 'pachinko', 'horses'];
const steps = [
  { name: 'assets', script: 'check-assets.cjs', args: quick ? ['--static'] : [] },
  { name: '3d-flat', script: 'check-3d-flat.cjs', args: quick ? FLIP_ROUTES : [] },
  { name: 'hero-orbit', script: 'check-hero-orbit.cjs', args: quick ? ['1280'] : [] },
  { name: 'reels', script: 'check-reels.cjs', args: quick ? ['--3d'] : [] },
  { name: 'bulb-ring', script: '../playtest/bulb-ring.cjs', args: [] }, // the Gem Rush bulb ring (tools/playtest): about a minute, and it runs on the quick run too
  ...(quick ? [] : [{ name: 'fingerprint', script: 'fingerprint.cjs', args: ['--check'], soft: true }]), // takes about 3 minutes; moved routes are listed, and are a prompt to look, not a failure
  { name: 'sharpness', script: 'check-sharpness.cjs', args: quick ? ['-'] : [] }, // about 2 minutes for every route
  // the 3D tables at a device pixel ratio of 3: four are sharp, and three (358 px, about 1.0 to 1.15 million device px at 3x) stay at 2x on purpose (js/three-kit.js),
  // so this is a note that names them, never a failure (art lane)
  { name: 'sharp-3x', script: 'check-sharpness.cjs', args: ['--dpr=3', '--width=390', 'roulette', 'blackjack', 'rouletteboost', 'gem3d'], soft: true },
  ...(quick ? [] : [{ name: 'boards', script: 'check-boards.cjs', args: ['--strict'], soft: true }]), // about 5 minutes; bare boards are listed as a note, and do not fail the run
  { name: 'weight', script: 'weight.cjs', args: ['--wait=3500', WEIGHT_BUDGET, ...WEIGHT_ROUTES] },
  // the lobby on a 3x phone loads the 3x copies (the sprites at 384 px, the velvet at 1024 px for 2.5x and up): 1,849 KB on 2026-11-24, so the limit is about 10% above that (art lane)
  { name: 'weight-3x', script: 'weight.cjs', args: ['--dpr=3', '--wait=3500', '--budget=-:2040', '-'] },
  { name: 'contrast', script: 'check-contrast.cjs', args: quick ? CONTRAST_ROUTES : ['--all'] }, // the full run measures every route, about 7 minutes
  ...(quick ? [] : [{ name: 'contrast-320', script: 'check-contrast.cjs', args: ['--width=320'] }]), // the narrowest supported width
  ...(quick ? [] : [{ name: 'contrast-768', script: 'check-contrast.cjs', args: ['--width=768', ...SCENE_ROUTES] }]), // a tablet
  // the lobby is about 9,700 px tall, and its tiles sit on this lane's backdrops: measure all of it (the id - is the lobby)
  { name: 'lobby-1280', script: 'check-contrast.cjs', args: ['--width=1280', '--height=12000', '-'] },
  ...(quick ? [] : [{ name: 'lobby-320', script: 'check-contrast.cjs', args: ['--width=320', '--height=12000', '-'] }]),
  ...(quick ? [] : [{ name: 'lobby-768', script: 'check-contrast.cjs', args: ['--width=768', '--height=12000', '-'] }]),
];

let failed = 0;
const t0 = Date.now();
for (const step of steps) {
  const t = Date.now();
  const r = spawnSync('node', [path.join(__dirname, step.script), ...step.args], { encoding: 'utf8', timeout: 25 * 60 * 1000, maxBuffer: 64 * 1024 * 1024 });
  const secs = Math.round((Date.now() - t) / 1000);
  const lines = (r.stdout || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const ok = r.status === 0;
  if (!ok && !step.soft) failed++;
  console.log(`${ok ? 'ok  ' : step.soft ? 'note' : 'FAIL'} ${step.name.padEnd(11)} ${String(secs).padStart(4)} s  ${lines[lines.length - 1] || (r.error ? String(r.error.message) : '(no output)')}`);
  if (!ok) {
    for (const l of lines.slice(step.soft ? -30 : -12)) console.log('       ' + l);
    if (r.stderr) for (const l of r.stderr.trim().split('\n').slice(-6)) console.log('       ' + l);
  }
}
console.log(failed ? `${failed} of ${steps.length} guards FAILED (${Math.round((Date.now() - t0) / 1000)} s)` : `all ${steps.length} guards passed (${Math.round((Date.now() - t0) / 1000)} s)`);
process.exit(failed ? 1 : 0);
