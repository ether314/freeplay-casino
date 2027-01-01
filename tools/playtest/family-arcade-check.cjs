// The arcade family's art and win moment (tools/assets/family_arcade.py, css/families.css, js/fx.js winBanner).
// No browser: it reads the files and checks that
//   - the two WebP files exist, are WebP and have the sizes the generator writes (96 x 96 bezel, 384 x 384 star medal);
//   - every arcade route is in the arcade family and the other families are not (js/families.js);
//   - the bezel is an overlay on the stage's own edge (absolute, no pointer events, no layout change) and the win moment is
//     colour only: no animation is added here, and the existing big-win rays and glow still stop under reduced motion;
//   - winBanner marks an arcade route (.bw-arcade) and shows the star medal there, and leaves the other routes' picture alone.
// Usage: node tools/playtest/family-arcade-check.cjs
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const problems = [];
const check = (ok, msg) => { if (!ok) problems.push(msg); };

// 1. the files
const webpSize = (p) => {
  const b = fs.readFileSync(path.join(ROOT, p));
  check(b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP', `${p} is not a WebP file`);
  // VP8X (extended) keeps its size as 24-bit width-1 and height-1 at byte 24
  check(b.slice(12, 16).toString() === 'VP8X', `${p} is not an extended WebP with an alpha channel`);
  return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
};
const frame = 'assets/family/arcade-frame.webp';
const prize = 'assets/family/arcade-prize.webp';
for (const f of [frame, prize]) check(fs.existsSync(path.join(ROOT, f)), `${f} is missing (run python3 tools/assets/family_arcade.py)`);
if (fs.existsSync(path.join(ROOT, frame))) { const s = webpSize(frame); check(s.w === 96 && s.h === 96, `${frame} is ${s.w} x ${s.h}, not 96 x 96`); }
if (fs.existsSync(path.join(ROOT, prize))) { const s = webpSize(prize); check(s.w === 384 && s.h === 384, `${prize} is ${s.w} x ${s.h}, not 384 x 384`); }

// 2. the family registry
(async () => {
  const { familyOf, FAMILIES } = await import(pathToFileURL(path.join(ROOT, 'js', 'families.js')).href);
  const arcadeIds = FAMILIES.arcade || [];
  check(arcadeIds.length > 0, 'the arcade family lists no route');
  for (const id of ['catch', 'whack', 'stack', 'lockpick', 'gembreaker']) check(familyOf(id) === 'arcade', `${id} is not in the arcade family`);
  check(familyOf('catchboost') === 'arcade', 'a boost route does not follow its base into the arcade family');
  for (const id of ['dice', 'slots', 'blackjack']) check(familyOf(id) !== 'arcade', `${id} wrongly lands in the arcade family`);

  // 3. the bezel and the win moment in css/families.css
  const css = read('css/families.css');
  const bezel = css.match(/\[data-family='arcade'\] \.mg-stage::after \{([^}]*)\}/);
  check(!!bezel, 'css/families.css has no arcade stage bezel rule');
  if (bezel) {
    const body = bezel[1];
    check(/position:\s*absolute/.test(body) && /pointer-events:\s*none/.test(body), 'the bezel must be an absolute overlay with pointer-events none');
    check(/border-image:\s*url\('\.\.\/assets\/family\/arcade-frame\.webp'\)/.test(body), 'the bezel does not use assets/family/arcade-frame.webp');
    check(!/\b(width|height|margin|padding|display|float)\s*:/.test(body), 'the bezel sets a size or box property that could move the stage');
  }
  check(/\.bw\.bw-arcade \.bw-rays\s*\{/.test(css), 'css/families.css has no .bw.bw-arcade .bw-rays rule');
  check(/\.bw\.bw-arcade \.bw-glow\s*\{/.test(css), 'css/families.css has no .bw.bw-arcade .bw-glow rule');
  check(!/(animation|transition|@keyframes)\s*[:\s]/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'css/families.css gained an animation or transition; none is allowed there (layout changes are named exceptions in its header)');

  // the big-win rays and glow still stop under reduced motion (css/app.css)
  check(/prefers-reduced-motion: reduce\) \{ \.bw-rays, \.bw-glow \{ animation: none !important; \} \}/.test(read('css/app.css')), 'the big-win rays and glow no longer stop under reduced motion');

  // 4. winBanner in js/fx.js
  const fx = read('js/fx.js');
  check(/import \{ familyOf \} from '\.\/families\.js';/.test(fx), 'js/fx.js does not import familyOf');
  check(/const arcade = familyOf\(location\.hash\.replace\(\/\^#\\\/\/, ''\)\) === 'arcade';/.test(fx), 'winBanner does not read the arcade family from the route');
  check(/src: arcade \? 'assets\/family\/arcade-prize\.webp' : 'assets\/bullion\/hoard\.webp'/.test(fx), 'winBanner does not swap the win picture for arcade only');
  check(/if \(arcade\) el\.classList\.add\('bw-arcade'\);/.test(fx), 'winBanner does not add the bw-arcade class');

  if (problems.length) {
    console.error(problems.map((p) => `FAIL ${p}`).join('\n'));
    process.exit(1);
  }
  console.log(`family-arcade-check: ok (${arcadeIds.length} arcade routes, 2 WebP files, bezel and win moment wired)`);
})().catch((e) => { console.error(e); process.exit(1); });
