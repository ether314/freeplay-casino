// Pachinko: a free-play board. Tap to drop a ball; it bounces down through the pins and lands in one of seven bins. Each bin
// keeps a count, so the histogram fills up and shows how the balls fall. Free play: nothing is staked or paid, and rounds do
// not count in Your numbers. Physics: Matter.js, loaded through js/physics.js.
import { h, onSpace, reducedMotion } from '../ui.js';
import { sfx } from '../audio.js';
import { loadMatter } from '../physics.js';
import { paintBackdrop } from '../backdrop.js';
import { drawSphere, spriteCanvas } from '../ball-sprite.js';
import { familyPicture, pieceUrl } from '../families.js';

const W = 360;
const H = 540;
const BINS = 7;
const BIN_W = W / BINS;
const BIN_TOP = H - 74; // the bins start here; a ball is counted once it is below BIN_TOP + 30
const PIN_R = 4.5;
const ROWS = 9;
const ROW_GAP = 40;
const TOP_PIN_Y = 110;
const BALL_R = 6.5;
const MAX_BALLS = 48;
const STEP = 1000 / 60;
// Bounce and drag are low on purpose. A livelier board sends balls ricocheting off the side walls into the edge bins.
const PIN_BOUNCE = 0.2;
const BALL_BOUNCE = 0.2;
const AIR_DRAG = 0.02;

