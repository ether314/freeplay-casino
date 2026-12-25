// The family win moments (js/fx-families.js, css/fx-families.css, the watcher in js/fx.js). No browser: it reads the files and
// imports the pure part of the module, and checks that
//   - every family in js/families.js has a win moment, each with its own kind of piece, and the six kinds differ;
//   - each size (small, big, mega) plans more pieces than the one before, and an unknown family or size plans nothing;
//   - the routes map to their families (a wheel route is in wheels, a dice route in dice, and so on);
//   - under reduced motion celebrate() adds nothing and never touches the document (the fallback is the static glow);
//   - every piece kind has a CSS rule, every animation it names is defined, the layer takes no pointer events and is hidden
//     under prefers-reduced-motion, and the stylesheet is linked from index.html;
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
  const css = read('css/fx-families.css');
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

  if (problems.length) {
    console.log(`family-fx: ${problems.length} problem(s)`);
    for (const p of problems) console.log(` - ${p}`);
    process.exit(1);
  }
  console.log(`family-fx: ok (${families.length} families, ${TIERS.length} sizes, reduced motion and the watcher checked)`);
})().catch((e) => { console.error(e); process.exit(1); });
