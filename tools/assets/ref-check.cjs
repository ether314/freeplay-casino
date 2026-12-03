// Checks that every literal art path the code names exists on disk (art lane, 2026-12-03). The rendered checks
// (broken-images.cjs, picture-sizes.cjs) only see the copies a route asks for at the widths they test; a copy that
// a rule names but no route requests at the tested sizes (the 96 px `seven-gem` was one) goes unseen. This reads the
// source text instead.
// Usage: node tools/assets/ref-check.cjs [--verbose]   (run from the repo root). Exit 1 on any missing file.
// Paths built at run time (a template with ${...}, or a string concatenation) cannot be resolved by reading the text;
// they are counted and listed with --verbose, so a reader can see what is not covered.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SOURCES = ['css', 'js', 'index.html'];
const EXT = /\.(webp|png|svg|glb|jpg|jpeg|mp3|ogg|wav|json)$/;

function walk(p, out) {
  const full = path.join(ROOT, p);
  if (!fs.existsSync(full)) return out;
  const st = fs.statSync(full);
  if (st.isFile()) { if (/\.(js|cjs|css|html)$/.test(full)) out.push(full); return out; }
  for (const f of fs.readdirSync(full)) walk(path.join(p, f), out);
  return out;
}

const files = SOURCES.flatMap(s => walk(s, []));
const verbose = process.argv.includes('--verbose');
const found = new Map();   // literal path -> first file that names it
const dynamic = [];        // runtime-built paths, not checked
const PATTERN = /assets\/[A-Za-z0-9_.\/${}()+-]+/g;

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = PATTERN.exec(text))) {
    let raw = m[0].replace(/[.,;:]+$/, '');
    if (!EXT.test(raw)) continue;
    const rel = path.relative(ROOT, file);
    // a template (${...}), a concatenation, or a comment's placeholder (`face-N.webp`, `die-N.png`) is not a literal path
    if (/[${}()+]/.test(raw) || /-N[.-]/.test(raw)) { dynamic.push(`${raw}  (${rel})`); continue; }
    if (!found.has(raw)) found.set(raw, rel);
  }
}

const missing = [];
for (const [p, src] of found) {
  if (!fs.existsSync(path.join(ROOT, p))) missing.push(`${p}  (named in ${src})`);
}