export function mount(root, ctx) {
  let M = null;
  let engine = null;
  let ready = false;
  let alive = true;
  let raf = 0;
  let last = 0;
  let acc = 0;
  let balls = []; // { body, c }
  let counts = new Array(BINS).fill(0);
  let total = 0;
  let particles = [];
  let lastTick = 0;
  let hoverX = W / 2;
  const offSpace = onSpace(() => dropAt(hoverX));

  const canvas = h('canvas', { class: 'gs-canvas', width: W, height: H, role: 'img', 'aria-label': 'Pachinko board. Tap the board to drop a ball.' });
  const g = canvas.getContext('2d');
  const countEl = h('span', { class: 'gs-score', text: '0' });
  const inFlight = h('span', { class: 'gs-best', text: 'in play: 0' });
  const message = h('div', { class: 'dice-message', text: 'Loading the physics…' });
  const dropBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Drop a ball', disabled: true, onclick: () => dropAt(hoverX) });
  const resetBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Reset the counts', onclick: () => reset() });
  const bars = Array.from({ length: BINS }, () => h('i', { style: 'height:0%' }));
  const bins = h('div', { class: 'pc-bins', role: 'img', 'aria-label': 'Balls in each bin' }, bars.map((b, i) => h('div', { class: 'pc-bin' }, h('span', { class: 'pc-count', text: '0' }), h('div', { class: 'pc-bar' }, b), h('span', { class: 'pc-label', text: String(i + 1) }))));

  const toLogical = (e) => {
    const r = canvas.getBoundingClientRect();
    return ((e.clientX - r.left) * W) / r.width;
  };
  canvas.addEventListener('pointermove', (e) => (hoverX = clamp(toLogical(e))));
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    hoverX = clamp(toLogical(e));
    dropAt(hoverX);
  });
  const clamp = (x) => Math.max(BALL_R + 2, Math.min(W - BALL_R - 2, x));

  function setup() {
    engine = M.Engine.create();
    engine.positionIterations = 8;
    engine.velocityIterations = 6;
    const bodies = [];
    // side walls and a floor under the bins, so a ball that misses every bin cannot escape
    bodies.push(M.Bodies.rectangle(-10, H / 2, 20, H * 2, { isStatic: true }));
    bodies.push(M.Bodies.rectangle(W + 10, H / 2, 20, H * 2, { isStatic: true }));
    bodies.push(M.Bodies.rectangle(W / 2, H + 10, W * 2, 20, { isStatic: true, label: 'floor' }));
    // staggered pins: even rows sit on the bin boundaries, odd rows at the bin centres, so a ball has to zig-zag
    for (let r = 0; r < ROWS; r++) {
      const y = TOP_PIN_Y + r * ROW_GAP;
      const xs = r % 2 ? Array.from({ length: BINS }, (_, c) => (c + 0.5) * BIN_W) : Array.from({ length: BINS - 1 }, (_, c) => (c + 1) * BIN_W);
      for (const x of xs) bodies.push(M.Bodies.circle(x, y, PIN_R, { isStatic: true, restitution: PIN_BOUNCE, friction: 0, label: 'pin' }));
    }
    // the bin dividers: thin walls from the bin line down to the floor
    for (let i = 0; i <= BINS; i++) bodies.push(M.Bodies.rectangle(i * BIN_W, BIN_TOP + 40, 4, 80, { isStatic: true, label: 'divider' }));
    M.Composite.add(engine.world, bodies);
    M.Events.on(engine, 'collisionStart', (ev) => {
      const now = performance.now();
      for (const pair of ev.pairs) {
        if (pair.bodyA.label === 'pin' || pair.bodyB.label === 'pin') {
          if (now - lastTick > 90) {
            lastTick = now;
            sfx('tick');
          }
        }
      }
    });
  }

  function dropAt(x) {
    if (!ready || !alive || !ctx.ensureNoBreak()) return;
    if (balls.length >= MAX_BALLS) {
      message.className = 'dice-message';
      message.textContent = 'Plenty in play. Wait for a few to land.';
      return;
    }
    // A little randomness on every drop, so no two balls take the same path: the spawn point and the first sideways push.
    const body = M.Bodies.circle(clamp(x + (Math.random() - 0.5) * 12), 24, BALL_R, { restitution: BALL_BOUNCE, friction: 0.02, frictionAir: AIR_DRAG, density: 0.003, label: 'ball' });
    M.Composite.add(engine.world, body);
    M.Body.setVelocity(body, { x: (Math.random() - 0.5) * 0.8, y: 0 });
    balls.push({ body, c: `hsl(${Math.floor(Math.random() * 360)} 90% 65%)` });
    sfx('chip');
    message.className = 'dice-message';
    message.textContent = '';
  }

  function binAt(x) {
    return Math.max(0, Math.min(BINS - 1, Math.floor(x / BIN_W)));
  }

  function landed(b) {
    const bin = binAt(b.body.position.x);
    counts[bin]++;
    total++;
    particles.push(...burst(b.body.position.x, H - 30, b.c, reducedMotion() ? 0 : 10));
    M.Composite.remove(engine.world, b.body);
    sfx('coin');
    countEl.textContent = String(total);
    refreshBins();
  }

  function burst(x, y, c, n) {
    const out = [];
    for (let i = 0; i < n; i++) out.push({ x, y, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 4 - 1, life: 1, c });
    return out;
  }

  function refreshBins() {
    const max = Math.max(1, ...counts);
    counts.forEach((n, i) => {
      bars[i].style.height = `${(n / max) * 100}%`;
      bins.children[i].querySelector('.pc-count').textContent = String(n);
    });
  }

  function reset() {
    counts = new Array(BINS).fill(0);
    total = 0;
    countEl.textContent = '0';
    refreshBins();
    message.textContent = 'Counts cleared. Balls in play keep falling.';
  }

  function step() {
    M.Engine.update(engine, STEP);
    // a ball counts as landed once it is in the bin zone, has slowed, or has fallen past the board
    for (const b of balls) {
      const y = b.body.position.y;
      if (y > BIN_TOP + 30 || y > H + 20) b.done = true;
    }
    const finished = balls.filter((b) => b.done);
    balls = balls.filter((b) => !b.done);
    finished.forEach(landed);
    inFlight.textContent = `in play: ${balls.length}`;
  }

  function updateFx(dt) {
    for (const p of particles) {
      p.x += (p.vx * dt) / 16;
      p.y += (p.vy * dt) / 16;
      p.vy += 0.2 * (dt / 16);
      p.life -= dt / 600;
    }
    particles = particles.filter((p) => p.life > 0);
  }

  let pinSprite = null;
  function draw() {
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(W * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintBackdrop(g, (window.devicePixelRatio || 1) > 1.5 ? 'assets/bg-pegs-board-720.webp' : 'assets/bg-pegs-board-360.webp', W, H, () => {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#2a1a6a');
      bg.addColorStop(1, '#07041a');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
    });

    // pins
    // each pin is a brass nail head (art lane, assets/pieces/pk-pin.webp) with its own small shadow, drawn from one sprite made once per pixel
    // ratio; a lit stud stands in until the picture loads
    const pinUrl = pieceUrl('pellet', 'assets/pieces/pk-pin.webp'); // the arcade family's pellet on its route, the brass nail head elsewhere
    const pinPic = spriteCanvas(pinUrl, Math.round(PIN_R * 2.3 * dpr));
    if (!pinSprite || pinSprite.dpr !== dpr || (pinPic && (!pinSprite.rendered || pinSprite.url !== pinUrl))) {
      const size = Math.ceil(PIN_R * 2 + 6);
      const c = document.createElement('canvas');
      c.width = c.height = Math.round(size * dpr);
      const pg = c.getContext('2d');
      pg.scale(dpr, dpr);
      const grad = pg.createRadialGradient(size / 2 - PIN_R * 0.35, size / 2 - PIN_R * 0.4, 0.3, size / 2, size / 2, PIN_R);
      grad.addColorStop(0, '#fffbe6');
      grad.addColorStop(0.45, '#ffe28a');
      grad.addColorStop(1, '#b9892a');
      pg.fillStyle = grad;
      if (pinPic) {
        pg.shadowColor = 'rgba(0, 0, 0, 0.5)';
        pg.shadowBlur = 2 * dpr;
        pg.shadowOffsetY = 1.5 * dpr;
        pg.drawImage(pinPic, size / 2 - PIN_R * 1.15, size / 2 - PIN_R * 1.15, PIN_R * 2.3, PIN_R * 2.3);
      } else {
        pg.beginPath();
        pg.arc(size / 2, size / 2, PIN_R, 0, Math.PI * 2);
        pg.fill();
      }
      pinSprite = { canvas: c, size, dpr, rendered: !!pinPic, url: pinUrl };
    }
    for (const body of engine.world.bodies) {
      if (body.label !== 'pin') continue;
      g.drawImage(pinSprite.canvas, body.position.x - pinSprite.size / 2, body.position.y - pinSprite.size / 2, pinSprite.size, pinSprite.size);
    }

    // bins
    for (let i = 0; i < BINS; i++) {
      const x = i * BIN_W;
      const grad = g.createLinearGradient(0, BIN_TOP, 0, H);
      grad.addColorStop(0, 'rgba(255, 226, 138, 0.18)');
      grad.addColorStop(1, 'rgba(255, 226, 138, 0.04)');
      g.fillStyle = grad;
      g.fillRect(x + 2, BIN_TOP, BIN_W - 4, H - BIN_TOP);
      g.fillStyle = 'rgba(255, 226, 138, 0.7)';
      g.font = "15px 'Lilita One', Impact, system-ui, sans-serif";
      g.textAlign = 'center';
      g.fillText(String(counts[i]), x + BIN_W / 2, BIN_TOP + 18);
    }
    g.fillStyle = '#f7c948';
    g.fillRect(0, BIN_TOP, W, 3);

    // balls
    const token = familyPicture('token'); // the arcade family's token on its route, the lit sphere elsewhere
    for (const b of balls) {
      g.fillStyle = b.c;
      g.shadowColor = b.c;
      g.shadowBlur = 8;
      g.beginPath();
      g.arc(b.body.position.x, b.body.position.y, BALL_R, 0, Math.PI * 2);
      g.fill();
      g.shadowBlur = 0;
      // a lit-sphere look (art lane): a soft highlight up and to the left, and a shaded lower edge
      const bx = b.body.position.x;
      const by = b.body.position.y;
      // the token is one picture, not a two-layer sphere sheet: drawn whole, over the ball's colored glow
      if (token) {
        g.drawImage(token, bx - BALL_R, by - BALL_R, BALL_R * 2, BALL_R * 2);
        continue;
      }
      if (drawSphere(g, 'assets/balls/chrome.webp', bx, by, BALL_R)) continue; // the rendered sphere's light over the ball's color (js/ball-sprite.js); the gradient below is the fallback
      const sheen = g.createRadialGradient(bx - BALL_R * 0.35, by - BALL_R * 0.4, 0.4, bx, by, BALL_R);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      sheen.addColorStop(0.4, 'rgba(255, 255, 255, 0.14)');
      sheen.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
      g.fillStyle = sheen;
      g.beginPath();
      g.arc(bx, by, BALL_R, 0, Math.PI * 2);
      g.fill();
    }

    // drop guide
    if (ready) {
      g.setLineDash([3, 6]);
      g.strokeStyle = 'rgba(255, 226, 138, 0.4)';
      g.beginPath();
      g.moveTo(hoverX, 0);
      g.lineTo(hoverX, 20);
      g.stroke();
      g.setLineDash([]);
    }

    for (const p of particles) {
      g.globalAlpha = Math.max(0, p.life);
      g.fillStyle = p.c;
      g.beginPath();
      g.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function frame(now) {
    if (!alive) return;
    const dt = Math.min(100, now - last);
    last = now;
    if (M && ready) {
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
      { class: 'game pachinko' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Pachinko' }), h('span', { class: 'muted small', text: 'Free play · no tokens' })),
      h('div', { class: 'gs-hud' }, h('div', { class: 'gs-stat' }, h('span', { class: 'label', text: 'BALLS LANDED' }), countEl), inFlight),
      h('div', { class: 'gs-screen' }, canvas),
      h('div', { class: 'gs-actions' }, dropBtn, resetBtn),
      bins,
      message,
      h('p', { class: 'hint', text: 'Tap the board to drop a ball where you want it. Each ball bounces through the pins into a bin, and the bins show how often each one is hit. Nothing here uses tokens or pays out.' }),
    ),
  );

  loadMatter()
    .then((m) => {
      if (!alive) return;
      M = m;
      setup();
      ready = true;
      dropBtn.disabled = false;
      message.textContent = 'Tap the board to drop a ball.';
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
      if (M && engine) {
        M.Events.off(engine, 'collisionStart');
        M.Engine.clear(engine);
      }
    },
  };
}
