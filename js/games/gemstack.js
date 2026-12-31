// Gem Stack: a free-play arcade game. Drop gem blocks onto a tower; each one that lands on the stack adds a level.
// Free play: no tokens are staked and nothing is paid out, so there is no return to measure, and rounds are not counted
// in Your numbers. The only thing kept is your best height, in this browser.
// Physics: Matter.js 0.20.0 (MIT), self-hosted in assets/vendor/matter/ and loaded the first time this screen opens.
import { h, onSpace, reducedMotion } from '../ui.js';
import { sfx } from '../audio.js';
import { resultGlow, chipBurst } from '../fx.js';
import { loadMatter } from '../physics.js';
import { paintBackdrop } from '../backdrop.js';
import { familyPicture } from '../families.js';

const W = 360;
const H = 540;
const GROUND_Y = H - 36; // top of the ground, in world units
const BLOCK_W = 136; // wider than the old 118 so a slightly off-center drop still holds
const BLOCK_H = 30;
const SPAWN_Y = 70; // screen height of the hovering block
const STEP = 1000 / 60; // fixed physics step, ms
const SETTLE_FRAMES = 24; // about 0.4 s almost still before a block counts as landed
const MAX_LAND_FRAMES = 420; // a block still moving after 7 s counts as landed
const COLORS = [
  ['#ff5d6c', '#8a1a2a'],
  ['#ffd24a', '#8a5a00'],
  ['#22d283', '#0b6a43'],
  ['#7be8ff', '#1b5f7a'],
  ['#b58cff', '#4a2a8a'],
  ['#ff8ad0', '#7a1f57'],
];
const BEST_KEY = 'freeplay.gemstack.best';
// the slabs are rendered stones (art lane, tools/assets/gem-bars.py), one over another in the order of COLORS; the drawn slab stays until the picture is in
const SLABS = new Image();
SLABS.src = 'assets/pieces/gem-slabs.webp';

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0; // private window or blocked storage: the best is for this visit only
  }
};
const writeBest = (n) => {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* not saved: fine */
  }
};

function rrect(g, x, y, w, hh, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + hh, r);
  g.arcTo(x + w, y + hh, x, y + hh, r);
  g.arcTo(x, y + hh, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// the arcade family's token set in the middle of the block on its route, at the block's height so the slab keeps its size; elsewhere, and until
// the token has loaded, the block is the game's own picture alone
function drawFamilyToken(g) {
  const token = familyPicture('token');
  if (!token) return;
  g.shadowColor = 'transparent';
  g.drawImage(token, -BLOCK_H / 2, -BLOCK_H / 2, BLOCK_H, BLOCK_H);
}

function drawBlock(g, x, y, angle, c, alpha = 1) {
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y);
  g.rotate(angle);
  g.shadowColor = 'rgba(0, 0, 0, 0.45)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 5;
  if (SLABS.complete && SLABS.naturalWidth) {
    g.drawImage(SLABS, 0, COLORS.indexOf(c) * 90, 408, 90, -BLOCK_W / 2, -BLOCK_H / 2, BLOCK_W, BLOCK_H);
    drawFamilyToken(g);
    g.restore();
    return;
  }
  const grad = g.createLinearGradient(0, -BLOCK_H / 2, 0, BLOCK_H / 2);
  grad.addColorStop(0, c[0]);
  grad.addColorStop(1, c[1]);
  g.fillStyle = grad;
  rrect(g, -BLOCK_W / 2, -BLOCK_H / 2, BLOCK_W, BLOCK_H, 7);
  g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = 'rgba(255, 255, 255, 0.45)'; // a highlight along the top edge
  rrect(g, -BLOCK_W / 2 + 7, -BLOCK_H / 2 + 4, BLOCK_W - 14, 5, 3);
  g.fill();
  g.fillStyle = 'rgba(255, 255, 255, 0.22)'; // one facet, so it reads as a cut gem
  g.beginPath();
  g.moveTo(BLOCK_W / 2 - 30, -BLOCK_H / 2 + 3);
  g.lineTo(BLOCK_W / 2 - 14, -BLOCK_H / 2 + 3);
  g.lineTo(BLOCK_W / 2 - 22, BLOCK_H / 2 - 3);
  g.lineTo(BLOCK_W / 2 - 34, BLOCK_H / 2 - 3);
  g.closePath();
  g.fill();
  drawFamilyToken(g);
  g.restore();
}

