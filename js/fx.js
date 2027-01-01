// Visual effects: ambient background, sparkle bursts, coin fountain, big-win overlay.
// Everything is canvas/DOM + CSS, no libraries. All motion respects prefers-reduced-motion.
import { h, fmt, countUp, reducedMotion } from './ui.js';
import { sfx, setTrack, onSfx } from './audio.js';
import { subscribe, getSession } from './store.js';
import { familyOf } from './families.js';
import { celebrate } from './fx-families.js';

// ---- ambient floating gold dust behind everything ----
let ambientOn = false;
export function startAmbient() {
  if (ambientOn || reducedMotion()) return;
  ambientOn = true;
  const canvas = h('canvas', { class: 'ambient', 'aria-hidden': 'true' });
  document.body.prepend(canvas);
  // the light theme hides this layer (css/theme.css): nothing to paint, so no loop runs behind every screen
  if (getComputedStyle(canvas).display === 'none') return canvas.remove();
  const g = canvas.getContext('2d');
  let w = 0;
  let ht = 0;
  const resize = () => {
    w = canvas.width = innerWidth;
    ht = canvas.height = innerHeight;
  };
  resize();
  addEventListener('resize', resize);
  const spawn = (anywhere) => ({
    x: Math.random() * w,
    y: anywhere ? Math.random() * ht : ht + 12,
    r: 1 + Math.random() * 3,
    vy: 0.15 + Math.random() * 0.45,
    vx: (Math.random() - 0.5) * 0.25,
    a: 0.18 + Math.random() * 0.45,
    tw: Math.random() * 6.28,
    hue: Math.random() < 0.72 ? 44 : 285,
  });
  const dust = Array.from({ length: 44 }, () => spawn(true));
  let raf = 0;
  const frame = () => {
    g.clearRect(0, 0, w, ht);
    g.globalCompositeOperation = 'lighter';
    for (const p of dust) {
      p.y -= p.vy;
      p.x += p.vx;
      p.tw += 0.025;
      if (p.y < -12) Object.assign(p, spawn(false));
      const a = p.a * (0.6 + 0.4 * Math.sin(p.tw));
      const grad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      grad.addColorStop(0, `hsla(${p.hue},95%,72%,${a})`);
      grad.addColorStop(1, `hsla(${p.hue},95%,60%,0)`);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(p.x, p.y, p.r * 4, 0, 6.283);
      g.fill();
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (document.visibilityState === 'visible') raf = requestAnimationFrame(frame);
  });
}

// ---- sparkle burst inside a positioned layer ----
export function burst(layer, x, y, n = 10) {
  if (reducedMotion() || !layer) return;
  for (let i = 0; i < n; i++) {
    const p = h('span', { class: 'spark' });
    const a = Math.random() * Math.PI * 2;
    const d = 26 + Math.random() * 62;
    p.style.left = x + 'px';
    p.style.top = y + 'px';
    p.style.setProperty('--dx', Math.cos(a) * d + 'px');
    p.style.setProperty('--dy', Math.sin(a) * d + 'px');
    p.style.setProperty('--s', (0.6 + Math.random() * 0.9).toFixed(2));
    layer.append(p);
    setTimeout(() => p.remove(), 950);
  }
}

// ---- coin fountain from both bottom corners: gold coins, silver coins and gold bars (art lane renders, tools/assets/bullion.py) ----
const picture = (src) => {
  const img = new Image();
  img.src = src;
  return img;
};
const coinImg = picture('assets/bullion/coin-gold.webp'); // the header's coin too, so it is already loaded
// the silver coin, the bar and the banner's hoard are only for wins: fetched at the first bet (or as a mini-game opens), not with the page
let winArt = null;
export function loadWinArt() {
  winArt ||= { silver: picture('assets/bullion/coin-silver.webp'), bar: picture('assets/bullion/bar.webp'), hoard: picture('assets/bullion/hoard.webp') };
  return winArt;
}
const ready = (img) => img.complete && img.naturalWidth > 0;

let lastBigAt = 0; // when a coin shower or big-win banner last played, from a game or from the watcher below
// a teal copy of the gold coin, drawn once: a win of stars alone showers teal coins (round-forty-six PC)
let coinTealPic = null;
function tealCoinPic() {
  if (!coinTealPic && ready(coinImg)) {
    const c = document.createElement('canvas');
    c.width = coinImg.naturalWidth;
    c.height = coinImg.naturalHeight;
    const x = c.getContext('2d');
    x.filter = 'hue-rotate(150deg) saturate(1.1)';
    x.drawImage(coinImg, 0, 0);
    coinTealPic = c;
  }
  return coinTealPic;
}

