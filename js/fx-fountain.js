// A bottom-anchored coin fountain for the games whose result line and balance must stay readable (Let It Ride and its Boost).
// coinShower (js/fx.js) sizes a canvas to the whole window, so its coins paint over the result line and the balance. This
// variant starts its canvas under the rows it is given to keep clear, so the coins rise and fall only below them. It plays
// the same 'coins' effect as coinShower, and it leaves js/fx.js untouched: every other game keeps coinShower.
import { h, reducedMotion } from './ui.js';
import { sfx } from './audio.js';
import { loadWinArt } from './fx.js';

const coinGold = new Image();
coinGold.src = 'assets/bullion/coin-gold.webp';
const ready = (img) => img.complete && img.naturalWidth > 0;

// The viewport y just under the lowest of the rows to keep clear, or 0 when none of them is on screen.
export function clearBelow(rows, gap = 6) {
  let top = 0;
  for (const el of rows) {
    if (!el || !el.isConnected) continue;
    const r = el.getBoundingClientRect();
    if (r.height > 0) top = Math.max(top, r.bottom + gap);
  }
  return top;
}

// keepClear: elements the coins must not cover (the result line, the balance). count and ms set the size and the run length.
export function coinFountain(keepClear = [], { count = 80, ms = 5200 } = {}) {
  sfx('coins', count);
  if (reducedMotion()) return;
  const top = clearBelow(keepClear);
  const height = Math.round(innerHeight - top);
  if (height < 40) return; // the rows fill the window: nothing to throw under them
  const canvas = h('canvas', { class: 'fx-canvas fx-fountain', 'aria-hidden': 'true' });
  canvas.style.top = `${Math.round(top)}px`; // the fixed canvas keeps its bottom and sides; coins above its top edge are not drawn
  canvas.width = innerWidth;
  canvas.height = height;
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const { silver, bar: ingot } = loadWinArt();
  // gold, silver and bars in turn, the same mix as coinShower
  const mix = [coinGold, silver, coinGold, ingot, coinGold, silver, coinGold];
  const coins = Array.from({ length: count }, (_, i) => {
    const left = i % 2 === 0;
    return {
      x: left ? -10 : canvas.width + 10,
      y: canvas.height * (0.55 + Math.random() * 0.5),
      vx: (left ? 1 : -1) * (3 + Math.random() * 7),
      vy: -(8 + Math.random() * 11),
      size: 24 + Math.random() * 26,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.2,
      spin: Math.random() * 6.28,
      vs: 0.1 + Math.random() * 0.18,
      delay: Math.random() * (ms / 10),
      pic: mix[i % mix.length],
    };
  });
  const t0 = performance.now();
  let last = t0;
  (function frame(now) {
    const dt = Math.min(2, (now - last) / 16.7);
    last = now;
    g.clearRect(0, 0, canvas.width, canvas.height);
    let alive = 0;
    for (const c of coins) {
      if (now - t0 < c.delay) {
        alive++;
        continue;
      }
      c.vy += 0.42 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      c.spin += c.vs * dt;
      if (c.y < canvas.height + 80) alive++;
      g.save();
      g.translate(c.x, c.y);
      g.rotate(c.rot);
      const bar = c.pic === ingot;
      if (!bar) g.scale(Math.max(0.14, Math.abs(Math.cos(c.spin))), 1); // a coin turns over as it flies; a bar only tumbles
      if (ready(c.pic)) {
        const w = bar ? c.size * 1.8 : c.size; // the bar's picture is three by two
        const tall = bar ? c.size * 1.2 : c.size;
        g.drawImage(c.pic, -w / 2, -tall / 2, w, tall);
      } else {
        g.fillStyle = c.pic === silver ? '#cfd6e2' : '#f7c948';
        g.beginPath();
        g.arc(0, 0, c.size / 2.4, 0, 6.283);
        g.fill();
      }
      g.restore();
    }
    if (alive && now - t0 < ms) requestAnimationFrame(frame);
    else canvas.remove();
  })(t0);
}
