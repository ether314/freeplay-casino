// The family win moments (js/fx-families.js, css/fx-families.css, the watcher in js/fx.js). No browser: it reads the files and
// imports the pure part of the module, and checks that
//   - every family in js/families.js has a win moment, each with its own kind of piece, and the six kinds differ;
//   - each size (small, big, mega) plans more pieces than the one before, and an unknown family or size plans nothing;
//   - the routes map to their families (a wheel route is in wheels, a dice route in dice, and so on);
//   - under reduced motion celebrate() adds nothing and never touches the document (the fallback is the static glow);
//   - every piece kind has a CSS rule, every animation it names is defined, the layer takes no pointer events and is hidden
//     under prefers-reduced-motion, and the stylesheet is linked from index.html;
//   - each piece kind is a rendered WebP, assets/family/fx-<kind>.webp, twice the size of its CSS box; its .fxf-<kind>.fxf-art rule draws
//     that file and no other, and its .fxf-<kind> rule keeps a CSS-drawn piece for while the picture is not there;
//     (what the pictures show, and the switch between the two in a browser: tools/playtest/family-fx-art.cjs);
//   - the watcher in js/fx.js sends a family route to celebrate(), keeps the coin shower only for routes with no family, and
//     still reads reducedMotion() for the celebration.
// Usage: node tools/playtest/family-fx.cjs   (exit 0 when every check passes)
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const problems = [];
const check = (ok, msg) => { if (!ok) problems.push(msg); };

// [width, height] in pixels of a WebP file (simple lossy, lossless or extended), or null when it is not one
function webpSize(buf) {
  if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const type = buf.toString('ascii', 12, 16);
  if (type === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  if (type === 'VP8L') { const b = buf.readUInt32LE(21); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1]; }
  if (type === 'VP8X') return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  return null;
}

