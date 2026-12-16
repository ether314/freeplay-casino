// Pack Rip's light show: one canvas laid over the stage that draws sparks, stars, confetti and turning rays of light, for the tear, the charge
// before a rare card and the reveal itself. It runs only while something is on screen (one requestAnimationFrame loop that stops itself), it
// draws nothing with reduced motion on (the caller skips it, and `enabled()` says so), and it keeps no state between packs.
import { reducedMotion } from '../ui.js';

export const enabled = () => !reducedMotion();
/** The light each rarity gives off, rarest last. */
export const RARITY_LIGHT = ['#d6dcea', '#9be8b8', '#7cc4ff', '#c99bff', '#ffd56a', '#ff8fd0'];
/** What each set throws when a rare card turns over (the shapes of its glitter tile): a kind, its color, the gravity it drifts under (negative rises) and the drag that makes it float. */
export const SET_FLAVOR = {
  glowfen: { kind: 'ember', color: '#c8ff7a', gravity: -60, drag: 1.4 }, // fireflies
  starfall: { kind: 'fall', color: '#ffe9a0', gravity: 60, drag: 1.5 },
  frostveil: { kind: 'flake', color: '#d8f4ff', gravity: 70, drag: 1.5 },
  tidepool: { kind: 'bubble', color: '#a8ecff', gravity: -150, drag: 1.4 },
  cindervale: { kind: 'ember', color: '#ff8a3d', gravity: -130, drag: 1.3 },
  cloudreach: { kind: 'cloud', color: '#ffffff', gravity: -40, drag: 1.6 },
  gearwick: { kind: 'cog', color: '#ffc46b', gravity: 300, drag: 1.1 },
  sandmere: { kind: 'grain', color: '#ffd9a0', gravity: 150, drag: 1.2 },
  gloomwood: { kind: 'leaf', color: '#a6e86b', gravity: 110, drag: 1.4 },
  dawnpetal: { kind: 'petal', color: '#ffb3d1', gravity: 90, drag: 1.4 },
  sweetmoor: { kind: 'sprinkle', color: 'rainbow', gravity: 130, drag: 1.4 }, // sprinkles, each its own color
  gemhollow: { kind: 'shard', color: '#bfa8ff', gravity: 60, drag: 1.2 }, // crystal shards, drifting down slowly
  stormcrest: { kind: 'bolt', color: '#ffe96a', gravity: 140, drag: 1.3 }, // little lightning bolts, falling
  hollowmoon: { kind: 'crescent', color: '#ffc266', gravity: 90, drag: 1.3 }, // little harvest moons, turning as they fall
  neonvale: { kind: 'chevron', color: '#ff6ad8', gravity: 110, drag: 1.3 }, // little neon arrows, falling
  papermere: { kind: 'kite', color: '#e8553a', gravity: 55, drag: 1.7 }, // little paper kites, fluttering down slowly
  fairgleam: { kind: 'flag', color: '#ffd24a', gravity: 100, drag: 1.4 }, // little pennant flags, fluttering down
  glasshouse: { kind: 'frond', color: '#7fe3a6', gravity: 80, drag: 1.6 }, // little fern fronds, drifting down
  rainshrine: { kind: 'bamboo', color: '#8fe0b8', gravity: 95, drag: 1.5 }, // little bamboo leaves, slanting down like rain
  archivale: { kind: 'quill', color: '#e8c36a', gravity: 70, drag: 1.7 }, // little feather quills, drifting down
  rootholm: { kind: 'acorn', color: '#d8a45a', gravity: 115, drag: 1.4 }, // little acorns, tumbling down
  playmoor: { kind: 'block', color: '#ffcf4a', gravity: 110, drag: 1.4 }, // little toy blocks, tumbling down
  honeyglen: { kind: 'comb', color: '#ffc43a', gravity: 60, drag: 1.3 }, // little honeycomb cells, drifting down
  sailhaven: { kind: 'sail', color: '#ffb48a', gravity: 55, drag: 1.3 }, // little sailboats, drifting down
  millstead: { kind: 'tulip', color: '#ff7a96', gravity: 55, drag: 1.3 }, // little tulips, drifting down
  palmshore: { kind: 'shell', color: '#ffa090', gravity: 55, drag: 1.3 }, // little scallop shells, drifting down
};

