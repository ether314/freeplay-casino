#!/usr/bin/env node
// Browser sweep of the lobby tile copies (art lane, queue 179 item 1).
//
// For each tile family (Mines and Breaker) and each box in the density report's view list, this picks the live copy the
// tile's own `image-set(...)` rule serves at that device ratio, and renders it against the family's master in Chromium
// with tools/playtest/tile-render-check.cjs. It prints one row per box: the copy, the box and the PSNR in dB.
//
// Usage (from the repo root): node tools/playtest/tile-sweep.cjs [--family mines|breaker] [--only 263,1.25]
//   --all --strict: every rule (base, phone, band) in turn, one table of exit codes (queue 201 item 3)
// It takes a few minutes for every row; run it in the foreground with a time limit of ten minutes or more.
// Breaker's tile is `center 80%`, Mines is `center`; those positions are read from the rule, not assumed.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const os = require('os');

const ROOT = path.resolve(__dirname, '..', '..');

// Same boxes as backdrop-ladders.py TILE_VIEWS: [css width, css height, dpr]. The height is the tile's 188 px art box.
const VIEWS = [
  [263, 188, 1], [315, 188, 1], [442, 188, 1],
  [263, 188, 1.25], [315, 188, 1.25], [442, 188, 1.25],
  [263, 188, 1.5], [315, 188, 1.5], [442, 188, 1.5],
  [352, 188, 1.25], [282, 188, 1.25], [352, 188, 1.5], [282, 188, 1.5],
  [352, 188, 2], [282, 188, 2],
  [263, 188, 2], [315, 188, 2], [442, 188, 2],
];

// The master each family's copies are cut from, and the lobby rule's selector.
// The wide families (queue 190 to 197): their live copies are designed 3:2 crops that the master's cover cannot be compared with.
// `--full` renders the whole master cut to the tile (600 wide, its own aspect, centred) and scores it against the master, which
// is the number the owner's look-or-sharpness choice in REVIEW.md needs. The live copies are not measured in this mode.
const WIDE = {
  pusher: { master: 'assets/pusher/bg-pusher-1440.png', selector: '.art.art-coinpusher' },
  pegs: { master: 'assets/pegs/bg-pegs-2400.png', selector: '.art.art-pachinko' },
  marbles: { master: 'assets/marbles/bg-marbles-1440.png', selector: '.art.art-marbles' },
  stadium: { master: 'assets/stadium/bg-stadium-2200.png', selector: '.art.art-penalty' },
  gemstack: { master: 'assets/gemstack/bg-gemstack-1440.png', selector: '.art.art-gemstack' },
  lucky: { master: 'assets/lucky/bg-lucky-1440.png', selector: '.art.art-lottery' },
};

const FAMILIES = {
  mines: { master: 'assets/mines/bg-mines-1600.png', selector: '.art.art-mines' },
  breaker: { master: 'assets/breaker/bg-breaker-1440.png', selector: '.art.art-breaker' },
  dice: { master: 'assets/dice/bg-dice-2560.png', selector: '.art.art-dice' },
  memory: { master: 'assets/pairs/bg-pairs-2400.png', selector: '.art.art-memory' },
  keno: { master: 'assets/keno/bg-keno-2000.png', selector: '.art.art-keno' },
  catch: { master: 'assets/catch/bg-catch-2400.png', selector: '.art.art-catch' },
  draw: { master: 'assets/draw/bg-draw-2400.png', selector: '.art.art-reaction' },
  table: { master: 'assets/table/bg-table-2400.png', selector: '.art.art-rl' },
  swap: { master: 'assets/swap/bg-swap-2400.png', selector: '.art.art-gemswap' },
  whack: { master: 'assets/whack/bg-whack-2400.png', selector: '.art.art-whack' },
  // Stadium, Gem Stack and Lucky are not here either (queue 195): their 423 by 282 copies are 3:2 designed crops of 1.1, 0.67 and 0.67 masters (the same reference error as Pusher).
  // Pusher, Pegs and Marbles are not here (queue 190): their live copies are 423 by 282 designed wide crops, a different
  // framing from the 2:3 master (the glow sits high in the wide frame), so the master's cover is the wrong reference and they
  // read 19 to 21 dB. They are measured against no reference until their source is found.
};

