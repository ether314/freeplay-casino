// SUPERSEDED (art lane, 2026-12-10, queue 573 item 156): matching by base name misses the copies a template builds, and it exits 1 listing 348 files, 59 of which a crawl of every route proves the pages request (e.g. `topaz-224.webp`).
// For what no page loads, crawl and list: `VIEWS=... ACT=1 LOG=/tmp/seen.json node tools/playtest/route-requests.cjs`, then `python3 tools/assets/unrequested-assets.py /tmp/seen.json`. This script is kept for its KEEP list.
// Asset files that no code or tool mentions (art lane, 2026-11-24). Run from the repo root: node tools/assets/unused-assets.cjs
//
// Many files are named at run time, so an asset is matched by its base name: the name without its extension, and without the variant suffixes the art uses
// (-192 for the 192 px copy the slots' 3x phone reels use, -288 for the 288 px copy, -halo and -seal for the Seven Sins' extra pictures, -win for a win glow, -burst for the slots' star, -halo-288). A base name found
// anywhere in js/, css/, index.html or tools/ counts as used. Words in docs/ do not count: a note about a file is not a reference to it.
//
// Exit 0 when every asset is mentioned. The code searched: js/, css/, tools/, assets/vendor/ and the root's html, js and manifest files. Exit 1 when any is not; the list is printed, and each one is either deleted (after a look at it) or kept with a
// reason in docs/lanes/art.md. Files in KEEP are kept on purpose: a licence notice, or a source a tool builds other assets from.
const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const KEEP = {
  'assets/3d/gem-amethyst.glb': 'a source: tools/assets/symbols-studio.py builds the gem sprites from the gem .glb files (ruby, emerald, topaz, amethyst, diamond)',
  'assets/3d/gem-emerald.glb': 'a source: tools/assets/symbols-studio.py builds the gem sprites from the gem .glb files (ruby, emerald, topaz, amethyst, diamond)',
  'assets/3d/gem-topaz.glb': 'a source: tools/assets/symbols-studio.py builds the gem sprites from the gem .glb files (ruby, emerald, topaz, amethyst, diamond)',
  'assets/fonts/LILITA-ONE-OFL.txt': 'the licence notice for assets/fonts/lilita-one.woff2',
  'assets/vendor/matter/LICENSE': 'the licence of the vendored physics library',
  'assets/vendor/three/LICENSE': 'the licence of the vendored three.js',
};
const SKIP = /\.(txt|md)$|LICENSE$/;
const CODE_DIRS = ['js', 'css', 'tools', 'assets/vendor'];
// the root files and the manifest a page names assets in (index.html, root scripts, assets/manifest.webmanifest)
const CODE_FILES = [
  ...fs.readdirSync(ROOT).filter((f) => /\.(html|js|webmanifest|json)$/.test(f) && fs.statSync(path.join(ROOT, f)).isFile()).map((f) => path.join(ROOT, f)),
  // the web app manifest lives in assets/ (it names the icons)
  ...fs.readdirSync(path.join(ROOT, 'assets')).filter((f) => /\.(webmanifest|json)$/.test(f)).map((f) => path.join(ROOT, 'assets', f)),
];
const TEXT = /\.(js|mjs|cjs|css|html|py|sh|json|webmanifest)$/;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

// the text of every code file, joined once: a base name is searched in it
const codeText = [...CODE_DIRS.flatMap((d) => walk(path.join(ROOT, d))).filter((f) => TEXT.test(f)), ...CODE_FILES]
  .filter((f) => fs.existsSync(f))
  .map((f) => fs.readFileSync(f, 'utf8'))
  .join('\n');

// the base name of an asset: no extension, then the variant suffixes stripped (repeatedly)
function baseName(file) {
  let s = path.basename(file, path.extname(file));
  for (let i = 0; i < 3; i++) s = s.replace(/-(192|288|halo|seal|win|burst)$/, '');
  return s;
}

const assets = walk(path.join(ROOT, 'assets')).map((f) => path.relative(ROOT, f).split(path.sep).join('/'));
const unused = [];
for (const rel of assets) {
  if (SKIP.test(rel) || KEEP[rel]) continue;
  const base = baseName(rel);
  if (base.length < 3) continue; // too short to search for without matching everything
  // a numbered file (face-6, die-2) is used when the code builds its name from a template (`face-${face}.png`): the stem before the number, then `${`
  const stem = base.replace(/\d+$/, '');
  const templated = stem !== base && codeText.includes(stem + '${');
  if (!codeText.includes(base) && !templated) unused.push(rel);
}
console.log(`assets checked: ${assets.length}; kept by reason: ${Object.keys(KEEP).length}; not mentioned by any code or tool: ${unused.length}`);
for (const u of unused) console.log('UNUSED ' + u);
process.exitCode = unused.length ? 1 : 0;
