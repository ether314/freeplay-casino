// Frog Pond's board is a rendered pond (art lane, 2026-12-31). A static check, no browser: the picture exists as a WebP of the size the
// board needs, css/frogpondskin.css paints it on .frg-board, and the generator that makes it derives the repo root from its own path.
// Without the change the picture is missing and the rule is absent, so this check fails on the base commit.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const fail = [];
const check = (ok, msg) => { if (!ok) fail.push(msg); };

const webp = path.join(ROOT, 'assets', 'pieces', 'pond.webp');
check(fs.existsSync(webp), 'assets/pieces/pond.webp is missing');
if (fs.existsSync(webp)) {
  const b = fs.readFileSync(webp);
  check(b.length > 1000 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP', 'pond.webp is not a WebP file');
  // VP8X (extended) header: canvas width-1 and height-1 are 24-bit little-endian at bytes 24 and 27
  if (b.toString('ascii', 12, 16) === 'VP8X') {
    const w = 1 + b.readUIntLE(24, 3);
    const h = 1 + b.readUIntLE(27, 3);
    check(w >= 680 && h >= 380, `pond.webp is ${w}x${h}, expected at least 680x380`);
  } else {
    check(false, 'pond.webp has no VP8X header to read its size from');
  }
}

const css = fs.readFileSync(path.join(ROOT, 'css', 'frogpondskin.css'), 'utf8');
check(/html body \.game \.frg-board\s*\{[^}]*url\('\.\.\/assets\/pieces\/pond\.webp'\)/.test(css), 'css/frogpondskin.css does not paint pond.webp on .frg-board');

const gen = path.join(ROOT, 'tools', 'assets', 'frog-pond-water.py');
check(fs.existsSync(gen), 'tools/assets/frog-pond-water.py is missing');
if (fs.existsSync(gen)) {
  const src = fs.readFileSync(gen, 'utf8');
  check(!/\/root\/|\/home\/|\/tmp\//.test(src), 'the generator hard-codes an absolute path');
}

if (fail.length) {
  console.error('frogpond-scene FAILED:\n - ' + fail.join('\n - '));
  process.exit(1);
}
console.log('frogpond-scene: pond backdrop present, sized and painted on .frg-board');
