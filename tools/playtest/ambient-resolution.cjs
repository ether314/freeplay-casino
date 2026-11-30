// The ambient backdrop's resolution (art lane, round one hundred and eighty, item DZ). js/fx.js draws the gold dust on a canvas whose backing
// is in CSS pixels, and the browser scales it to the device. This draws the same 44 dust particles (seeded, with the same draw code as
// fx.js's frame) once at CSS resolution and once at device resolution, composites both over the lobby ground, and compares the pixels: the
// 1x backing, scaled bilinearly as the browser scales it, against the full-resolution render. A mean difference of 2 levels of 255 or more
// fails (the premise: the low resolution is invisible). The frame is static (one moment of the animation), so this is the dust's shape only.
//
// Usage: node tools/playtest/ambient-resolution.cjs     (exit 0 when every size and seed is under 2 levels on average)
// Headless, a few seconds. The decision it supports is recorded in docs/lanes/art.md, round 180, item DZ.
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const BAR = 2;
const SIZES = [['390 by 844 at 3x', 390, 844, 3], ['390 by 844 at 2x', 390, 844, 2], ['1280 by 800 at 2x', 1280, 800, 2]];
const SEEDS = [1, 2, 3];
const CODE = `(w, ht, dpr, seed) => {
  let s = seed >>> 0;
  const rnd = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const dust = Array.from({ length: 44 }, () => ({ x: rnd() * w, y: rnd() * ht, r: 1 + rnd() * 3, a: 0.18 + rnd() * 0.45, tw: rnd() * 6.28, hue: rnd() < 0.72 ? 44 : 285 }));
  const draw = (scale) => {
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale); c.height = Math.round(ht * scale);
    const g = c.getContext('2d');
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.globalCompositeOperation = 'lighter';
    for (const p of dust) {
      const a = p.a * (0.6 + 0.4 * Math.sin(p.tw));
      const grad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      grad.addColorStop(0, 'hsla(' + p.hue + ',95%,72%,' + a + ')');
      grad.addColorStop(1, 'hsla(' + p.hue + ',95%,60%,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(p.x, p.y, p.r * 4, 0, 6.283); g.fill();
    }
    return c;
  };
  const over = (src, W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = 'rgb(30,20,40)'; g.fillRect(0, 0, W, H); g.drawImage(src, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
  const W = Math.round(w * dpr), H = Math.round(ht * dpr);
  const a = over(draw(1), W, H);
  const b = over(draw(dpr), W, H);
  let sum = 0, max = 0;
  for (let i = 0; i < a.length; i += 4) for (let k = 0; k < 3; k++) { const d = Math.abs(a[i + k] - b[i + k]); sum += d; if (d > max) max = d; }
  return { mean: sum / (W * H * 3), max };
}`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<!doctype html><html><body></body></html>');
  let fails = 0;
  for (const [label, w, ht, dpr] of SIZES) {
    for (const seed of SEEDS) {
      const r = await page.evaluate(([code, w, ht, dpr, seed]) => (new Function('return ' + code))()(w, ht, dpr, seed), [CODE, w, ht, dpr, seed]);
      const ok = r.mean < BAR;
      if (!ok) fails++;
      console.log(`${label}, seed ${seed}: mean ${r.mean.toFixed(3)} levels, max ${r.max}  ${ok ? 'ok' : 'FAIL'}`);
    }
  }
  console.log(`\n${SIZES.length * SEEDS.length} readings, ${fails} failing. Bar ${BAR} levels on average.`);
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
