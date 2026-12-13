// Gumdrop Falls: the effects layer. One canvas over the stage draws the bubble a bursting symbol leaves, the sparkles, the bomb's starburst
// and the coin fountain of the win screen. It draws only while something is alive, and nothing at all under reduced motion.
import { reducedMotion } from '../ui.js';

const COIN_SRC = 'assets/gumdropfalls/coin-spin-1024.webp'; // the game's own candy coin: eight frames of 128 px in a row, half a turn (tools/assets/gumdropfalls-coin.py)
const COIN_FRAMES = 8;
const TAU = Math.PI * 2;
const SPARK_COLORS = ['#ffffff', '#fff3a8', '#ffd0ec', '#bdf3ff'];
const SHARD_COLORS = ['#ffffff', '#e3f4ff', '#b5e0ff', '#86cbff'];
const SUGAR_COLORS = ['#ff6fb5', '#ffd84a', '#7be8ff', '#b78bff', '#ffffff', '#8dfb9a'];
const CONFETTI_COLORS = ['#ff5fae', '#ff8fc9', '#ffc4e4', '#ffffff', '#ff3d6e', '#ffd84a'];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function createFx(canvas, host) {
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let raf = 0;
  let last = 0;
  let dead = false;
  const parts = [];
  const emitters = new Set();
  const coin = new Image();
  coin.decoding = 'async';
  coin.src = COIN_SRC;

  function resize() {
    const r = host.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = r.width;
    h = r.height;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  ro?.observe(host);
  resize();

  function kick() {
    if (raf || dead) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function star(x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = rot + (i * Math.PI) / 4;
      const rr = i % 2 ? r * 0.3 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  const DRAW = {
    // a soap-bubble ring that swells and thins out
    ring(p, k) {
      const r = p.r0 + (p.r1 - p.r0) * (1 - (1 - k) ** 2.4);
      const a = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
      ctx.globalAlpha = Math.max(0, a) * p.alpha;
      ctx.lineWidth = Math.max(1, p.width * (1 - k * 0.7));
      ctx.strokeStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.stroke();
      // the highlight on its upper left
      ctx.lineWidth = Math.max(1, p.width * 0.9 * (1 - k * 0.6));
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.78, Math.PI * 1.08, Math.PI * 1.42);
      ctx.stroke();
    },
    // a soft glassy disc: the flash a symbol leaves as it turns into a bubble
    flash(p, k) {
      const r = p.r0 + (p.r1 - p.r0) * k;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * (1 - k)})`);
      g.addColorStop(0.6, `rgba(255,224,246,${0.5 * (1 - k)})`);
      g.addColorStop(1, 'rgba(255,200,240,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
    },
    spark(p, k) {
      const s = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
      ctx.globalAlpha = Math.min(1, s * 1.4);
      ctx.fillStyle = p.color;
      star(p.x, p.y, p.size * (0.35 + s * 0.65), p.rot);
    },
    // a splinter of the sweet that burst: a small pale kite that tumbles away and falls
    shard(p, k) {
      const s = p.size * (1 - k * 0.45);
      const c = Math.cos(p.rot);
      const n = Math.sin(p.rot);
      ctx.globalAlpha = k > 0.55 ? (1 - k) / 0.45 : 1;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.x + c * s, p.y + n * s);
      ctx.lineTo(p.x - n * s * 0.45, p.y + c * s * 0.45);
      ctx.lineTo(p.x - c * s * 0.7, p.y - n * s * 0.7);
      ctx.lineTo(p.x + n * s * 0.35, p.y - c * s * 0.35);
      ctx.closePath();
      ctx.fill();
    },
    // a white starburst: uneven spikes that shoot out of a bomb as it goes off, around a round white core
    rays(p, k) {
      const grow = 1 - (1 - k) ** 2;
      const n = p.spikes.length;
      const half = TAU / n / 2;
      const core = p.r0 * (0.7 + grow * 0.5);
      ctx.globalAlpha = k < 0.55 ? 1 : (1 - k) / 0.45;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = p.rot + (i / n) * TAU;
        const r = core + (p.r1 * p.spikes[i] - core) * grow;
        ctx.lineTo(p.x + Math.cos(a - half) * core, p.y + Math.sin(a - half) * core);
        ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    },
    // a bit of candy confetti: a small tumbling rectangle that hangs where the bomb was, and fades
    bit(p, k) {
      const c = Math.cos(p.rot);
      const n = Math.sin(p.rot);
      const a = p.size;
      const b = p.size * 0.55;
      ctx.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : Math.min(1, k / 0.08);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.x + c * a - n * b, p.y + n * a + c * b);
      ctx.lineTo(p.x - c * a - n * b, p.y - n * a + c * b);
      ctx.lineTo(p.x - c * a + n * b, p.y - n * a - c * b);
      ctx.lineTo(p.x + c * a + n * b, p.y + n * a - c * b);
      ctx.closePath();
      ctx.fill();
    },
    dot(p, k) {
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    },
    puff(p, k) {
      const r = p.r0 + (p.r1 - p.r0) * (1 - (1 - k) ** 2);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      const a = (1 - k) * p.alpha;
      g.addColorStop(0, `rgba(${p.rgb},${a})`);
      g.addColorStop(0.55, `rgba(${p.rgb},${a * 0.7})`);
      g.addColorStop(1, `rgba(${p.rgb},0)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
    },
    coin(p, k) {
      if (!coin.complete || !coin.naturalWidth) return;
      const f = Math.floor(p.frame + p.t * p.fps) % COIN_FRAMES;
      const fw = coin.naturalWidth / COIN_FRAMES;
      ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
      ctx.drawImage(coin, f * fw, 0, fw, coin.naturalHeight, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    },
  };

  function frame(now) {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const e of emitters) e(dt);
    ctx.clearRect(0, 0, w, h);
    let n = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.t += dt;
      if (p.t < 0) {
        parts[n++] = p; // not started yet
        continue;
      }
      if (p.t >= p.life) continue;
      if (p.vx || p.vy || p.g) {
        p.vy += (p.g || 0) * dt;
        if (p.drag) {
          p.vx *= 1 - p.drag * dt;
          p.vy *= 1 - p.drag * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      if (p.spin) p.rot += p.spin * dt;
      DRAW[p.kind](p, p.t / p.life);
      parts[n++] = p;
    }
    parts.length = n;
    ctx.globalAlpha = 1;
    if (n || emitters.size) raf = requestAnimationFrame(frame);
  }

  function add(p) {
    parts.push(Object.assign({ t: 0, vx: 0, vy: 0, rot: 0 }, p));
  }

  function sparks(x, y, count, speed, size, life = 0.6) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const v = rand(speed * 0.35, speed);
      add({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.15, g: speed * 0.9, drag: 1.6, size: rand(size * 0.5, size), rot: rand(0, TAU), spin: rand(-4, 4), color: pick(SPARK_COLORS), life: rand(life * 0.6, life) });
    }
  }

  return {
    /** A symbol bursts at (x, y): a flash, the bubble it turns into, a few small bubbles and sparkles. `size` is a cell's height. */
    pop(x, y, size) {
      if (reducedMotion() || dead) return;
      add({ kind: 'flash', x, y, r0: size * 0.3, r1: size * 0.62, life: 0.26 });
      add({ kind: 'ring', x, y, r0: size * 0.34, r1: size * 0.6, width: size * 0.07, alpha: 0.95, color: '#ffd9f2', life: 0.5 });
      for (let i = 0; i < 3; i++) {
        add({ kind: 'ring', x: x + rand(-0.3, 0.3) * size, y: y + rand(-0.2, 0.25) * size, vy: -rand(0.4, 1) * size, r0: size * 0.05, r1: size * rand(0.09, 0.15), width: size * 0.03, alpha: 0.85, color: '#ffffff', life: rand(0.45, 0.75), t: -rand(0, 0.12) });
      }
      // the sweet splinters: pale shards leave the bubble and fall (the reference clip's burst, a frame at a time)
      for (let i = 0; i < 7; i++) {
        const a = rand(0, TAU);
        const v = rand(1.1, 2.9) * size;
        add({ kind: 'shard', x: x + Math.cos(a) * size * 0.16, y: y + Math.sin(a) * size * 0.16, vx: Math.cos(a) * v, vy: Math.sin(a) * v - size * 0.6, g: size * 9, drag: 1.3, size: rand(0.07, 0.13) * size, rot: rand(0, TAU), spin: rand(-9, 9), color: pick(SHARD_COLORS), life: rand(0.3, 0.46) });
      }
      sparks(x, y, 4, size * 2.6, size * 0.16, 0.55);
      kick();
    },
    /**
     * A candy bomb goes off, as in the reference clip: a white starburst shoots out behind its number, a cloud of pink confetti
     * takes the starburst's place and hangs in the cell, and a pink haze is left where the bomb was.
     */
    boom(x, y, size) {
      if (reducedMotion() || dead) return;
      add({ kind: 'flash', x, y, r0: size * 0.3, r1: size * 0.95, life: 0.28 });
      add({ kind: 'rays', x, y, r0: size * 0.36, r1: size * 0.84, rot: rand(0, TAU), spikes: Array.from({ length: 10 }, () => rand(0.66, 1)), life: 0.34 });
      for (let i = 0; i < 3; i++) {
        const a = rand(0, TAU);
        add({ kind: 'puff', x: x + Math.cos(a) * size * 0.15, y: y + Math.sin(a) * size * 0.15, vx: Math.cos(a) * size * 0.5, vy: Math.sin(a) * size * 0.5, drag: 2.4, r0: size * 0.25, r1: size * rand(0.5, 0.7), rgb: i % 2 ? '255,120,196' : '255,196,232', alpha: 0.8, life: rand(0.5, 0.75), t: -0.12 });
      }
      for (let i = 0; i < 60; i++) {
        const a = rand(0, TAU);
        const v = rand(0.6, 3.3) * size;
        add({ kind: 'bit', x: x + Math.cos(a) * size * 0.08, y: y + Math.sin(a) * size * 0.08, vx: Math.cos(a) * v, vy: Math.sin(a) * v - size * 0.3, g: size * 0.7, drag: 5.5, size: rand(0.028, 0.06) * size, rot: rand(0, TAU), spin: rand(-7, 7), color: pick(CONFETTI_COLORS), life: rand(0.5, 0.85), t: -rand(0.1, 0.2) });
      }
      // the haze that stays in the empty cell until the banner has multiplied
      add({ kind: 'puff', x, y, r0: size * 0.34, r1: size * 0.5, rgb: '255,128,200', alpha: 0.6, life: 1.9, t: -0.3 });
      sparks(x, y, 7, size * 3.4, size * 0.2, 0.6);
      kick();
    },
    /** A scatter of sparkles around a point (the banner as its amount multiplies). */
    sparkle(x, y, count, spread) {
      if (reducedMotion() || dead) return;
      for (let i = 0; i < count; i++) {
        add({ kind: 'spark', x: x + rand(-spread, spread), y: y + rand(-spread * 0.3, spread * 0.3), vy: -rand(10, 60), size: rand(6, 15), rot: rand(0, TAU), spin: rand(-3, 3), color: pick(SPARK_COLORS), life: rand(0.4, 0.9), t: -rand(0, 0.35) });
      }
      kick();
    },
    /** A fountain of coins from (x, y) for `ms`. Returns { stop() }; coins already in the air finish their fall. */
    coins(x, y, ms, intensity = 1) {
      if (reducedMotion() || dead) return { stop() {} };
      let left = ms / 1000;
      let owed = 0;
      const rate = 34 * intensity;
      const emit = (dt) => {
        left -= dt;
        if (left <= 0) {
          emitters.delete(emit);
          return;
        }
        owed += rate * dt;
        while (owed >= 1) {
          owed -= 1;
          const size = rand(0.045, 0.085) * Math.max(360, Math.min(w, 900));
          add({ kind: 'coin', x: x + rand(-0.05, 0.05) * w, y, vx: rand(-0.5, 0.5) * w, vy: -rand(0.95, 1.5) * h, g: h * 1.75, size, frame: Math.floor(rand(0, COIN_FRAMES)), fps: rand(12, 22), life: 2.4 });
        }
      };
      emitters.add(emit);
      kick();
      return {
        stop() {
          emitters.delete(emit);
        },
      };
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      emitters.clear();
      parts.length = 0;
    },
  };
}