export function coinShower(count = 110, tint = null) {
  lastBigAt = performance.now();
  sfx('coins', count);
  if (reducedMotion()) return;
  const canvas = h('canvas', { class: tint ? `fx-canvas ${tint}` : 'fx-canvas' });
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const { silver, bar: ingot } = loadWinArt();
  // taken in turn by each coin of the shower: four gold, two silver, one bar (an odd length, so every kind flies from both corners)
  const mix = [coinImg, silver, coinImg, ingot, coinImg, silver, coinImg];
  const coins = Array.from({ length: count }, (_, i) => {
    const left = i % 2 === 0;
    return {
      x: left ? -10 : canvas.width + 10,
      y: canvas.height * (0.55 + Math.random() * 0.5),
      vx: (left ? 1 : -1) * (3 + Math.random() * 8),
      vy: -(9 + Math.random() * 13),
      size: 26 + Math.random() * 30,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.2,
      spin: Math.random() * 6.28,
      vs: 0.1 + Math.random() * 0.18,
      delay: Math.random() * 500,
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
      const teal = tint === 'star'; // a win of stars alone: teal coins only, no silver and no bars
      const bar = !teal && c.pic === ingot;
      if (!bar) g.scale(Math.max(0.14, Math.abs(Math.cos(c.spin))), 1); // a coin turns over as it flies; a bar only tumbles
      const pic = teal ? tealCoinPic() : ready(c.pic) ? c.pic : null;
      if (pic) {
        const w = bar ? c.size * 1.8 : c.size; // the bar's picture is three by two
        const tall = bar ? c.size * 1.2 : c.size;
        g.drawImage(pic, -w / 2, -tall / 2, w, tall);
      } else {
        g.fillStyle = teal ? '#78f0ff' : c.pic === silver ? '#cfd6e2' : '#f7c948';
        g.beginPath();
        g.arc(0, 0, c.size / 2.4, 0, 6.283);
        g.fill();
      }
      g.restore();
    }
    if (alive && now - t0 < 5200) requestAnimationFrame(frame);
    else canvas.remove();
  })(t0);
}