export function mount(root, ctx) {
  let M = null;
  let engine = null;
  let alive = true;
  let raf = 0;
  let last = 0;
  let acc = 0;
  let phase = 'loading'; // loading | aim | falling | over
  let tower = []; // { body, c, placed: { x, y } } from the bottom up
  let falling = null; // { body, color, still, frames }
  let score = 0;
  let best = readBest();
  let t = 0; // seconds spent aiming, drives the sway
  let camY = 0;
  let colorIdx = 0;
  let particles = [];
  let popups = [];
  let shake = 0;
  const offSpace = onSpace(() => (phase === 'over' ? restart() : drop()));

  const canvas = h('canvas', { class: 'gs-canvas', width: W, height: H, role: 'img', 'aria-label': 'Gem Stack play area. Drop the gem when it is over the tower.' });
  const g = canvas.getContext('2d');
  const scoreEl = h('span', { class: 'gs-score', text: '0' });
  const bestEl = h('span', { class: 'gs-best', text: 'Best ' + best });
  const message = h('div', { class: 'dice-message', text: 'Loading the physics…' });
  const dropBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Drop', disabled: true, onclick: () => drop() });
  const againBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Play again', hidden: true, onclick: () => restart() });
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (phase === 'aim') drop();
  });

  const topX = () => (tower.length ? tower[tower.length - 1].body.position.x : W / 2);
  /** Where a careful drop goes: the middle of the top four blocks, so a small lean is corrected rather than carried up. */
  const centreX = () => {
    const top = tower.slice(-4);
    return top.length ? top.reduce((sum, { body }) => sum + body.position.x, 0) / top.length : W / 2;
  };
  // The sway is kept slow enough to aim by eye: at most about 90 px a second, so a quarter-second reaction is about 20 px.
  const aimX = () => W / 2 + Math.sin(t * Math.min(1, 0.6 + score * 0.02)) * Math.min(W * 0.3, 56 + score * 1.5);

  function setup() {
    engine = M.Engine.create();
    engine.positionIterations = 10;
    engine.velocityIterations = 8;
    const ground = M.Bodies.rectangle(W / 2, GROUND_Y + 40, W * 4, 80, { isStatic: true, label: 'ground', friction: 0.9 });
    M.Composite.add(engine.world, ground);
  }

  function spark(x, y, c, n) {
    if (reducedMotion()) return;
    for (let i = 0; i < n; i++) particles.push({ x, y, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4 - 1, life: 1, c: c[0] });
  }

  function drop() {
    if (phase !== 'aim' || !ctx.ensureNoBreak()) return;
    const c = COLORS[colorIdx % COLORS.length];
    colorIdx++;
    const body = M.Bodies.rectangle(aimX(), camY + SPAWN_Y, BLOCK_W, BLOCK_H, { chamfer: { radius: 6 }, friction: 0.7, frictionStatic: 1, restitution: 0.05, density: 0.004, label: 'gem' });
    M.Composite.add(engine.world, body);
    falling = { body, c, still: 0, frames: 0 };
    phase = 'falling';
    dropBtn.disabled = true;
    message.className = 'dice-message';
    message.textContent = '';
    sfx('click');
  }

  /** Does a settled block sit on the tower? It must be one row above the top block, and roughly over it. */
  function judge(b) {
    const n = tower.length;
    if (n === 0) return Math.abs(b.position.y - (GROUND_Y - BLOCK_H / 2)) < BLOCK_H * 0.75;
    const top = tower[n - 1].body;
    return Math.abs(b.position.y - (top.position.y - BLOCK_H)) < BLOCK_H * 0.75 && Math.abs(b.position.x - top.position.x) < BLOCK_W * 0.8;
  }

  function landed() {
    const b = falling.body;
    const c = falling.c;
    const perfect = tower.length > 0 && Math.abs(b.position.x - topX()) < 6;
    falling = null;
    if (!judge(b)) return lose();
    tower.push({ body: b, c, placed: { x: b.position.x, y: b.position.y, angle: b.angle } });
    score = tower.length;
    scoreEl.textContent = String(score);
    spark(b.position.x, b.position.y, c, 14);
    sfx(score % 5 === 0 ? 'chime' : 'coin'); // a landed block is a win (it raises the tower and glows): a result sound, not the thud
    resultGlow(root, 2, 1); // a block that lands raises the tower a level: a win glow (one line, games lane)
    if (perfect) {
      popups.push({ text: 'Perfect!', x: b.position.x, y: b.position.y - BLOCK_H, life: 1 });
      sfx('coin');
    }
    message.className = 'dice-message';
    message.textContent = score === 1 ? 'Nice start. Keep going.' : '';
    phase = 'aim';
    dropBtn.disabled = false;
  }

  /**
   * Is the tower still standing? Blocks sink a few pixels under the weight above them, which is normal, so only a
   * sideways slide or a tilt counts: either means the stack is leaning past its base and is about to fall.
   */
  const towerStable = () => tower.every(({ body, placed }) => Math.abs(body.position.x - placed.x) < 12 && Math.abs(body.angle - placed.angle) < 0.14);

  function lose() {
    if (phase === 'over') return;
    phase = 'over';
    dropBtn.disabled = true;
    againBtn.hidden = false;
    shake = 14;
    const newBest = score > best;
    // a new best glows the view as a win before the bust sound, so the sound's loss pulse does not dim it
    if (newBest) resultGlow(root, 2, 1);
    sfx('bust');
    if (newBest) {
      best = score;
      writeBest(best);
      bestEl.textContent = 'Best ' + best;
    }
    if (newBest) {
      // a new best is a win: the message reads as one, and the tower throws coins (resultGlow adds the sparkles)
      message.className = 'dice-message win';
      message.textContent = `New best at ${score}! The tower fell, but the record stands.`;
      chipBurst(canvas, 14);
    } else {
      message.className = 'dice-message lose';
      message.textContent = score === 0 ? 'Missed the tower. Try again.' : `The tower fell at ${score}.`;
    }
  }

  function restart() {
    if (!M || !ctx.ensureNoBreak()) return;
    M.Composite.clear(engine.world, true); // keeps the ground
    tower = [];
    falling = null;
    particles = [];
    popups = [];
    score = 0;
    scoreEl.textContent = '0';
    t = 0;
    camY = 0;
    phase = 'aim';
    againBtn.hidden = true;
    dropBtn.disabled = false;
    message.className = 'dice-message';
    message.textContent = 'Drop a gem when it is over the tower.';
  }

  function step() {
    M.Engine.update(engine, STEP);
    if (phase === 'over') return;
    if (falling) {
      const b = falling.body;
      falling.frames++;
      const still = b.speed < 0.2 && Math.abs(b.angularVelocity) < 0.01;
      falling.still = still ? falling.still + 1 : 0;
      if (falling.still >= SETTLE_FRAMES || falling.frames >= MAX_LAND_FRAMES) landed();
    } else if (tower.length && !towerStable()) {
      lose();
    }
  }

  function updateFx(dt) {
    for (const p of particles) {
      p.x += (p.vx * dt) / 16;
      p.y += (p.vy * dt) / 16;
      p.vy += 0.15 * (dt / 16);
      p.life -= dt / 700;
    }
    particles = particles.filter((p) => p.life > 0);
    for (const p of popups) {
      p.y -= dt / 30;
      p.life -= dt / 900;
    }
    popups = popups.filter((p) => p.life > 0);
    shake = Math.max(0, shake - dt / 60);
  }

  function draw() {
    const top = GROUND_Y - tower.length * BLOCK_H;
    const wantCam = Math.min(0, top - 200); // scroll up only once the tower reaches the top of the screen
    camY += (wantCam - camY) * 0.06;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(W * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sk = shake ? (Math.random() - 0.5) * shake : 0;
    g.save();
    g.translate(sk, 0);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#2a1a6a');
    sky.addColorStop(1, '#07041a');
    g.fillStyle = sky;
    g.fillRect(-20, -20, W + 40, H + 40);
    paintBackdrop(g, (window.devicePixelRatio || 1) > 1.5 ? 'assets/bg-gemstack-1440.webp' : 'assets/bg-gemstack-720.webp', W, H, () => {}); // the gradient above stays underneath as the fallback (and fills the screen-shake margin)
    g.save();
    g.translate(0, -camY);

    // ground, with a gold lip
    const gg = g.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 200);
    gg.addColorStop(0, '#3b2a6b');
    gg.addColorStop(1, '#140b33');
    g.fillStyle = gg;
    g.fillRect(-40, GROUND_Y, W + 80, 240);
    g.fillStyle = '#f7c948';
    g.fillRect(-40, GROUND_Y, W + 80, 3);

    for (const { body, c } of tower) drawBlock(g, body.position.x, body.position.y, body.angle, c);
    if (falling) drawBlock(g, falling.body.position.x, falling.body.position.y, falling.body.angle, falling.c);

    if (phase === 'aim') {
      const ax = aimX();
      const ay = camY + SPAWN_Y;
      const c = COLORS[colorIdx % COLORS.length];
      g.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      g.setLineDash([4, 6]);
      g.beginPath();
      g.moveTo(ax, ay + BLOCK_H / 2);
      g.lineTo(ax, top - BLOCK_H / 2);
      g.stroke();
      g.setLineDash([]);
      drawBlock(g, ax, ay, 0, c, 0.92);
      canvas.dataset.aim = String(Math.round(ax));
    }
    canvas.dataset.target = String(Math.round(centreX()));

    for (const p of particles) {
      g.globalAlpha = Math.max(0, p.life);
      g.fillStyle = p.c;
      g.beginPath();
      g.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.textAlign = 'center';
    g.font = "22px 'Lilita One', Impact, system-ui, sans-serif";
    for (const p of popups) {
      g.globalAlpha = Math.max(0, p.life);
      g.fillStyle = '#ffe28a';
      g.fillText(p.text, p.x, p.y);
    }
    g.globalAlpha = 1;
    g.restore();
    g.restore();
  }

  function frame(now) {
    if (!alive) return;
    const dt = Math.min(100, now - last);
    last = now;
    if (phase === 'aim') t += dt / 1000;
    if (M) {
      acc += dt;
      while (acc >= STEP) {
        step();
        acc -= STEP;
      }
      updateFx(dt);
      draw();
    }
    raf = requestAnimationFrame(frame);
  }

  root.append(
    h(
      'section',
      { class: 'game gemstack' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Gem Stack' }), h('span', { class: 'muted small', text: 'Free play · no tokens' })),
      h('div', { class: 'gs-hud' }, h('div', { class: 'gs-stat' }, h('span', { class: 'label', text: 'HEIGHT' }), scoreEl), bestEl),
      h('div', { class: 'gs-screen' }, canvas),
      message,
      h('div', { class: 'gs-actions' }, dropBtn, againBtn),
      h('p', { class: 'hint', text: 'Drop each gem so it lands on the tower. A miss or a fall ends the run. Nothing here uses tokens or pays out: it is just for fun.' }),
    ),
  );

  loadMatter()
    .then((m) => {
      if (!alive) return;
      M = m;
      setup();
      phase = 'aim';
      dropBtn.disabled = false;
      message.textContent = 'Drop a gem when it is over the tower.';
      last = performance.now();
      raf = requestAnimationFrame(frame);
    })
    .catch((err) => {
      console.error(err);
      message.className = 'dice-message lose';
      message.textContent = 'The physics library did not load. Reload the page to try again.';
    });

  return {
    unmount() {
      alive = false;
      cancelAnimationFrame(raf);
      offSpace();
      if (M && engine) M.Engine.clear(engine);
    },
  };
}