// Gem Rush (round twenty-eight, item 2): the reel's copies are built at run time from the names in js/games/slots.js.
// Read the names from the source (the module is not imported) and check every copy `spriteImg` and the win pictures can request.
const slotsSrc = fs.readFileSync(path.join(ROOT, 'js/games/slots.js'), 'utf8');
// the reel's symbols: spriteImg's copies (the sharp five also take -128); the win pictures: only the -288 copy is requested
const gemNames = new Set();
const gemSprites = slotsSrc.match(/const GEM_SPRITES = (\{[^}]*\})/);
if (gemSprites) for (const [, name] of gemSprites[1].matchAll(/:\s*'([^']+)'/g)) gemNames.add(name);
const winNames = new Set();
const winPictures = slotsSrc.match(/\{ crown: 'crown-halo'[^}]*\}/);
if (winPictures) for (const [, name] of winPictures[0].matchAll(/:\s*'([^']+)'/g)) winNames.add(name);
const SHARP_AT_1X = (slotsSrc.match(/SHARP_AT_1X = new Set\(\[([^\]]*)\]/) || [])[1] || '';
const sharp = new Set([...SHARP_AT_1X.matchAll(/'([^']+)'/g)].map(m => m[1]));
const gemMissing = [];
let gemChecked = 0;
if (!gemNames.size || !winNames.size) gemMissing.push('no Gem Rush names found in js/games/slots.js (the parse failed; fix the check)');
const gemCheck = (name, sizes, what) => {
  const base = `assets/symbols-3d/webp/${name}`;
  for (const s of sizes) {
    gemChecked++;
    if (!fs.existsSync(path.join(ROOT, `${base}${s}.webp`))) gemMissing.push(`${base}${s}.webp  (${what} ${name})`);
  }
};
for (const name of gemNames) gemCheck(name, ['', '-96', '-144', '-192', '-288', ...(sharp.has(name) ? ['-128'] : [])], 'Gem Rush sprite');
for (const name of winNames) gemCheck(name, ['-288'], 'Gem Rush win picture');
console.log(`gem rush: ${gemNames.size} sprite names and ${winNames.size} win pictures, ${gemChecked} copies checked, ${gemMissing.length} missing`);
missing.push(...gemMissing);

// Lobby symbols (round twenty-nine, item 3): js/lobby.js's sym3('name') copies, picked as sym3 picks them (the sharp four take -128).
// The literal names are read from every game and lobby source; a name built at run time is not in this list.
const lobbySrc = fs.readFileSync(path.join(ROOT, 'js/lobby.js'), 'utf8');
const lobbySharp = (lobbySrc.match(/SHARP_AT_1X = new Set\(\[([^\]]*)\]/) || [])[1] || '';
const lobbySharpSet = new Set([...lobbySharp.matchAll(/'([^']+)'/g)].map(m => m[1]));
const sym3Names = new Set();
for (const f of files) for (const [, name] of fs.readFileSync(f, 'utf8').matchAll(/sym3\('([a-z0-9-]+)'/g)) sym3Names.add(name);
const sym3Missing = [];
let sym3Checked = 0;
for (const name of sym3Names) {
  const base = `assets/symbols-3d/webp/${name}`;
  const sizes = lobbySharpSet.has(name) ? ['', '-128', '-192', '-288'] : ['', '-144', '-192', '-288'];
  for (const s of sizes) {
    sym3Checked++;
    if (!fs.existsSync(path.join(ROOT, `${base}${s}.webp`))) sym3Missing.push(`${base}${s}.webp  (lobby sym3 ${name})`);
  }
}
console.log(`lobby symbols: ${sym3Names.size} sym3 names, ${sym3Checked} copies checked, ${sym3Missing.length} missing`);
missing.push(...sym3Missing);

// Dice (round twenty-nine, item 4): the lobby's die(face) copies (-128, -192, -288) for faces 1 to 6, and the dice game's
// faceUrl(n, px) copies: the base, -192 and -256 for faces 1 to 6, and -128 only for the faces in HAS_128 (the rest fall back to -192).
const diceSrc = fs.readFileSync(path.join(ROOT, 'js/dice-faces.js'), 'utf8');
const has128 = [...((diceSrc.match(/HAS_128 = new Set\(\[([^\]]*)\]/) || [])[1] || '').matchAll(/\d+/g)].map(m => Number(m[0]));
const diceMissing = [];
let diceChecked = 0;
if (!has128.length) diceMissing.push('no HAS_128 faces found in js/dice-faces.js (the parse failed; fix the check)');
const dieCheck = (file) => { diceChecked++; if (!fs.existsSync(path.join(ROOT, file))) diceMissing.push(`${file}  (dice copy)`); };
for (let n = 1; n <= 6; n++) {
  for (const s of ['-128', '-192', '-288']) dieCheck(`assets/dice/die-${n}${s}.webp`);
  dieCheck(`assets/dice/face-${n}.webp`);
  dieCheck(`assets/dice/face-${n}-192.webp`);
  dieCheck(`assets/dice/face-${n}-256.webp`);
  if (has128.includes(n)) dieCheck(`assets/dice/face-${n}-128.webp`);
}
console.log(`dice: faces 1 to 6, ${diceChecked} copies checked, ${diceMissing.length} missing`);
missing.push(...diceMissing);

console.log(`ref-check: ${found.size} literal art paths named in ${files.length} source files; ${dynamic.length} built at run time (not checked)`);
if (verbose) for (const d of dynamic) console.log(`  dynamic: ${d}`);
if (missing.length) {
  console.log(`MISSING ${missing.length}:`);
  for (const m of missing) console.log(`  ${m}`);
  process.exit(1);
}
console.log('ok: every literal path exists');