/** The drifting shapes, each drawn about (0, 0) at radius r with the canvas's own fill and stroke. */
const FLAVOR_SHAPES = {
  fall(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.42 : r; const a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); },
  petal(c, r) { c.beginPath(); c.ellipse(0, 0, r * 1.15, r * 0.65, 0, 0, 6.3); c.fill(); },
  leaf(c, r) { c.beginPath(); c.moveTo(-r * 1.2, 0); c.quadraticCurveTo(0, -r * 0.9, r * 1.2, 0); c.quadraticCurveTo(0, r * 0.9, -r * 1.2, 0); c.fill(); },
  flake(c, r) { c.beginPath(); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); } c.stroke(); },
  bubble(c, r) { c.beginPath(); c.arc(0, 0, r * 0.9, 0, 6.3); c.stroke(); c.beginPath(); c.arc(-r * 0.3, -r * 0.3, Math.max(0.8, r * 0.18), 0, 6.3); c.fill(); },
  ember(c, r) { c.beginPath(); c.arc(0, 0, r * 0.5, 0, 6.3); c.fill(); c.globalAlpha *= 0.35; c.beginPath(); c.arc(0, 0, r, 0, 6.3); c.fill(); },
  grain(c, r) { c.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9); },
  cog(c, r) { c.beginPath(); c.arc(0, 0, r * 0.7, 0, 6.3); c.fill(); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillRect(-r * 0.2, r * 0.6, r * 0.4, r * 0.4); } },
  sprinkle(c, r) { c.lineCap = 'round'; c.lineWidth = Math.max(1.6, r * 0.5); c.beginPath(); c.moveTo(-r * 0.8, 0); c.lineTo(r * 0.8, 0); c.stroke(); },
  bolt(c, r) { c.beginPath(); c.moveTo(-r * 0.2, -r); c.lineTo(r * 0.6, -r); c.lineTo(r * 0.1, -r * 0.2); c.lineTo(r * 0.8, -r * 0.2); c.lineTo(-r * 0.6, r); c.lineTo(-r * 0.1, r * 0.1); c.lineTo(-r * 0.8, r * 0.1); c.closePath(); c.fill(); },
  crescent(c, r) { c.beginPath(); c.arc(0, 0, r, 0.81, Math.PI * 2 - 0.81); c.arc(r * 0.35, 0, r * 0.8, 5.15, 1.133, true); c.closePath(); c.fill(); },
  chevron(c, r) { c.beginPath(); c.moveTo(-r, r * 0.1); c.lineTo(0, -r * 0.9); c.lineTo(r, r * 0.1); c.lineTo(r, r * 0.55); c.lineTo(0, -r * 0.35); c.lineTo(-r, r * 0.55); c.closePath(); c.fill(); },
  bamboo(c, r) { const P = [[0, -0.95], [0.22, -0.55], [0.34, -0.05], [0.27, 0.45], [0, 0.98], [-0.15, 0.45], [-0.26, -0.05], [-0.2, -0.55]]; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x * r * 1.5, y * r) : c.moveTo(x * r * 1.5, y * r))); c.closePath(); c.fill(); },
  block(c, r) { c.beginPath(); c.moveTo(-r * 0.75, -r * 0.55); c.lineTo(0, -r * 0.95); c.lineTo(r * 0.75, -r * 0.55); c.lineTo(r * 0.75, r * 0.55); c.lineTo(0, r * 0.95); c.lineTo(-r * 0.75, r * 0.55); c.closePath(); c.fill(); },
  shell(c, r) { const P = [[0.0, 0.7], [-0.69, 0.7], [-0.76, 0.24], [-0.56, -0.06], [-0.47, -0.51], [-0.21, -0.53], [-0.0, -0.8], [0.21, -0.53], [0.47, -0.51], [0.56, -0.06], [0.76, 0.24], [0.69, 0.7]]; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x * r * 1.1, y * r) : c.moveTo(x * r * 1.1, y * r))); c.closePath(); c.fill(); },
  tulip(c, r) { const P = [[-0.3, 0.55], [-0.52, 0], [-0.56, -0.62], [-0.22, -0.34], [0, -1], [0.22, -0.34], [0.56, -0.62], [0.52, 0], [0.3, 0.55], [0.06, 0.55], [0.06, 1], [-0.06, 1], [-0.06, 0.55]]; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x * r * 1.1, y * r) : c.moveTo(x * r * 1.1, y * r))); c.closePath(); c.fill(); },
  sail(c, r) { const P = [[0.04, -1], [0.78, 0.3], [0.06, 0.3], [0.68, 0.46], [0.44, 0.82], [-0.46, 0.82], [-0.72, 0.46], [-0.06, 0.3], [-0.54, 0.3], [-0.06, -0.78]]; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x * r * 1.1, y * r) : c.moveTo(x * r * 1.1, y * r))); c.closePath(); c.fill(); },
  comb(c, r) { c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.moveTo(0, -r * 0.55); for (let k = 5; k >= 0; k--) { const a = k * Math.PI / 3 - Math.PI / 2; c.lineTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); } c.closePath(); c.fill('evenodd'); },
  acorn(c, r) { const P = [[0, 1], [0.12, 0.85], [0.38, 0.5], [0.5, 0.05], [0.5, -0.18], [0.6, -0.22], [0.62, -0.4], [0.45, -0.66], [0.1, -0.78], [0.06, -1], [-0.04, -1], [-0.1, -0.78], [-0.45, -0.66], [-0.62, -0.4], [-0.6, -0.22], [-0.5, -0.18], [-0.5, 0.05], [-0.38, 0.5], [-0.12, 0.85]]; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x * r * 1.2, y * r) : c.moveTo(x * r * 1.2, y * r))); c.closePath(); c.fill(); },
  quill(c, r) { const P = [[0.03, -1.0], [0.04, -0.5], [0.2, -0.3], [0.4, -0.1], [0.28, 0.06], [0.4, 0.2], [0.3, 0.5], [0.04, 1.0], [-0.1, 0.62], [-0.3, 0.4], [-0.2, 0.22], [-0.38, 0.04], [-0.18, -0.28], [-0.04, -0.5], [-0.03, -1.0]]; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x * r * 1.2, -y * r) : c.moveTo(x * r * 1.2, -y * r))); c.closePath(); c.fill(); },
  frond(c, r) { const P = [[0.05, -0.9], [0.08, -0.6], [0.5, -0.32], [0.1, -0.25], [0.58, 0.05], [0.1, 0.12], [0.46, 0.46], [0.06, 0.5], [0, 0.95], [-0.06, 0.5], [-0.46, 0.46], [-0.1, 0.12], [-0.58, 0.05], [-0.1, -0.25], [-0.5, -0.32], [-0.08, -0.6], [-0.05, -0.9]]; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x * r, -y * r) : c.moveTo(x * r, -y * r))); c.closePath(); c.fill(); },
  flag(c, r) { c.beginPath(); c.moveTo(-r * 0.7, -r * 0.8); c.lineTo(r * 0.7, -r * 0.8); c.lineTo(r * 0.7, r * 0.8); c.lineTo(0, r * 0.3); c.lineTo(-r * 0.7, r * 0.8); c.closePath(); c.fill(); },
  kite(c, r) { c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.62, -r * 0.1); c.lineTo(0, r); c.lineTo(-r * 0.62, -r * 0.1); c.closePath(); c.fill(); c.globalAlpha *= 0.45; c.fillStyle = '#1b1230'; c.beginPath(); c.moveTo(0, -r); c.lineTo(0, r); c.lineTo(-r * 0.62, -r * 0.1); c.closePath(); c.fill(); },
  shard(c, r) { c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.5, -r * 0.4); c.lineTo(r * 0.5, r * 0.45); c.lineTo(0, r); c.lineTo(-r * 0.5, r * 0.45); c.lineTo(-r * 0.5, -r * 0.4); c.closePath(); c.fill(); c.globalAlpha *= 0.5; c.fillRect(-r * 0.12, -r * 0.7, r * 0.24, r * 1.4); },
  cloud(c, r) { c.beginPath(); c.arc(-r * 0.6, 0.1 * r, r * 0.55, 0, 6.3); c.arc(0, -r * 0.15, r * 0.7, 0, 6.3); c.arc(r * 0.6, 0.1 * r, r * 0.5, 0, 6.3); c.fill(); },
};

