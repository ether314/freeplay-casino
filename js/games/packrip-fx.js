// Pack Rip's light show: one canvas laid over the stage that draws sparks, stars, confetti and turning rays of light, for the tear, the charge
// before a rare card and the reveal itself. It runs only while something is on screen (one requestAnimationFrame loop that stops itself), it
// draws nothing with reduced motion on (the caller skips it, and `enabled()` says so), and it keeps no state between packs.
import { reducedMotion } from '../ui.js';

export const enabled = () => !reducedMotion();
/** The light each rarity gives off, rarest last. */
export const RARITY_LIGHT = ['#d6dcea', '#9be8b8', '#7cc4ff', '#c99bff', '#ffd56a', '#ff8fd0'];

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
  function burst(x, y, { color = '#ffd56a', count = 40, speed = 340, spread = Math.PI * 2, angle = -Math.PI / 2, gravity = 520, kinds = ['spark', 'star'], size: sz = 1 } = {}) {
    if (!enabled()) return;
    size();
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = speed * (0.35 + Math.random() * 0.75);
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravity, life: 0, max: 0.7 + Math.random() * 0.9,
        s: (2 + Math.random() * 4) * sz, kind: kinds[i % kinds.length], rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 9,
        c: color, hue: Math.random(),
      });
    }
    start();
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
      p.vx *= 1 - 0.8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const k = 1 - p.life / p.max;
      if (k <= 0) continue;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = colorOf(p.c, p.hue + p.life * 0.4);
      if (p.kind === 'star') star(ctx, p.x, p.y, p.s * (0.6 + k), p.rot);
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
    rays,
    clear() { parts = []; beams = []; if (raf) cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); },
    destroy() { parts = []; beams = []; if (raf) cancelAnimationFrame(raf); raf = 0; canvas.remove(); },
  };
}
