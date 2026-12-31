// Measures the machine art (assets/machine) at the device box each page draws it in, not at the copy's native size (art lane, queue 400 item 1).
// The machine copies are not square (a lightbar strip is 320 by 15, a sheen 48 by 15, a logo 288 by 72), and win-psnr.py squashes every copy to a square,
// so this measures them in their own shape: the copy and its reference are both resampled to the device box the picture takes on the page, then compared.
// The reference is the PNG master where one exists (the lossy webp masters are not the truth: see queue 398 item 3), else the webp master.
// The game screens draw most machine art as CSS backgrounds (some on ::before and ::after): an image-set is resolved as the browser does (the smallest
// candidate at or above the device ratio, else the largest), and the box is the element's (or pseudo-element's computed) box times the device ratio;
// background-size is applied (contain, cover, a size pair, or auto).
// Usage: node tools/playtest/machine-draws.cjs
// Env: ROUTES (route ids, comma list; '' is the lobby; default 'lobby,slots,slotsboost,gem3d'),
//      VIEWS (WxH@DPR list; default '1280x800@1,1280x800@2,390x844@2,768x1024@2'; the last is the 601 to 900 px band; 'devices' is the list of real screens below, 21 views, about 12 minutes).
// Exits 1 if any copy reads under 39 dB or cannot be measured. A copy the idle pages never draw (a big-win picture) is not listed.
// An unnumbered master with no PNG (a lossy webp the page draws as is) is listed as skipped: its own webp is the only reference, so it has no measure.
const http = require('http'), fs = require('fs'), path = require('path');
const { spawnSync, execSync } = require('child_process');
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const { chromiumOptions } = require('../chromium.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
const ROUTES = (process.env.ROUTES ?? 'lobby,slots,slotsboost,gem3d').split(',').map((r) => (r === 'lobby' ? '' : r));
// VIEWS=devices reads the screens people actually use (queue 573 item 82, art lane, 2026-12-08): phones upright (375 by 667 at 2x, 390 by 844 and 430 by 932 and 360 by 800 at 3x, 412 by 915 at 2.625x and 3.5x),
// phones held sideways (844 by 390 at 3x, 915 by 412 at 2.625x, 667 by 375 at 2x), tablets (768 by 1024, 820 by 1180, 1024 by 1366 and 800 by 1280 at 2x), and laptops and desktops (1920 by 1080 at 1x and 2x, 1366 by 768 at 1x,
// 1536 by 864 at 1.25x, 1280 by 720 at 1.5x, 1440 by 900 and 1512 by 982 at 2x, 2560 by 1440 at 1.5x)
const DEVICES = '375x667@2,390x844@3,430x932@3,360x800@3,412x915@2.625,412x915@3.5,844x390@3,915x412@2.625,667x375@2,768x1024@2,820x1180@2,1024x1366@2,800x1280@2,1920x1080@1,1366x768@1,1536x864@1.25,1280x720@1.5,1440x900@2,1512x982@2,2560x1440@1.5,1920x1080@2';
// queue 588 item 2 (art lane): VIEWS=phones4x is the three common phones at density 4 (the 4x copies, where the sub-41 logo and the portrait
// backdrop were found), so the next game-screen sweep is one command.
const PHONES4X = '360x800@4,390x844@4,430x932@4';
const VIEWS = (process.env.VIEWS === 'devices' ? DEVICES : process.env.VIEWS === 'phones4x' ? PHONES4X : (process.env.VIEWS ?? '1280x800@1,1280x800@2,390x844@2,768x1024@2')).split(',');
// queue 584 item 3 (art lane): REPORT=<file> also writes every line printed here to that file, and a final MIN_DB line with the lowest reading,
// so a device sweep leaves one file behind; stdout is unchanged.
const REPORT = process.env.REPORT ?? '';
const REPORT_LINES = [];
const _log = console.log.bind(console);
console.log = (...a) => { _log(...a); if (REPORT) REPORT_LINES.push(a.map(String).join(' ')); };
function writeReport() {
  if (!REPORT) return;
  const found = REPORT_LINES.join('\n').match(/: ([0-9]+\.[0-9]) dB/g) ?? [];
  const values = found.map((m) => parseFloat(m.slice(2)));
  if (values.length) REPORT_LINES.push(`MIN_DB ${Math.min(...values).toFixed(1)} over ${values.length} readings`);
  require('fs').writeFileSync(REPORT, REPORT_LINES.join('\n') + '\n');
}
process.on('exit', writeReport);
const STATE = process.env.STATE ?? ''; // lowbet: press Lower bet six times first, so the TOTAL BET stack shows one coin (the coin-stack-1 copies)
const BAR = 39;
const WIN = path.join(__dirname, 'win-psnr.py');

// Runs in the page: every machine-art picture drawn now, with its candidate density and its device box.
const DRAWN = () => {
  const out = [];
  const DPR = window.devicePixelRatio || 1;
  // queue 664 item 1 (art lane): a short selector for the element, printed after the dB value so a copy's drawing element can be named: tag, its classes, and its parent's classes
  const selOf = (el) => { const c = (e) => (e && e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : ''); return el.tagName.toLowerCase() + c(el) + (el.parentElement ? ' < ' + el.parentElement.tagName.toLowerCase() + c(el.parentElement) : ''); };
  // splits a computed background list at its top-level commas (an image-set's own commas stay inside)
  const topSplit = (s) => { const parts = []; let depth = 0, cur = ''; for (const ch of s) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) parts.push(cur.trim()); return parts; };
  const choose = (bg) => {
    let cands;
    if (/image-set\(/.test(bg)) cands = [...bg.matchAll(/url\("?([^")]+)"?\)\s*([\d.]+)dppx/g)].map((m) => ({ u: m[1], x: parseFloat(m[2]) }));
    else cands = [...bg.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => ({ u: m[1], x: 1 }));
    cands = cands.filter((c) => /\/assets\/machine\//.test(c.u)).sort((a, b) => a.x - b.x);
    if (!cands.length) return null;
    return cands.find((c) => c.x >= DPR) || cands[cands.length - 1];
  };
  for (const el of document.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    for (const pseudo of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pseudo);
      if (!cs.backgroundImage || cs.backgroundImage === 'none' || !/\/assets\/machine\//.test(cs.backgroundImage)) continue;
      // a pseudo-element's computed size is in layout units: a transform on its owner (the cabinet and the spin button are scaled to fit) shrinks it on screen
      const sx = el.offsetWidth ? r.width / el.offsetWidth : 1, sy = el.offsetHeight ? r.height / el.offsetHeight : 1;
      // each layer of a background list has its own size and repeat, cycled when the lists are shorter than the layers
      const sizes = topSplit(cs.backgroundSize), reps = topSplit(cs.backgroundRepeat);
      topSplit(cs.backgroundImage).forEach((layer, i) => {
        if (!/\/assets\/machine\//.test(layer)) return;
        const c = choose(layer);
        if (!c) return;
        let w = r.width, h = r.height;
        if (pseudo) { const pw = parseFloat(cs.width), ph = parseFloat(cs.height); if (pw > 0) w = pw * sx; if (ph > 0) h = ph * sy; }
        if (w <= 0 || h <= 0) return;
        const bm = /blur\(([\d.]+)px\)/.exec(cs.filter || ''); // a CSS blur is in layout units too, so it takes the owner's scale
        out.push({ f: c.u.split('/').pop().split('?')[0], x: c.x, dpr: DPR, bw: w * DPR, bh: h * DPR, size: sizes[i % sizes.length], rep: reps[i % reps.length], blur: bm ? parseFloat(bm[1]) * sx * DPR : 0, kind: pseudo || 'bg' });
      });
    }
  }
  for (const i of document.querySelectorAll('img')) {
    const src = i.currentSrc || '';
    // the lobby's symbol pictures (queue 408 item 3) are measured the same way: their copies sit in assets/symbols-3d/webp, their masters in assets/symbols-3d
    const machine = /\/assets\/machine\//.test(src), symbol = /\/assets\/symbols-3d\/webp\//.test(src);
    if (!machine && !symbol) {
      // queue 572 (art lane, 2026-12-05): an img with no chosen candidate at read time was dropped here without a count, so a copy could leave the report unseen;
      // it is now reported as NOT MEASURED and fails the run
      const asked = `${i.getAttribute('src') || ''} ${i.getAttribute('srcset') || ''}`;
      if (!src && /\/assets\/(machine|symbols-3d\/webp)\//.test(asked)) out.push({ f: (i.getAttribute('src') || '?').split('/').pop().split('?')[0], unloaded: true });
      continue;
    }
    const r = i.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    // queue 573 item 55 (art lane, 2026-12-08): the bounding rectangle of a tilted picture is wider than the picture (a 92 px lobby sprite tilted 10 degrees reads 106.6 px), but the browser
    // draws the copy at the layout size times the scale of the transforms (a rotation does not scale), so a rectangle wider than the computed size times the scales up the tree (transform
    // scale, the `scale` property and CSS `zoom`, which the Gem Rush stage uses to fit the cabinet) is read at that size. A rectangle that is not wider is the box, as it always was.
    let sc = 1; for (let n = i; n && n.nodeType === 1; n = n.parentElement) { const c = getComputedStyle(n), t = c.transform; if (t && t !== 'none') { const m = new DOMMatrix(t); sc *= Math.hypot(m.a, m.b) || 1; } if (c.scale && c.scale !== 'none') sc *= parseFloat(c.scale) || 1; sc *= parseFloat(c.zoom) || 1; }
    const cs = getComputedStyle(i), lw = parseFloat(cs.width), lh = parseFloat(cs.height);
    const bw = lw > 0 && r.width > lw * sc + 0.5 ? lw * sc : r.width, bh = lh > 0 && r.height > lh * sc + 0.5 ? lh * sc : r.height;
    out.push({ f: src.split('/').pop().split('?')[0], dir: symbol ? 'symbols-3d/webp' : 'machine', x: 1, dpr: DPR, bw: bw * DPR, bh: bh * DPR, size: 'img', rep: 'no-repeat', kind: 'img', sel: selOf(i) });
  }
  return out;
};

// Python, run once per batch: the drawn box of each picture from the copy's natural size and the background-size rule, then the PSNR of the copy and its reference, both at that box.
const PY = `
import importlib.util, json, os, re, sys
import numpy as np
from PIL import Image, ImageFilter
REPO, WIN = sys.argv[1], sys.argv[2]
spec = importlib.util.spec_from_file_location('wp', WIN); wp = importlib.util.module_from_spec(spec); spec.loader.exec_module(wp)
gp_spec = importlib.util.spec_from_file_location('gp', os.path.join(REPO, 'tools', 'assets', 'stage-gem-1x-pooled.py')); gp = importlib.util.module_from_spec(gp_spec); gp_spec.loader.exec_module(gp)  # truth(): the 1x picture's contact shadows and pools, before its encode
truth_cache = {}
def load_box(path, W, H, blur=0):
    im = (path if isinstance(path, Image.Image) else Image.open(path)).convert('RGBa').resize((W, H), Image.LANCZOS)
    if blur > 0:  # the element's CSS blur acts on premultiplied colour, as the browser blurs it, on the copy and its reference alike
        im = Image.merge('RGBa', [c.filter(ImageFilter.GaussianBlur(radius=blur)) for c in im.split()])
    im = im.convert('RGBA')
    bg = Image.new('RGBA', (W, H), wp.BG)
    return np.asarray(Image.alpha_composite(bg, im).convert('RGB')).astype(float)
def box_for(nat, x, dpr, bw, bh, size):
    iw, ih = nat[0] * dpr / x, nat[1] * dpr / x
    s = size.strip()
    if s == 'contain': k = min(bw / iw, bh / ih); return iw * k, ih * k
    if s == 'cover': k = max(bw / iw, bh / ih); return iw * k, ih * k
    if s == 'img': return bw, bh
    parts = s.split()
    if len(parts) == 2:
        def dim(p, full, intr):
            if p == 'auto': return intr
            if p.endswith('%'): return full * float(p[:-1]) / 100
            if p.endswith('px'): return float(p[:-2]) * dpr
            return full
        return dim(parts[0], bw, iw), dim(parts[1], bh, ih)
    if s == 'auto': return iw, ih
    return bw, bh
items = json.load(sys.stdin)
out = []
for it in items:
    f = it['f']; cdir = it.get('dir', 'machine'); mdir = 'symbols-3d' if cdir.startswith('symbols-3d') else 'machine'; copy = os.path.join(REPO, 'assets', cdir, f)
    if not os.path.exists(copy): out.append({'f': f, 'err': 'missing copy'}); continue
    nat = Image.open(copy).size
    W, H = box_for(nat, it['x'], it['dpr'], it['bw'], it['bh'], it['size'])  # 'auto' is the copy's own size, so a tiled auto layer draws at it too
    W, H = max(1, round(W)), max(1, round(H))
    stem = re.sub(r'-q\\d+\\.webp$', '.webp', f)  # a quality tag names the same picture: spin-gem-384-q95 is spin-gem-384
    base = re.sub(r'(-\\d+)?\\.webp$', '', stem)
    png = os.path.join(REPO, 'assets', mdir, base + '.png')
    numbered = os.path.join(REPO, 'assets', mdir, f[:-len('.webp')] + '.png')  # a numbered copy with its own render (reel-velvet-1024.png) is measured against that render, not the unnumbered master
    if os.path.exists(numbered): png = numbered
    cut_from = {'spin-gem-904.webp': 'spin-gem-960.png', 'spin-gem-boost-904.webp': 'spin-gem-boost-960.png'}  # the 904 SPIN faces are cut from their 960 renders (queue 407 item 9), not the 560 master
    if f in cut_from and os.path.exists(os.path.join(REPO, 'assets', 'machine', cut_from[f])): png = os.path.join(REPO, 'assets', 'machine', cut_from[f])
    ref_from = {'tile-gem-rush-224-145.webp': 'tile-gem-rush.png', 'spin-gem-bar-600.webp': 'spin-gem.png', 'spin-gem-boost-bar-600.webp': 'spin-gem-boost.png', 'spin-sheen-bar-256.webp': 'spin-sheen.png', 'spin-sheen-boost-bar-256.webp': 'spin-sheen-boost.webp', 'spin-gem-bar-760.webp': 'spin-gem.png', 'spin-gem-boost-bar-760.webp': 'spin-gem-boost.png', 'spin-sheen-bar-320.webp': 'spin-sheen.png', 'spin-sheen-boost-bar-320.webp': 'spin-sheen-boost.webp', 'spin-gem-bar-900.webp': 'spin-gem.png', 'spin-gem-boost-bar-900.webp': 'spin-gem-boost.png', 'spin-sheen-bar-376.webp': 'spin-sheen.png', 'spin-sheen-boost-bar-376.webp': 'spin-sheen-boost.webp', 'spin-gem-bar-1060.webp': 'spin-gem.png', 'spin-gem-boost-bar-1060.webp': 'spin-gem-boost.png', 'spin-sheen-bar-448.webp': 'spin-sheen.png', 'spin-sheen-boost-bar-448.webp': 'spin-sheen-boost.webp', 'spin-gem-bar-1290.webp': 'spin-gem.png', 'spin-gem-boost-bar-1290.webp': 'spin-gem-boost.png', 'spin-sheen-bar-540.webp': 'spin-sheen.png', 'spin-sheen-boost-bar-540.webp': 'spin-sheen-boost.webp', 'spin-gem-bar-1500.webp': 'spin-gem.png', 'spin-gem-boost-bar-1500.webp': 'spin-gem-boost.png', 'spin-sheen-bar-640.webp': 'spin-sheen.png', 'spin-sheen-boost-bar-640.webp': 'spin-sheen-boost.webp', 'spin-gem-bar-1780.webp': 'spin-gem.png', 'spin-gem-boost-bar-1780.webp': 'spin-gem-boost.png', 'spin-gem-bar-2100.webp': 'spin-gem.png', 'spin-gem-boost-bar-2100.webp': 'spin-gem-boost.png', 'spin-gem-bar-660.webp': 'spin-gem.png', 'spin-gem-boost-bar-660.webp': 'spin-gem-boost.png', 'spin-gem-bar-2400.webp': 'spin-gem.png', 'spin-gem-boost-bar-2400.webp': 'spin-gem-boost.png'}  # the stretched bar copies (queue 430 items 12 and 16) are measured against the master tools/assets/spin-bar-copies.py resamples; the boost sheen has no PNG, so its webp master is the reference
    if f in ref_from and os.path.exists(os.path.join(REPO, 'assets', 'machine', ref_from[f])): png = os.path.join(REPO, 'assets', 'machine', ref_from[f])
    master = os.path.join(REPO, 'assets', mdir, base + '.webp')
    if not os.path.exists(master) and cdir.startswith('symbols-3d'): master = os.path.join(REPO, 'assets', cdir, base + '.webp')  # a gem symbol has no PNG master: its copies are cut from its 384 webp (seven-gem.webp in webp/)
    if not os.path.exists(png) and f == base + '.webp':
        out.append({'f': f, 'skip': 'a master with no PNG: its own webp is the only reference, so it is not measured'}); continue
    pooled = f == 'stage-gem.webp' and os.path.exists(png)  # the 1x backdrop's reference is the PNG with the caustic pools on it, as the picture is shipped (queue 401 item 2)
    ref = png if os.path.exists(png) else master
    if not pooled and not os.path.exists(ref): out.append({'f': f, 'err': 'no reference (' + base + ')'}); continue
    bl = it.get('blur', 0)
    if pooled and png not in truth_cache: truth_cache[png] = gp.truth(png, True)
    ref_im = truth_cache[png] if pooled else ref
    v = wp.psnr(load_box(copy, W, H, bl), load_box(ref_im, W, H, bl))
    out.append({'f': f, 'box': [W, H], 'db': round(v, 2), 'ref': ('pooled ' + os.path.basename(png)) if pooled else os.path.basename(ref)})
print(json.dumps(out))
`;

srv.listen(0, '127.0.0.1', async () => {
  const port = srv.address().port;
  const b = await chromium.launch({ ...chromiumOptions(), args: ['--no-sandbox'] });
  const seen = new Map(); // key -> { item, where }
  const pageErrors = [];
  const notLoaded = []; // queue 572: a reel picture with no chosen candidate at read time (see DRAWN)
  for (const view of VIEWS) {
    const [size, dpr] = view.split('@');
    const [W, H] = size.split('x');
    for (const route of ROUTES) {
      const label = route || 'lobby';
      const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +dpr });
      const pg = await ctx.newPage();
      pg.on('pageerror', (e) => pageErrors.push(`${label} ${view}: ${e}`));
      await pg.goto(`http://127.0.0.1:${port}/#/${route}`, { waitUntil: 'load' });
      await pg.waitForTimeout(4000);
      for (let y = 0; y < 12; y++) { await pg.mouse.wheel(0, 700); await pg.waitForTimeout(250); }
      await pg.waitForTimeout(800);
      if ((STATE === 'lowbet' || STATE === 'midbet' || STATE === 'highbet') && route) { for (let k = 0; k < 6; k++) await pg.locator('button.step[aria-label="Lower bet"]').first().click(); for (let k = 0; k < ({ midbet: 2, highbet: 6 }[STATE] ?? 0); k++) await pg.locator('button.step[aria-label="Raise bet"]').first().click(); await pg.waitForTimeout(600); }
      // queue 953 (shared tooling, art lane): BOOST=1 puts the boost class on the machine's stage, the state a bonus spin gives, so the boost sheen and cover
      // can be read without a spin; the class is the one the CSS keys on (`.stage.machine-gem-rush.boost`). Idle reads are unchanged when BOOST is unset.
      if (process.env.BOOST === '1' && route) { await pg.evaluate(() => { const st = document.querySelector('.stage.machine-gem-rush'); if (st) st.classList.add('boost'); }); await pg.waitForTimeout(600); }
      // queue 1107 (shared tooling, art lane): PAYTABLE=1 opens the route's Paytable by its own button (the link button labelled "Paytable") before the
      // pictures are read, so the dialog's icons (the sprite gems at the Paytable's 48 CSS px) are measured with the page. Unset, nothing changes.
      if (process.env.PAYTABLE === '1' && route) { await pg.locator('button.link', { hasText: /^Paytable$/ }).first().click(); await pg.waitForTimeout(900); }
      // queue 989 (shared tooling, art lane): WIN=1 puts the Gem Rush win pictures on the first three reel cells of each symbol that has one, the same attributes
      // js/games/slots.js sets on a win (its lines 432 to 470): src = the 288 halo, srcset = the 64 (not crown), 128 (the four halos with one) and 288 copies, then the master at 384.
      // The map and the ladder are copied from slots.js (WIN_128, NO_64, GEM_WIN_PICTURES). Unset, nothing changes.
      // queue 1010 (art lane, shared tooling): WIN=1 now applies the game's own win sizes. The constants are read from js/games/slots.js
      // (lines 34 to 145, the reel and win tables), evaluated here, and passed to the page, so the harness's win request is the game's request.
      if (process.env.WIN === '1' && route) { const gameWin = (() => {
        const lines = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'js', 'games', 'slots.js'), 'utf8').split('\n');
        // the tables run from the first `const REEL_CLASSES` to the line before `const TOP_SYMBOLS` (queue 1046: a fixed line range drifted)
        const from = lines.findIndex((l) => l.startsWith('const REEL_CLASSES')), to = lines.findIndex((l) => l.startsWith('const TOP_SYMBOLS'));
        return new Function(lines.slice(from, to).join('\n').replace(/^export /gm, '') + '\nreturn { WIN_PHONE_SIZES, WIN_BAND_SIZES, WIN_GROUP, WIN_SIZES, WIN_STAR_TABLET_SIZES, WIN_CROWN_PHONE_SIZES, WIN_PHONE_1X_SIZES };')();
      })(); await pg.evaluate((gw) => {
        const PICS = { crown: 'crown-halo', star: 'star-burst', seven: 'seven-halo', cherry: 'ruby-halo', lemon: 'topaz-halo', grape: 'amethyst-halo', bell: 'emerald-halo', bar: 'bars-halo', diamond: 'diamond-halo' };
        const WIN_128 = new Set(['emerald-halo', 'topaz-halo', 'ruby-halo', 'amethyst-halo', 'crown-halo']);
        const NO_64 = new Set(['crown-halo']);
        const seen = {};
        for (const el of document.querySelectorAll('.strip img[data-sym]')) {
          const name = PICS[el.dataset.sym]; if (!name) continue;
          seen[el.dataset.sym] = (seen[el.dataset.sym] || 0) + 1; if (seen[el.dataset.sym] > 3) continue;
          const base = `assets/symbols-3d/webp/${name}`;
          const picture = `${base}-288.webp`;
          const ladder = [name.endsWith('-halo') && !NO_64.has(name) ? `${base}-64.webp 64w` : null, WIN_128.has(name) ? `${base}-128.webp 128w` : null, name === 'star-burst' ? `${base}-304.webp 304w` : null, `${picture} 288w`, `${base}.webp 384w`].filter(Boolean).join(', ');
          el.removeAttribute('srcset'); el.src = picture; el.srcset = ladder; el.classList.add('win');
          // the game's win sizes: the phone and band requests ahead of the reel's own `sizes` (the reel's value is kept once, as the game does)
          const winBands = [el.dataset.sym === 'crown' ? gw.WIN_CROWN_PHONE_SIZES : '', gw.WIN_PHONE_1X_SIZES, gw.WIN_PHONE_SIZES, el.dataset.sym === 'star' ? gw.WIN_STAR_TABLET_SIZES : '', gw.WIN_BAND_SIZES[gw.WIN_GROUP[el.dataset.sym]]].filter(Boolean).join(', ');
          el.dataset.reelSizes ??= el.getAttribute('sizes') ?? '';
          el.setAttribute('sizes', el.dataset.reelSizes ? `${winBands}, ${el.dataset.reelSizes}` : winBands);
        }
      }, gameWin); await pg.waitForTimeout(600); }
      // queue 572: a picture takes its candidate once it is in the page, so wait for each one (8 s at most) before the read; any left is NOT MEASURED
      await pg.waitForFunction(() => [...document.querySelectorAll('img')].every((i) => !/\/assets\/(machine|symbols-3d\/webp)\//.test(`${i.getAttribute('src') || ''} ${i.getAttribute('srcset') || ''}`) || !!i.currentSrc), null, { timeout: 8000 }).catch(() => {});
      const drawn = await pg.evaluate(DRAWN);
      await ctx.close();
      for (const d of drawn.filter((d) => d.unloaded)) notLoaded.push(`${d.f} (${label} ${size}@${dpr})`);
      const copies = drawn.filter((d) => !d.unloaded && /\.webp$/.test(d.f));
      for (const d of drawn.filter((d) => !d.unloaded && !/\.webp$/.test(d.f))) console.log(`   NOT MEASURED (queue 709 item 1, not a .webp name): ${d.f} at ${d.bw}x${d.bh} px (${label} ${size} at ${dpr}x, sel ${d.sel || '?'})`);
      console.log(`== ${label} at ${size} at ${dpr}x: ${drawn.length} machine pictures drawn, ${copies.length} copies`);
      for (const d of copies) {
        const key = `${d.f} ${Math.round(d.bw)}x${Math.round(d.bh)} ${d.size}`;
        if (!seen.has(key)) seen.set(key, { item: d, where: `${label} ${size}@${dpr}` });
      }
    }
  }
  await b.close();
  srv.close();
  const items = [...seen.values()].map((s) => ({ ...s.item, where: s.where }));
  const py = spawnSync('python3', ['-I', '-c', PY, ROOT, WIN], { input: JSON.stringify(items), encoding: 'utf8', maxBuffer: 1 << 26 });
  if (py.status !== 0) { console.log('python failed:\n' + (py.stderr || '').slice(-2000)); process.exit(1); }
  let under = 0, unmeasured = 0, skipped = 0;
  const results = JSON.parse(py.stdout.trim().split('\n').pop());
  results.forEach((r, i) => {
    const w = items[i].where;
    if (r.skip) { skipped++; console.log(`   ${r.f}: skipped (${r.skip})  ${w}`); return; }
    if (r.err || r.db === undefined) { unmeasured++; console.log(`   ${r.f}: NOT MEASURED (${r.err})  ${w}`); return; }
    const flag = r.db < BAR ? '  UNDER THE BAR' : '';
    if (r.db < BAR) under++;
    const tile = items[i].rep && items[i].rep !== 'no-repeat' ? ', tiled' : '';
    const blur = items[i].blur ? `, blur ${items[i].blur.toFixed(1)} px` : '';
    const sel = items[i].sel ? ` [sel: ${items[i].sel}]` : '';
    console.log(`   ${r.f} at ${r.box[0]}x${r.box[1]} px (${w}, ${items[i].size}${tile}${blur}, ref ${r.ref}): ${r.db.toFixed(1)} dB${flag}${sel}`);
  });
  for (const n of notLoaded) console.log(`   ${n}: NOT MEASURED (no chosen candidate at read time)`);
  for (const e of pageErrors) console.log(`page error: ${e}`);
  const n = items.length;
  if (unmeasured || notLoaded.length || under || pageErrors.length) {
    console.log(`RESULT: ${under} copies under 39 dB, ${unmeasured + notLoaded.length} not measured, ${pageErrors.length} page errors (of ${n} copy and box pairs; ${skipped} masters with no PNG skipped)`);
    process.exit(1);
  }
  console.log(`RESULT: every measured machine copy at its drawn box at or above 39 dB (${n - skipped} pairs; ${skipped} masters with no PNG skipped)`);
  process.exit(0);
});