export function makeFx(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pr-fx';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let dpr = 1;
  let parts = [];
  let beams = [];
  let raf = 0;
  let last = 0;
  const size = () => {
    const r = host.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  };

  const colorOf = (c, t) => (c === 'rainbow' ? `hsl(${Math.round((t * 360) % 360)} 95% 68%)` : c);

  /** A burst of `count` sparks, stars and confetti from (x, y) in the host's own pixels. */
  function burst(x, y, { color = '#ffd56a', count = 40, speed = 340, spread = Math.PI * 2, angle = -Math.PI / 2, gravity = 520, kinds = ['spark', 'star'], size: sz = 1, drag, life = 0 } = {}) {
    if (!enabled()) return;
    size();
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = speed * (0.35 + Math.random() * 0.75);
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravity, life: 0, max: life ? life * (0.75 + Math.random() * 0.5) : 0.7 + Math.random() * 0.9, d: drag,
        s: (2 + Math.random() * 4) * sz, kind: kinds[i % kinds.length], rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 9,
        c: color, hue: Math.random(),
      });
    }
    start();
  }

  /** The set's own particles (petals, embers, bubbles ...) drifting out of (x, y); nothing for a set with no flavor. */
  function flavor(x, y, setId, count, opts = {}) {
    const f = SET_FLAVOR[setId];
    if (!f || !count) return;
    const { fountain, ...rest } = opts; // fountain: shoot against the drift (down for a shape that rises, up for one that falls), so it hangs in the air instead of leaving at once
    burst(x, y, { color: f.color, count, speed: 300, spread: Math.PI * 2, gravity: f.gravity, kinds: [f.kind], size: 1.9, drag: f.drag, life: 2.3, ...(fountain ? { angle: f.gravity < 0 ? Math.PI / 2 : -Math.PI / 2 } : {}), ...rest });
  }

  /** Turning rays of light behind the card for `ms` milliseconds. */
  function rays(x, y, { color = '#ffd56a', ms = 1400, strength = 0.5, count = 14 } = {}) {
    if (!enabled()) return;
    size();
    beams.push({ x, y, c: color, t: 0, ms, k: strength, n: count });
    start();
  }

  function start() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function star(c, x, y, r, rot) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 ? r * 0.38 : r;
      const a = rot + (i * Math.PI) / 4;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
    c.fill();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const b of beams) {
      b.t += dt * 1000;
      const p = b.t / b.ms;
      const a = b.k * Math.sin(Math.min(1, p) * Math.PI);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.t * 0.0007);
      const R = Math.hypot(w, h);
      for (let i = 0; i < b.n; i++) {
        const ang = (i / b.n) * Math.PI * 2;
        const g = ctx.createLinearGradient(0, 0, Math.cos(ang) * R, Math.sin(ang) * R);
        g.addColorStop(0, colorOf(b.c, p));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = Math.max(0, a) * 0.55;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, R, ang, ang + (Math.PI * 2) / b.n / 2.6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    beams = beams.filter((b) => b.t < b.ms);
    for (const p of parts) {
      p.life += dt;
      p.vy += p.g * dt;
      p.vx *= 1 - (p.d || 0.8) * dt;
      if (p.d) p.vy *= 1 - p.d * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const k = 1 - p.life / p.max;
      if (k <= 0) continue;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = colorOf(p.c, p.hue + p.life * 0.4);
      if (p.kind === 'star') star(ctx, p.x, p.y, p.s * (0.6 + k), p.rot);
      else if (FLAVOR_SHAPES[p.kind]) { ctx.save(); ctx.translate(p.x + Math.sin(p.life * 4 + p.hue * 9) * 5, p.y); ctx.rotate(p.rot); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.2; FLAVOR_SHAPES[p.kind](ctx, p.s * (0.7 + k * 0.5)); ctx.restore(); }
      else if (p.kind === 'conf') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.s, -p.s * 0.4, p.s * 2, p.s * 0.8); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.55 * (0.4 + k), 0, 6.3); ctx.fill(); }
    }
    parts = parts.filter((p) => p.life < p.max);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (parts.length || beams.length) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.clearRect(0, 0, w, h); }
  }

  return {
    canvas,
    burst,
    flavor,
    rays,
    clear() { parts = []; beams = []; if (raf) cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); },
    destroy() { parts = []; beams = []; if (raf) cancelAnimationFrame(raf); raf = 0; canvas.remove(); },
  };
}