function args() {
  const a = process.argv.slice(2);
  const get = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  return { family: get('--family'), only: get('--only'), rule: get('--rule') || 'base', strict: a.includes('--strict'), full: a.includes('--full'), all: a.includes('--all'), floor: Number(get('--floor') || 38) };
}

// The rows each rule serves: the phone line takes the 282 and 352 css boxes, the band the 360 css box at three densities.
function viewsFor(rule) {
  if (rule === 'phone') return [[352, 188, 1], [282, 188, 1], ...VIEWS.filter(([w]) => w === 282 || w === 352)];
  if (rule === 'band') return [[360, 188, 1], [360, 188, 1.25], [360, 188, 1.5]];
  return VIEWS;
}

// [{ d: descriptor, file }] from the first base rule line of the family's selector in css/scene.css.
// The rule line for a selector: the base rule, or the media line that repeats it (`phone` is max-width 600 px, `band` 355 to 370 px).
// The media text is matched by its max-width or min-width part only: the phone lines differ in their minimum (18px for Breaker, 14px for Dice).
const MEDIA = {
  base: /^/,
  phone: /^@media \(max-width:600px\)[^{]*\{ /,
  band: /^@media \(min-width:355px\) and \(max-width:370px\) \{ /,
};

function ruleLine(selector, rule) {
  const css = fs.readFileSync(path.join(ROOT, 'css', 'scene.css'), 'utf8').split('\n');
  return css.find((l) => {
    const m = l.match(MEDIA[rule]);
    // some rules put a gradient before the image-set (Keno's overlay): the line only has to be this selector's background with an image-set in it
    return m && l.slice(m[0].length).startsWith(selector + ' { background: ') && l.includes('image-set(');
  });
}

function liveList(selector, rule) {
  const line = ruleLine(selector, rule);
  if (!line) return [];  // this family has no such media line (Mines has no phone line): the caller says so and skips it
  const body = line.split('image-set(')[1].split(') center')[0];
  const out = [];
  const re = /url\('\.\.\/assets\/([^']+)'\)\s*([\d.]+)x/g;
  let m;
  while ((m = re.exec(body))) out.push({ d: parseFloat(m[2]), file: m[1] });
  return out.sort((x, y) => x.d - y.d);
}

// The position the rule names after `center` (Breaker: `center 80%`); Mines has none and is `center`.
function positionOf(selector, rule) {
  const line = ruleLine(selector, rule);
  // the position follows the image-set's closing bracket: `) center 80% / cover no-repeat` or `) center / cover no-repeat`
  const pos = line.match(/\) (center(?: \d+%)?) \//);
  return pos ? pos[1] : 'center';
}

function measure(copyFile, masterFile, w, h, dpr, pos) {
  const out = execFileSync('node', [
    path.join(ROOT, 'tools', 'playtest', 'tile-render-check.cjs'),
    path.join('assets', copyFile), masterFile, String(w), String(dpr),
    '--height', String(h), '--pos', pos,
  ], { cwd: ROOT, encoding: 'utf8', timeout: 120000 });
  const m = out.match(/([\d.]+) dB/);
  if (!m) throw new Error(`no dB in output for ${copyFile} ${w}x${h}@${dpr}: ${out}`);
  return parseFloat(m[1]);
}

// --all: every rule (base, phone, band) as its own strict pass, one child process each, then one table of exit codes.
// It exits 1 when any pass exits 1. The family filter (--family) and --floor are passed through.
function allMain(family, floor) {
  const { spawnSync } = require('child_process');
  const rules = ['base', 'phone', 'band'];
  let worst = 0;
  console.log('rule\texit\trows\tunder');
  for (const r of rules) {
    const argv = [__filename, '--rule', r, '--strict', '--floor', String(floor)];
    if (family) argv.push('--family', family);
    const res = spawnSync('node', argv, { cwd: ROOT, encoding: 'utf8', timeout: 2400000 });
    const code = res.status === null ? 2 : res.status;
    const tail = (res.stdout || '').trim().split('\n').pop() || '';
    const m = tail.match(/rows: (\d+), under \d+ dB: (\d+)/);
    console.log(`${r}\t${code}\t${m ? m[1] : '?'}\t${m ? m[2] : '?'}`);
    worst = Math.max(worst, code);
  }
  if (worst) process.exitCode = 1;
}

function main() {
  const { family, only, rule, strict, floor, full, all } = args();
  if (all) return allMain(family, floor);
  if (full) return fullMain(family, only, floor, strict);
  if (!MEDIA[rule]) throw new Error(`--rule must be base, phone or band`);
  const fams = family ? [family] : Object.keys(FAMILIES);
  const onlyKey = only ? only.split(',').map(Number) : null;
  let rows = 0;
  let under = 0;
  for (const fam of fams) {
    const { master, selector } = FAMILIES[fam];
    const list = liveList(selector, rule);
    if (!list.length) {
      console.log(`${rule}\t${fam}\tno ${rule} line for ${selector} in css/scene.css: skipped`);
      continue;
    }
    const pos = positionOf(selector, rule);
    for (const [w, h, dpr] of viewsFor(rule)) {
      if (onlyKey && !(onlyKey[0] === w && onlyKey[1] === dpr)) continue;
      const pick = list.find((e) => e.d >= dpr) || list[list.length - 1];
      const db = measure(pick.file, master, w, h, dpr, pos);
      rows++;
      if (db < floor) under++;
      console.log(`${rule}\t${fam}\t${w}x${h}\t${dpr}x\t${pos}\t${pick.file}\t${db.toFixed(2)} dB${db < 38 ? '\tUNDER 38' : ''}`);
    }
  }
  console.log(`rows: ${rows}, under ${floor} dB: ${under}`);
  // --strict: a gate, exits 1 when any printed row reads under the floor (38 dB by default, the floor the queue 175 to 187 readings use; --floor 40 is the control that must fail)
  if (strict && under) process.exitCode = 1;
}

// --full: the whole master cut to 600 wide at its own aspect, scored against the master's cover at each base box (VIEWS).
function fullCut(masterFile, outFile) {
  execFileSync('python3', ['-c', `
import sys
from PIL import Image
m = Image.open(sys.argv[1]).convert('RGB')
W = 600
H = round(W * m.size[1] / m.size[0])
m.resize((W, H), Image.LANCZOS).save(sys.argv[2] + '.png')
`, path.join(ROOT, masterFile), outFile], { cwd: ROOT });
  execFileSync('cwebp', ['-quiet', '-q', '95', '-m', '6', '-sharp_yuv', outFile + '.png', '-o', outFile], { cwd: ROOT });
}

function fullMain(family, only, floor, strict) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tile-full-'));
  const fams = family ? [family] : Object.keys(WIDE);
  const onlyKey = only ? only.split(',').map(Number) : null;
  let rows = 0; let under = 0;
  for (const fam of fams) {
    const { master } = WIDE[fam];
    const out = path.join(tmp, `${fam}-full-600.webp`);
    fullCut(master, out);
    for (const [w, h, dpr] of VIEWS) {
      if (onlyKey && !(onlyKey[0] === w && onlyKey[1] === dpr)) continue;
      const db = measure(path.relative(path.join(ROOT, 'assets'), out), master, w, h, dpr, 'center');
      rows++;
      if (db < floor) under++;
      console.log(`full\t${fam}\t${w}x${h}\t${dpr}x\tfull-600\t${db.toFixed(2)} dB${db < floor ? `\tUNDER ${floor}` : ''}`);
    }
  }
  console.log(`rows: ${rows}, under ${floor} dB: ${under}`);
  if (strict && under) process.exitCode = 1;
}

main();