// ---- confetti: coloured paper that falls from the top, for a mega win (distinct from the coins) ----
const CONFETTI_COLOURS = ['#ffe27a', '#b08cff', '#7be8ff', '#ff8ad0', '#9dffb0', '#ffffff'];
const FOIL_SEGMENTS = 4; // a confetti piece is drawn as this many curled segments
// A #rrggbb colour mixed toward white (amt > 0) or toward black (amt < 0), as a CSS rgb() string.
function foilTone(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const target = amt >= 0 ? 255 : 0;
  const k = Math.abs(amt);
  const ch = (shift) => Math.round(((n >> shift) & 255) * (1 - k) + target * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
// One piece of curled foil: a thin strip bent into an arc that turns over as it falls. Its light face and dark face
// swap when it turns, a face narrows to an edge when seen side-on, and each segment is shaded by its curl, so it
// reads as shiny metal rather than flat paper. The strip is drawn as filled quads, so no rectangle is used.
function foilPiece(g, b) {
  const turn = Math.cos(b.flip);
  const half = Math.max(0.15, Math.abs(turn)) * b.h / 2;
  const face = turn >= 0 ? b.light : b.dark;
  const seg = b.w / FOIL_SEGMENTS;
  const step = b.curl / FOIL_SEGMENTS;
  g.save();
  g.translate(b.x, b.y);
  g.rotate(b.rot);
  g.fillStyle = face;
  let x = -b.w / 2;
  let y = 0;
  let a = 0;
  for (let i = 0; i < FOIL_SEGMENTS; i++) {
    const mid = a + step / 2;
    const nx = x + seg * Math.cos(mid);
    const ny = y + seg * Math.sin(mid);
    const px = -Math.sin(mid) * half;
    const py = Math.cos(mid) * half;
    g.globalAlpha = 0.55 + 0.45 * (0.5 + 0.5 * Math.cos(mid));
    g.beginPath();
    g.moveTo(x + px, y + py);
    g.lineTo(nx + px, ny + py);
    g.lineTo(nx - px, ny - py);
    g.lineTo(x - px, y - py);
    g.closePath();
    g.fill();
    x = nx;
    y = ny;
    a += step;
  }
  g.restore();
}
export function confetti(count = 120) {
  if (reducedMotion()) return;
  const canvas = h('canvas', { class: 'fx-canvas', 'aria-hidden': 'true' });
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const bits = Array.from({ length: count }, () => {
    const colour = CONFETTI_COLOURS[Math.floor(Math.random() * CONFETTI_COLOURS.length)];
    return {
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.4,
      vx: (Math.random() - 0.5) * 3,
      vy: 1.5 + Math.random() * 3,
      w: 6 + Math.random() * 6,
      h: 3 + Math.random() * 4,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.3,
      colour,
      light: foilTone(colour, 0.35),
      dark: foilTone(colour, -0.4),
      curl: (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 1.6),
      flip: Math.random() * 6.28,
      vflip: (0.08 + Math.random() * 0.14) * (Math.random() < 0.5 ? -1 : 1),
    };
  });
  const t0 = performance.now();
  (function frame(now) {
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (const b of bits) {
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.02;
      b.rot += b.vr;
      b.flip += b.vflip;
      foilPiece(g, b);
    }
    if (now - t0 < 3200 && bits.some((b) => b.y < canvas.height + 20)) requestAnimationFrame(frame);
    else canvas.remove();
  })(t0);
}

// ---- streamers: thin ribbons that spray out from the centre of the screen, for a big win (not a mega win) ----
export function streamers(count = 70) {
  if (reducedMotion()) return;
  const canvas = h('canvas', { class: 'fx-canvas', 'aria-hidden': 'true' });
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height * 0.42;
  const bits = Array.from({ length: count }, () => {
    const a = Math.random() * Math.PI * 2;
    const v = 6 + Math.random() * 8;
    return {
      x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2,
      len: 14 + Math.random() * 16, ang: a, life: 0,
      colour: CONFETTI_COLOURS[Math.floor(Math.random() * CONFETTI_COLOURS.length)],
    };
  });
  const t0 = performance.now();
  (function frame(now) {
    g.clearRect(0, 0, canvas.width, canvas.height);
    const t = (now - t0) / 1000;
    for (const b of bits) {
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.97;
      b.vy = b.vy * 0.97 + 0.12;
      b.life += 1;
      const alpha = Math.max(0, 1 - t / 2.2);
      g.save();
      g.globalAlpha = alpha;
      g.strokeStyle = b.colour;
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(b.x, b.y);
      g.lineTo(b.x - Math.cos(b.ang) * b.len, b.y - Math.sin(b.ang) * b.len);
      g.stroke();
      g.restore();
    }
    if (t < 2.4) requestAnimationFrame(frame);
    else canvas.remove();
  })(t0);
}

// The family of the game whose stake was taken last. A big-win banner follows it, not the open screen: a banner can arrive after
// the player has moved on (a dice roll still playing when a numbers game is opened).
let stakeFamily = null;
let wageredSeen = getSession().wagered;
subscribe(() => {
  const { wagered } = getSession();
  if (wagered > wageredSeen) stakeFamily = familyOf(location.hash.replace(/^#\//, ''));
  wageredSeen = wagered;
});

// ---- big win title fit: a long title wraps to three lines at phone width and pushes the amount off the ribbon ----
// Shrinks the title, in steps, until it sits on at most two lines and no word runs past its box, but never below 24 px: a title
// too long for two lines even at 24 px keeps more than two lines (CHANGELOG.md says so). It starts from the size the stylesheet
// gives for the banner's own classes (the gem-tier size included, so every banner style is kept) and shrinks only when it must;
// a shrunk title gets the class `bw-long` (css/fx-families.css). Reads layout, so winBanner calls it a frame after the banner is
// in the page and tagged, and again once the display font has loaded.
const BW_TITLE_MAX_LINES = 2;
const BW_TITLE_MIN_PX = 24;
function fitBigTitle(node) {
  if (!node) return;
  node.classList.remove('bw-long');
  node.style.fontSize = '';
  const lineCount = () => {
    const cs = getComputedStyle(node);
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize);
    return { lines: Math.round(node.offsetHeight / lh), overflow: node.scrollWidth > node.clientWidth + 1 };
  };
  let { lines, overflow } = lineCount();
  if (lines <= BW_TITLE_MAX_LINES && !overflow) return;
  let px = parseFloat(getComputedStyle(node).fontSize);
  for (let step = 0; step < 40 && px > BW_TITLE_MIN_PX && (lines > BW_TITLE_MAX_LINES || overflow); step++) {
    px = Math.max(BW_TITLE_MIN_PX, px * 0.94);
    node.style.fontSize = `${px}px`;
    ({ lines, overflow } = lineCount());
  }
  node.classList.add('bw-long');
}

// ---- big win overlay: rotating sunburst, metallic title, rolling amount, screen shake ----
export function winBanner(title, amount, tone = null, sub = null) {
  lastBigAt = performance.now();
  sfx('big');
  const amt = h('div', { class: 'bw-amount', text: fmt(0) });
  let timer = 0;
  const close = () => {
    clearTimeout(timer);
    el.classList.add('out');
    setTimeout(() => el.remove(), 500);
  };
  // On an arcade route the win picture is the star medal and the rays take the family's colour (assets/family/, css/families.css)
  const arcade = familyOf(location.hash.replace(/^#\//, '')) === 'arcade';
  const el = h('div', { class: sub ? 'bw star-card' : 'bw', onclick: close }, h('div', { class: 'bw-rays' }), h('div', { class: 'bw-glow' }), h('img', { class: 'bw-hoard', src: arcade ? 'assets/family/arcade-prize.webp' : 'assets/bullion/hoard.webp', alt: '', 'aria-hidden': 'true' }), h('div', { class: 'bw-inner' }, h('div', { class: 'bw-title', text: title }), amt, ...(sub ? [h('div', { class: 'bw-sub', text: sub })] : [])));
  document.body.append(el);
  const titleNode = el.querySelector('.bw-title');
  // the callers tag the banner (gem-tier, see js/games/slots.js and gem3d.js) right after this returns, so the first fit waits one frame
  requestAnimationFrame(() => { if (titleNode.isConnected) fitBigTitle(titleNode); });
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (titleNode.isConnected) fitBigTitle(titleNode); });
  if (arcade) el.classList.add('bw-arcade');
  if (tone) el.style.setProperty('--tone', tone); // the rays take a colour (art lane, round-six item Y; css/scene.css, .bw.gem-tier)
  if (!tone && stakeFamily === 'numbers') el.dataset.family = 'numbers'; // css/families.css paints its rays in the numbers colour
  if (!reducedMotion()) {
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 520);
  }
  countUp(amt, amount, 1900);
  timer = setTimeout(close, 3800);
}

// ---- result glow: a gold glow when a round returns more than the stake, a brief dim when it returns less ----
// Pass the amount returned (ret) and the stake. A push (ret = stake) shows nothing. Visual only: the game plays
// its own sound. The class is removed after 900 ms, so each result replays it.
let lastGlowAt = 0; // when a game last called resultGlow itself; the store watcher below reads it
export function resultGlow(el, ret, stake) {
  lastGlowAt = performance.now();
  glow(el, ret, stake);
}
function glow(el, ret, stake) {
  if (!el || ret === stake) return;
  el.classList.remove('fx-win', 'fx-lose');
  void el.offsetWidth; // restart the animation for a repeat result
  el.classList.add(ret > stake ? 'fx-win' : 'fx-lose');
  setTimeout(() => el.classList.remove('fx-win', 'fx-lose'), 900);
  if (ret > stake) winSparkles(el);
}

// ---- a result sound lights the game view: the arcade games, which do not pay through the store, show a result this way ----
// Each win, big win, coin rattle or cash-out pulses the view as a win, and each loss or bust as a loss, unless a glow is already
// showing (a game that glows through resultGlow or the store keeps its own). It runs with the sound off too.
// A game may play its sound before or after its own resultGlow (Pack Rip plays cash-out first, Penalty Shootout after), so the
// check waits one microtask for that call to land, and skips the view pulse when resultGlow ran within the last 300 ms: one win pulse.
const RESULT_PULSE = { win: 8, big: 8, coins: 8, cashout: 8, lose: 0, bust: 0 }; // the ret of each, against a stake of 1
onSfx((name) => {
  if (!(name in RESULT_PULSE)) return;
  queueMicrotask(() => {
    const main = document.getElementById('main');
    if (!main || main.classList.contains('fx-win') || main.classList.contains('fx-lose')) return;
    if (performance.now() - lastGlowAt < 300) return; // the game glowed its own stage for this result
    glow(main, RESULT_PULSE[name], 1);
  });
});

// ---- sparkles from the centre of a stage on a real win (the existing sparkle burst, on a layer over the page) ----
export function winSparkles(el, n = 12) {
  if (!el || reducedMotion()) return;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const layer = h('div', { class: 'fx-sparkle-layer', 'aria-hidden': 'true' });
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;';
  document.body.append(layer);
  burst(layer, r.left + r.width / 2, r.top + r.height / 2, n);
  setTimeout(() => layer.remove(), 1100);
}

// ---- a small burst of gold coins from the middle of a stage, for a win of three to ten times the stake (the shower takes over at ten) ----
export function chipBurst(el, n = 10) {
  if (!el || reducedMotion()) return;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const layer = h('div', { class: 'fx-chip-layer', 'aria-hidden': 'true' });
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;';
  document.body.append(layer);
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const { silver, bar } = loadWinArt();
  for (let i = 0; i < n; i++) {
    // mostly gold coins, every third one silver, and one small bar in the middle of the throw
    const kind = i === 4 ? bar : i % 3 === 1 ? silver : coinImg;
    const c = h('img', { class: kind === bar ? 'fx-chip bar' : 'fx-chip', src: kind.src, alt: '' });
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5; // most of the coins go up first
    const d = 70 + Math.random() * 90;
    c.style.left = x + 'px';
    c.style.top = y + 'px';
    c.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
    c.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
    c.style.setProperty('--rot', (Math.random() * 540 - 270).toFixed(0) + 'deg');
    c.style.animationDelay = (i * 0.02).toFixed(2) + 's';
    layer.append(c);
  }
  setTimeout(() => layer.remove(), 1600);
}

// ---- spin shimmer: a light sheen across the stage while a round is running ----
export function spinning(el, on) {
  el?.classList.toggle('fx-spinning', !!on);
}

// ---- the result glow for every game: watch the store for a finished round ----
// Most games never call resultGlow. The store knows what a round staked and what it returned, so this compares the
// two when a round finishes and glows the view. The check waits one tick, so that a game's own resultGlow call, or
// a payout made just after the round is finished, lands first. A game that glowed itself is then left alone.
let seen = getSession();
let glowQueued = false;
// a game with several rounds in flight (Plinko's balls) sends 'freeplay:round' with each closing round's own { stake, ret } before
// it closes it: the session's totals also hold the stakes still in the air, so they cannot judge one ball. Every round sent in the
// same pass is judged on its own; the pass celebrates the strongest one (js/seats.js still reads the pass as one result)
const tierOf = (stake, ret) => (stake > 0 && ret >= stake * 3 ? (ret >= stake * 30 ? 'mega' : ret >= stake * 10 ? 'big' : 'small') : null);
const TIER_RANK = { mega: 3, big: 2, small: 1 };
let sent = [];
addEventListener('freeplay:round', ({ detail }) => {
  sent.push({ stake: detail.stake, ret: detail.ret });
});
subscribe(() => {
  if (!winArt && getSession().wagered > seen.wagered) loadWinArt(); // a first stake is down: have the win art ready before the round ends
  if (glowQueued || getSession().rounds === seen.rounds) return;
  glowQueued = true;
  setTimeout(() => {
    glowQueued = false;
    const now = getSession();
    const own = sent; // the rounds a game sent for the rounds closing now (see above), each judged on its own
    sent = [];
    if (now.rounds === seen.rounds) return; // settled by leaving its screen: nothing to celebrate on the next one
    const rounds = own.length ? own : [{ stake: now.wagered - seen.wagered, ret: now.won - seen.won }];
    seen = now;
    // the strongest round of the pass is the one shown: its tier first, then the bigger net gain (a loss still glows the view)
    let best = null;
    let coinCue = false; // a round at five times its stake or more (under ten) gets the coin sound, whichever ball it was
    for (const r of rounds) {
      const rank = TIER_RANK[tierOf(r.stake, r.ret)] ?? 0;
      const bestRank = best ? TIER_RANK[tierOf(best.stake, best.ret)] ?? 0 : -1;
      if (!best || rank > bestRank || (rank === bestRank && r.ret - r.stake > best.ret - best.stake)) best = r;
      if (r.stake > 0 && r.ret >= r.stake * 5 && r.ret < r.stake * 10) coinCue = true;
    }
    const { stake, ret } = best;
    if (performance.now() - lastGlowAt > 300) glow(document.getElementById('main'), ret, stake);
    // a big win (ten times the stake or more) gets the coin shower and banner, unless the game showed its own
    // plinko: a landing that pays five times the stake or more gets the coin sound on top of the cash-out
    if (coinCue && location.hash === '#/plinko') sfx('coins', 20);
    // the win moment is the route's family's own (js/fx-families.js): small from three times the stake, big from ten, mega from thirty.
    // A game that showed its own big win just now keeps it, so the family moment is not stacked on top of it.
    const family = familyOf(location.hash.replace(/^#\//, ''));
    const tier = tierOf(stake, ret);
    const bigShown = performance.now() - lastBigAt <= 300;
    if (family && tier && (tier === 'small' || !bigShown)) celebrate(document.getElementById('main'), family, tier, reducedMotion());
    // a route with no family keeps the shared chip burst (item 172) and the coin shower below
    else if (tier === 'small') chipBurst(document.getElementById('main'));
    if ((tier === 'big' || tier === 'mega') && !bigShown) {
      // thirty times the stake or more is a mega win, the same as the slot machines show
      const mega = ret >= stake * 30;
      if (!family) {
        coinShower(mega ? 150 : 80);
        if (mega) confetti(140);
        else streamers(70);
      }
      winBanner(mega ? 'MEGA WIN' : 'BIG WIN', ret - stake);
    }
  }, 0);
});
// a stake left unfinished on another screen must not count against the next game's first round
addEventListener('hashchange', () => {
  seen = getSession();
  // the screen being left may pay its round as it unmounts, after this listener; that is not a result to glow on the next screen
  setTimeout(() => {
    seen = getSession();
    sent = [];
  }, 0);
});

// ---- mini-games: sound and a pop from the score line and the result overlay ----
// Every mini-game draws into the shared frame (js/minigames/frame.js): a `.mg-score` that holds the points and a
// `.mg-overlay` that is hidden while a round runs. Watching those two means no mini-game needs its own hook. Points
// going up is a hit; going down is a penalty (a bomb, a missed gem, a wrong pair); the overlay returning ends the round.
let penaltyUntil = 0; // set by a tap on a bomb hole (whack): a score drop just after it is a penalty
let mgLast = null; // the last score seen on the mounted mini-game, or null when none is mounted
let mgRunning = false;
const mgPop = (el, cls) => {
  el.classList.remove('mg-pop', 'mg-hurt');
  void el.offsetWidth; // restart the animation for a repeat hit
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 350);
};
new MutationObserver((records) => {
  const sc = document.querySelector('.mg-score');
  if (!sc) {
    mgLast = null;
    mgRunning = false;
    return;
  }
  for (const r of records) {
    if (r.type !== 'attributes' || !r.target.classList?.contains('mg-overlay')) continue;
    if (r.target.dataset.peek !== undefined) continue; // frame.peek(): the card only steps aside
    if (r.target.hidden) {
      mgRunning = true; // the start overlay went away: a round is running
      mgLast = parseInt(sc.textContent, 10) || 0;
      sfx('chip'); // the round starts: a chip goes down (memory's start was silent)
    } else if (mgRunning) {
      mgRunning = false; // the overlay came back: the round is over
      // The result's sounds are the game's own (js/minigames/cue.js); a second one here doubled them, and could play the
      // lose sound over a cracked lock. A new best still sparkles, so it shows as well as sounds.
      const heading = r.target.querySelector('h3')?.textContent || '';
      if (/new best|first score/i.test(heading)) winSparkles(sc, 14);
    }
  }
  const n = parseInt(sc.textContent, 10);
  if (Number.isNaN(n)) return;
  if (mgLast === null) mgLast = n;
  else if (mgRunning && n !== mgLast) {
    if (n > mgLast) {
      // a big jump (whack's crown is 30 points, the gem 10) rings the chime; a small one the coin
      sfx(n - mgLast >= 25 ? 'chime' : 'coin', 3);
      mgPop(sc, 'mg-pop');
    } else if (n > 0) {
      // a drop is neutral, unless a tap just landed on a bomb (whack's bomb costs points: the flash and the buzz)
      if (performance.now() < penaltyUntil) {
        sfx('lose');
        mgPop(sc, 'mg-hurt');
      } else {
        sfx('click');
      }
    }
  }
  mgLast = n;
}).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });

// ---- level up: a fanfare and sparkles on the level number when the player reaches a new level ----
// The progress page shows the level in `.pg-level`; a rise in that number is a level up.
let shownLevel = null;
const levelEl = () => document.querySelector('.pg-level');
new MutationObserver(() => {
  const el = levelEl();
  if (!el) {
    shownLevel = null;
    return;
  }
  const m = /\d+/.exec(el.textContent || ''); // the text reads "Level 2"
  if (!m) return;
  const n = parseInt(m[0], 10);
  if (shownLevel !== null && n > shownLevel) {
    sfx('win');
    winSparkles(el, 16);
  }
  shownLevel = n;
}).observe(document.body, { subtree: true, childList: true, characterData: true });

// ---- blackjack: a natural (the first two cards are 21) gets a chime of its own, once per hand ----
// blackjack.js writes "Blackjack! Pays 3 to 2." into its message line when the player holds a natural.
let naturalShowing = false;
new MutationObserver(() => {
  const msg = document.querySelector('.bj-message, .dice-message');
  const now = /^Blackjack! Pays 3 to 2\./.test((msg?.textContent || '').trim());
  if (now && !naturalShowing) sfx('chime', 5);
  naturalShowing = now;
}).observe(document.body, { subtree: true, childList: true, characterData: true });

// ---- roulette: the green zero rings its own chime, after the spin settles ----
// roulette.js writes the winning number into `.rl-result` when the spin lands; zero is the only green number.
let zeroShowing = false; // the chime fires once, on the change into zero, not on every write of the same text
new MutationObserver((records) => {
  for (const r of records) {
    const el = r.target.nodeType === 3 ? r.target.parentElement : r.target;
    if (!el?.classList?.contains('rl-result')) continue;
    const now = (el.textContent || '').trim() === '0';
    if (now && !zeroShowing) sfx('chime', 1);
    zeroShowing = now;
  }
}).observe(document.body, { subtree: true, childList: true, characterData: true });

// ---- memory: a matched pair rings a chime (memory.js adds class `match` to both cards) ----
let lastMatchAt = 0;
let lastFlipBackAt = 0;
new MutationObserver((records) => {
  for (const r of records) {
    if (!r.target.classList?.contains('gp-card') || !r.target.classList.contains('match')) continue;
    if ((r.oldValue || '').split(/\s+/).includes('match')) continue;
    if (performance.now() - lastMatchAt > 150) sfx('chime', 2); // both cards of a pair are marked together: one chime
    // the matched card also lights up, as a win does (900 ms, the same keyframes as the result glow)
    r.target.classList.add('fx-win');
    setTimeout(() => r.target.classList.remove('fx-win'), 900);
    lastMatchAt = performance.now();
  }
  // a mismatch turns both cards back over: one soft card sound for the pair (`up` removed, no `match`)
  for (const r of records) {
    if (!r.target.classList?.contains('gp-card') || r.target.classList.contains('up') || r.target.classList.contains('match')) continue;
    if (!(r.oldValue || '').split(/\s+/).includes('up')) continue;
    if (performance.now() - lastFlipBackAt > 150) sfx('card');
    lastFlipBackAt = performance.now();
  }
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

// ---- catch: losing a life (a missed gem or a bomb) plays a buzz; the hearts drop from the lives line ----
let heartsShown = null;
new MutationObserver(() => {
  // Gem Catch shows its lives in the HUD's Time stat ("2 lives"); a drop in that count plays the bust sound.
  const el = document.querySelector('.mg-time');
  const m = el && el.textContent.trim().match(/^(\d+) li(?:fe|ves)$/);
  if (!m) {
    heartsShown = null;
    return;
  }
  const n = Number(m[1]);
  if (heartsShown !== null && n < heartsShown) sfx('bust');
  heartsShown = n;
}).observe(document.body, { subtree: true, childList: true, characterData: true });

// whack: a tap on a hole with a bomb in it marks the next score drop as a penalty
document.addEventListener('pointerdown', (e) => {
  const hole = e.target?.closest?.('.wg-hole');
  if (hole && hole.querySelector('.wg-item.bomb')) penaltyUntil = performance.now() + 400;
}, true);

// ---- stack: a thud when a slab is dropped (a press or Space on the stack route) ----
// The slab's landing shows in the score (a pop); this adds the drop itself, so every press has a sound.
addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !e.repeat && location.hash === '#/stack') sfx('stop');
});
document.addEventListener('pointerdown', (e) => {
  if (location.hash === '#/stack' && e.target?.closest?.('.mg-board')) sfx('stop');
}, true);