(async () => {
  const fx = await import(pathToFileURL(path.join(ROOT, 'js', 'fx-families.js')).href);
  const fam = await import(pathToFileURL(path.join(ROOT, 'js', 'families.js')).href);
  const { planFor, celebrate, SPEC, TIERS, REMOVE_MS } = fx;
  const families = Object.keys(fam.FAMILIES);

  // 1. every family has a win moment, with its own kind of piece
  check(families.length > 0, 'js/families.js lists no family');
  for (const f of families) check(SPEC[f] && SPEC[f].piece, `family ${f} has no win moment in js/fx-families.js`);
  for (const f of Object.keys(SPEC)) check(families.includes(f), `SPEC lists ${f}, which is not a family in js/families.js`);
  const kinds = families.map((f) => SPEC[f] && SPEC[f].piece);
  check(new Set(kinds).size === kinds.length, `two families share a piece kind: ${kinds.join(', ')}`);

  // 2. sizes: more pieces at each size, every piece is of its family's kind, and every number is finite
  for (const f of families) {
    const counts = TIERS.map((t) => planFor(f, t, () => 0.5).length);
    check(counts[0] < counts[1] && counts[1] < counts[2], `${f} sizes do not grow: ${counts.join(' < ')}`);
    for (const t of TIERS) {
      const pieces = planFor(f, t, () => 0.25);
      check(pieces.every((p) => p.kind === SPEC[f].piece), `${f} ${t} has a piece of another kind`);
      check(pieces.every((p) => [p.x, p.y, p.dx, p.dy, p.rot, p.delay].every((v) => Number.isFinite(v) && v >= -1000)), `${f} ${t} has a non-finite piece value`);
      check(pieces.every((p) => p.delay >= 0 && p.delay <= 1000), `${f} ${t} has a delay outside 0-1000 ms`);
    }
  }
  check(planFor('nope', 'small').length === 0, 'an unknown family plans pieces');
  check(planFor('cards', 'huge').length === 0, 'an unknown size plans pieces');

  // 3. the routes: the family of each named route
  for (const [id, f] of [['wheel', 'wheels'], ['dice', 'dice'], ['slots', 'slots'], ['catch', 'arcade'], ['blackjack', 'cards'], ['tileflip', 'numbers']]) {
    check(fam.familyOf(id) === f, `${id} is not in the ${f} family`);
  }

  // 4. reduced motion: nothing is added and the document is never touched
  const trap = { getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 200 }; } };
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, get() { throw new Error('document touched under reduced motion'); } });
  let out;
  try { out = celebrate(trap, 'cards', 'mega', true); } catch (e) { problems.push(`reduced motion: ${e.message}`); out = 'threw'; }
  if (saved) Object.defineProperty(globalThis, 'document', saved); else delete globalThis.document;
  check(out === null, 'reduced motion: celebrate() did not return null');
  check(celebrate(null, 'cards', 'small', false) === null, 'no stage: celebrate() did not return null');
  check(celebrate(trap, 'nope', 'small', false) === null, 'unknown family: celebrate() did not return null');

  // 5. the stylesheet: every piece kind has a rule, every animation it names exists, the layer takes no pointer events
  const css = read('css/fx-families.css').replace(/\/\*[\s\S]*?\*\//g, ''); // a URL or rule left in a comment counts for nothing
  for (const f of families) {
    const kind = SPEC[f] && SPEC[f].piece;
    check(kind && css.includes(`.fxf-${kind} {`), `css/fx-families.css has no rule for .fxf-${kind}`);
    check(kind && css.includes(`@keyframes fxf-${kind} {`), `css/fx-families.css has no keyframes fxf-${kind}`);
  }
  // every piece must finish before the layer is removed: its delay plus its CSS animation duration <= REMOVE_MS
  for (const f of families) {
    const kind = SPEC[f] && SPEC[f].piece;
    const rule = css.match(new RegExp(`\\.fxf-${kind} \\{[^}]*?animation:\\s*fxf-[a-z]+\\s+([\\d.]+)s`));
    if (!rule) { problems.push(`css/fx-families.css has no animation duration for .fxf-${kind}`); continue; }
    const dur = Math.round(Number(rule[1]) * 1000);
    for (const t of TIERS) {
      const worst = Math.max(...planFor(f, t, () => 0.999).map((p) => p.delay));
      check(worst + dur <= REMOVE_MS, `${f} ${t}: last piece ends at ${worst + dur} ms, after the layer is removed at ${REMOVE_MS} ms`);
    }
  }
  const names = [...css.matchAll(/animation:\s*(fxf-[a-z]+)/g)].map((m) => m[1]);
  for (const n of names) check(css.includes(`@keyframes ${n} {`), `animation ${n} has no @keyframes`);
  const layer = css.match(/\.fxf-layer \{[^}]*\}/);
  check(layer && /position:\s*fixed/.test(layer[0]) && /pointer-events:\s*none/.test(layer[0]), 'the .fxf-layer rule is not fixed with pointer-events: none');
  check(/@media \(prefers-reduced-motion: reduce\) \{ \.fxf-layer \{ display: none; \} \}/.test(css), 'css/fx-families.css does not hide the layer under reduced motion');
  check(read('index.html').includes('href="css/fx-families.css"'), 'index.html does not link css/fx-families.css');

  // 6. the watcher in js/fx.js
  const fxjs = read('js/fx.js');
  check(/import \{ celebrate \} from '\.\/fx-families\.js';/.test(fxjs), 'js/fx.js does not import celebrate');
  check(/if \(family && tier && \(tier === 'small' \|\| !bigShown\)\) celebrate\(document\.getElementById\('main'\), family, tier, reducedMotion\(\)\);/.test(fxjs), 'js/fx.js does not send a family route to celebrate() with reducedMotion()');
  check(/if \(!family\) \{\s*coinShower\(/.test(fxjs), 'js/fx.js keeps the coin shower for family routes');
  check(/ret >= stake \* 30 \? 'mega' : ret >= stake \* 10 \? 'big' : 'small'/.test(fxjs), 'js/fx.js does not map 3x/10x/30x to small/big/mega');

  // 7. the sprites: each piece kind is drawn from its own rendered WebP, assets/family/fx-<kind>.webp, at twice its CSS box
  //    (so it stays sharp on a 2x screen). The .fxf-art rule, set once the picture has loaded, names that file; the plain rule draws the
  //    piece in CSS, so a picture that has not loaded leaves no hole
  const jsSrc = read('js/fx-families.js');
  for (const f of families) {
    const kind = SPEC[f] && SPEC[f].piece;
    if (!kind) continue;
    const file = `assets/family/fx-${kind}.webp`;
    if (!fs.existsSync(path.join(ROOT, file))) { problems.push(`${file} is missing: the ${f} win moment has no rendered sprite`); continue; }
    const size = webpSize(fs.readFileSync(path.join(ROOT, file)));
    const base = (css.match(new RegExp(`\\.fxf-${kind} \\{[^}]*\\}`)) || [''])[0];
    const art = (css.match(new RegExp(`\\.fxf-${kind}\\.fxf-art \\{[^}]*\\}`)) || [''])[0];
    const box = base.match(/width:\s*(\d+)px;\s*height:\s*(\d+)px/);
    check(box, `css/fx-families.css has no width and height for .fxf-${kind}`);
    check(size, `${file} is not a WebP file`);
    if (box && size) check(size[0] === 2 * Number(box[1]) && size[1] === 2 * Number(box[2]), `${file} is ${size.join('x')} px, not twice the ${box[1]}x${box[2]} box of .fxf-${kind}`);
    check(art.includes(`url(../${file})`), `the .fxf-${kind}.fxf-art rule does not draw from ${file}`);
    check((art.match(/url\(/g) || []).length === 1, `the .fxf-${kind}.fxf-art rule does not name exactly one picture`);
    check(!/(^|[\s;{])(width|height|margin):/.test(art), `the .fxf-${kind}.fxf-art rule changes the piece's box`);
    check(/background:/.test(base) && !base.includes('url('), `the .fxf-${kind} rule has no CSS-drawn piece to show while ${file} is not there`);
  }
  check(/typeof Image !== 'undefined'/.test(jsSrc) && /fxf-art/.test(jsSrc), 'js/fx-families.js does not preload the sprites and mark the pieces that can show one');

  if (problems.length) {
    console.log(`family-fx: ${problems.length} problem(s)`);
    for (const p of problems) console.log(` - ${p}`);
    process.exit(1);
  }
  console.log(`family-fx: ok (${families.length} families, ${TIERS.length} sizes, reduced motion and the watcher checked)`);
})().catch((e) => { console.error(e); process.exit(1); });