// ---- Hold & Win: the vault's spin button reads BONUS while the bonus runs; the music changes to a faster copy, and a payout
// rattle sounds when the bonus is over ----
// vaultrush.js and vault3d.js set the spin button's text to BONUS when the feature starts, and back when it ends. The start
// already plays the game's own `bonus` fanfare, so the end plays a coin rattle instead, not a second fanfare.
let inBonus = false;
new MutationObserver(() => {
  const btn = document.querySelector('.btn-spin');
  if (!btn) {
    inBonus = false;
    return;
  }
  const now = (btn.textContent || '').trim() === 'BONUS';
  if (now === inBonus) return;
  const ended = inBonus && !now;
  inBonus = now;
  if (now) {
    setTrack('vaultbonus');
    return;
  }
  if (ended) sfx('coins', 16);
  if (location.hash === '#/vaultrush' || location.hash === '#/vaultboost') setTrack('vault');
}).observe(document.body, { subtree: true, childList: true, characterData: true });

// ---- star scatter: a win made only of stars (or a sin's seal) sparkles over the reels ----
let scatterCueAt = 0;
new MutationObserver((records) => {
  if (!records.some((r) => r.target.tagName === 'IMG' && r.target.classList?.contains('win') && !(r.oldValue || '').split(/\s+/).includes('win'))) return;
  const wins = [...document.querySelectorAll('.reel img.win')];
  const isScatter = (img) => /\/star\.svg|seal\.svg/.test(img.getAttribute('src') || '');
  if (wins.length >= 3 && wins.every(isScatter) && performance.now() - scatterCueAt > 1000) {
    scatterCueAt = performance.now();
    const cabinet = document.querySelector('.reel')?.closest('.cabinet') || document.querySelector('.reels');
    winSparkles(cabinet, 16);
  }
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

// ---- the crown wild filling in a line: a win that mixes the wild (crown, or the sins' halo) with another symbol ----
// Wild-only wins are cued by slotkit.js. A mixed win shows the wild on its cells too: one coin cue per spin.
let wildCueAt = 0;
new MutationObserver((records) => {
  if (!records.some((r) => r.target.tagName === 'IMG' && r.target.classList?.contains('win') && !(r.oldValue || '').split(/\s+/).includes('win'))) return;
  const wins = [...document.querySelectorAll('.reel img.win')];
  const isWild = (img) => /crown|halo/.test(img.getAttribute('src') || '');
  const mixed = wins.some(isWild) && wins.some((img) => !isWild(img));
  if (mixed && performance.now() - wildCueAt > 1000) {
    wildCueAt = performance.now();
    sfx('coins', 20);
  }
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

// ---- keno: a drawn ball that is one of your picks rings a chime (the others keep the draw tick) ----
// keno.js appends each drawn number as `.kn-ball`, with class `hit` when it matches a pick.
new MutationObserver((records) => {
  for (const r of records) {
    for (const node of r.addedNodes) {
      if (node.nodeType === 1 && node.classList?.contains('kn-ball') && node.classList.contains('hit')) sfx('chime', 2);
    }
  }
}).observe(document.body, { subtree: true, childList: true });

// ---- reaction: a chime when the pad turns green, so the player knows to tap ----
// quick-draw.js sets class `go` on the pad (`.qd-pad`) at the moment to tap; the change is the cue.
new MutationObserver((records) => {
  for (const r of records) {
    if (!r.target.classList?.contains('qd-pad') || !r.target.classList.contains('go')) continue;
    if ((r.oldValue || '').split(/\s+/).includes('go')) continue;
    sfx('chime', 6);
  }
  // a tap before the green: reaction.js sets class `early` on the pad
  for (const r of records) {
    if (!r.target.classList?.contains('qd-pad') || !r.target.classList.contains('early')) continue;
    if ((r.oldValue || '').split(/\s+/).includes('early')) continue;
    sfx('bust');
  }
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

// ---- the horse race finish: a bell and sparkles on the winning lane when the race is decided ----
// horses.js marks the winner with class `winner` on its lane once the race ends; the result sound plays after that.
new MutationObserver((records) => {
  for (const r of records) {
    if (!r.target.classList?.contains('hr-lane') || !r.target.classList.contains('winner')) continue;
    if ((r.oldValue || '').split(/\s+/).includes('winner')) continue; // already the winner before this change
    sfx('chime', 0);
    winSparkles(r.target, 10);
  }
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

// ---- reward pop-ups carry the picture their reward has elsewhere (css/toast-art.css): told apart by their wording ----
const RANK_STEPS = [40, 30, 20, 15, 10, 8, 5, 3, 1];
export const rankCoinFor = (level) => `rank-${RANK_STEPS.find((r) => level >= r)}`; // the chest-art coin of a level's rank

function toastArt(text) {
  const xp = Number(/^Achievement unlocked.*\+(\d+) XP/.exec(text)?.[1]);
  if (xp) return xp >= 50 ? 'gold' : xp >= 25 ? 'silver' : 'bronze'; // the progress page's medal for that achievement
  const level = Number(/^Level (\d+) ·/.exec(text)?.[1]);
  if (level) return rankCoinFor(level); // the coin of the rank reached
  if (/^\+\d+ XP for /.test(text)) return 'rosette';
  if (/^\+\d+ XP daily bonus/.test(text)) return 'gift';
  if (/^The chest held /.test(text)) return 'chest';
  return / in tokens$/.test(text) ? 'pouch' : null;
}

// ---- achievement unlocks: a chime and a few sparkles over the toast that announces one ----
// The achievement watcher shows the toast; this only listens for it, so nothing in features/ changes. Quiet toasts
// (the player's setting) produce no toast, so they make no sound either.
let lastUnlockChimeAt = 0;
new MutationObserver((records) => {
  for (const r of records) {
    for (const node of r.addedNodes) {
      if (node.nodeType !== 1 || !node.classList?.contains('toast')) continue;
      const art = toastArt(node.textContent || '');
      if (art) node.classList.add('toast-art', `ta-${art}`);
      if (!/^Achievement unlocked/.test(node.textContent || '')) continue;
      // achievements that unlock together chime once: each toast still sparkles
      if (performance.now() - lastUnlockChimeAt > 800) sfx('chime', 4);
      lastUnlockChimeAt = performance.now();
      winSparkles(node, 14);
    }
  }
// toasts sit in the live region inside the page, so watch the whole body (the filter above keeps it to toasts)
}).observe(document.body, { childList: true, subtree: true });

// ---- level-up reveal: the coin of the rank reached, light rays and a confetti shower, for a few seconds under the header.
// It takes no taps except its close button (Escape also closes it), and it waits out a big win banner rather than stack on it.
// Calm (reduced motion or reduced effects) keeps the card and drops the motion. The card plays no sound of its own: the
// level-up flourish is the single cue for a level. The caller sends nothing for quiet toasts or for a level set by another tab.
// On a game or mini-game screen (.game-head or .mg-head) it shows the compact chip instead: a small coin, level and title,
// and a short shower, under the sticky top bar. A game screen has no chime, so a game's own result effect is never doubled
// (there is no priority queue for sound). It returns false when it shows nothing (a big win banner), so the caller falls back to the level toast; when it shows, the card carries the XP line that the toast would have. ----
export function levelReveal(level, title, newTitle, calm = false, nextXp = null) {
  if (document.querySelector('.bw') || (lastBigAt > 0 && performance.now() - lastBigAt < 2500)) return false; // lastBigAt starts at 0: no banner yet
  // a game or mini-game screen gets the compact chip: a small coin under the top bar (it takes no taps but its close button)
  const compact = !!document.querySelector('.game-head, .mg-head');
  document.querySelector('.lvl-reveal')?.remove();
  const close = h('button', { class: 'lvl-close', type: 'button', 'aria-label': 'Close', text: '×' });
  const cls = ['lvl-reveal', calm && 'calm', compact && 'compact'].filter(Boolean).join(' ');
  const card = h('div', { class: cls },
    h('div', { class: 'lvl-rays', 'aria-hidden': 'true' }),
    h('img', { class: 'lvl-coin', src: `assets/chest/${rankCoinFor(level)}.webp`, alt: '' }),
    h('div', { class: 'lvl-text' },
      h('div', { class: 'lvl-kicker', text: newTitle ? 'New title' : 'Level up' }),
      h('div', { class: 'lvl-level', text: `Level ${level}` }),
      newTitle ? h('div', { class: 'lvl-title', text: title }) : null,
      Number.isFinite(nextXp) ? h('div', { class: 'lvl-next', text: `${nextXp} XP to level ${level + 1}` }) : null),
    close);
  let timer = 0;
  const onKey = (e) => { if (e.key === 'Escape') dismiss(); };
  const dismiss = () => {
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey, true);
    card.classList.add('out');
    setTimeout(() => card.remove(), 400);
  };
  close.addEventListener('click', dismiss);
  document.addEventListener('keydown', onKey, true);
  if (compact) {
    // start under the sticky top bar, not the toast offset (the toast's --toast-top lives on another element)
    const bar = document.querySelector('.topbar');
    if (bar) card.style.top = Math.ceil(bar.getBoundingClientRect().bottom) + 8 + 'px';
  }
  document.body.append(card);
  if (!calm) confetti(compact ? 18 : 48); // a short shower on the compact chip
  // no chime here: the level-up flourish (js/sound-modes.js) is the one level cue. It sounds 2.6 s after the level, so the card is silent
  // at first; a route change within those 2.6 s cancels it, and so does a level reached while leaving a round (accepted, see CHANGELOG)
  timer = setTimeout(dismiss, newTitle ? 4200 : 3000);
  return true;
}

// ---- press clicks: one 'click' for each press of a control in NAV_CLICK. The list covers the lobby, the progress page, and the game
// screen's Turbo, Auto spins, Stop and setup options, the header's Your numbers button, and the lobby's Jump back in chips and Jump to the games button.
// Hovering and focusing play nothing: an effect answers a press or a game event.
const NAV_CLICK = '.tile, .filter, .pg-page button, .pg-page a, .pg-card a, .fb-prev, .fb-next, .fb-pause, .shelf-step, .shelf-all, .no-match-clear, .jump-chip, .jump-floor, .pm-turbo, .pm-auto, .pm-stop, .pm-opt, .numbers-btn';
document.addEventListener('click', (e) => {
  // collecting the daily tokens is a small win: coins fall, the same as a big round
  if (e.target.closest?.('.claim .btn-primary')) {
    sfx('coin');
    coinShower(60);
    return;
  }
  // a memory card turns over: the card sound (the cards in memory were silent before)
  if (e.target.closest?.('.gp-card')) {
    sfx('card');
    return;
  }
  // a progress-page XP claim (the daily bonus or today's challenge) is a small reward: a coin and a few sparkles
  const xpClaim = e.target.closest?.('.pg-page .btn-primary');
  if (xpClaim) {
    sfx('coin');
    winSparkles(xpClaim, 8);
    return;
  }
  if (e.target.closest?.(NAV_CLICK)) sfx('click');
}, true);

// ---- screen transition: the view fades and rises in on each route change (off with reduced motion) ----
// main.js replaces the contents of #main on hashchange; this only restarts an animation on the element itself.
addEventListener('hashchange', () => {
  const view = document.getElementById('main');
  if (!view || reducedMotion()) return;
  view.classList.remove('view-enter');
  void view.offsetWidth; // restart the animation for each route change
  view.classList.add('view-enter');
  setTimeout(() => view.classList.remove('view-enter'), 450);
});
