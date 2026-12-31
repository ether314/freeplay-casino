// Coin Pusher: a free-play arcade game. Tap the shelf to drop a coin; a plate slides back and forth and nudges the coins
// off the front edge into the tray. Coins pushed off are counted for this visit. Nothing is staked or paid out, and rounds
// are not counted in Your numbers. Physics: Matter.js, loaded through js/physics.js.
import { h, onSpace, reducedMotion } from '../ui.js';
import { sfx } from '../audio.js';
import { loadMatter } from '../physics.js';
import { paintBackdrop } from '../backdrop.js';
import { spriteCanvas } from '../ball-sprite.js';
import { pieceUrl } from '../families.js';
import { chipBurst } from '../fx.js';

const W = 360;
const H = 540;
const EDGE = 40; // the shelf's front edge; coins that pass it drop into the tray
const SHELF_Y = 380; // top of the shelf
const SHELF_T = 24;
const COIN_R = 15;
const PLATE_W = 16;
const PLATE_H = 64;
const PLATE_MIN = EDGE + 10; // far enough forward to push a coin off the edge
const PLATE_MAX = W - 10; // back against the right wall
const PLATE_SPEED = 0.9; // px per step
const STEP = 1000 / 60;
const MAX_COINS = 70; // oldest coins are taken away past this, so the shelf never jams for good
// the rendered paddle and shelf (art lane, from tools/assets/game-pieces.py); the gradients below stand in until they load
const piece = (name) => Object.assign(new Image(), { src: `assets/pieces/${name}.webp` });
const PLATE_PIC = piece('pusher-plate');
const SHELF_PIC = piece('pusher-shelf');
const loaded = (img) => img.complete && img.naturalWidth > 0;
const BIG_DROP = 3; // this many coins pushed off within one window is a big drop
const DROP_WINDOW_MS = 600; // coins that fall this close together count as one drop
const CELEBRATE_GAP_MS = 1500; // a burst and plaque never stack: at most one this often

export function mount(root, ctx) {
  let M = null;
  let engine = null;
  let plate = null;
  let plateX = PLATE_MAX;
  let dir = -1;
  let alive = true;
  let ready = false; // true once the physics has loaded
  let raf = 0;
  let last = 0;
  let acc = 0;
  let coins = [];
  let pushed = 0; // coins pushed off this visit
  let hoverX = W / 2;
  let flashes = []; // short gold flashes where a coin falls into the tray
  const offSpace = onSpace(() => dropAt(hoverX));
  let dropRun = { n: 0, at: -Infinity, shown: false }; // coins pushed off in the current window
  let lastCelebrateAt = -Infinity;
  let plaqueTimer = 0;

  const canvas = h('canvas', { class: 'gs-canvas', width: W, height: H, role: 'img', 'aria-label': 'Coin Pusher play area. Tap the shelf to drop a coin.' });
  const g = canvas.getContext('2d');
  const countEl = h('span', { class: 'gs-score', text: '0' });
  const shelfEl = h('span', { class: 'gs-best', text: 'on the shelf: 0' });
  const message = h('div', { class: 'dice-message', text: 'Loading the physics…' });
  const tray = h('span', { class: 'cp-tray', 'aria-hidden': 'true' }); // where the coins fall in: the burst starts here
  const plaque = h('div', { class: 'cp-plaque', 'aria-hidden': 'true' });
  const resetBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear the shelf', onclick: () => clearShelf() });
  const dropBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Drop a coin', disabled: true, onclick: () => dropAt(hoverX) });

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

  const clamp = (x) => Math.max(EDGE + COIN_R + 4, Math.min(W - COIN_R - 6, x));

  function setup() {
    engine = M.Engine.create();
    engine.positionIterations = 8;
    engine.velocityIterations = 6;
    const shelf = M.Bodies.rectangle((EDGE + W + 20) / 2, SHELF_Y + SHELF_T / 2, W - EDGE + 20, SHELF_T, { isStatic: true, friction: 0.4, label: 'shelf' });
    const wall = M.Bodies.rectangle(W + 10, H / 2, 20, H * 2, { isStatic: true, label: 'wall' });
    plate = M.Bodies.rectangle(plateX, SHELF_Y - PLATE_H / 2, PLATE_W, PLATE_H, { isStatic: true, chamfer: { radius: 4 }, friction: 0.3, label: 'plate' });
    M.Composite.add(engine.world, [shelf, wall, plate]);
  }

  function dropAt(x) {
    if (!ready || !alive || !ctx.ensureNoBreak()) return;
    const c = M.Bodies.circle(clamp(x), 40, COIN_R, { restitution: 0.12, friction: 0.25, frictionAir: 0.01, density: 0.0025, label: 'coin' });
    M.Composite.add(engine.world, c);
    coins.push(c);
    if (coins.length > MAX_COINS) {
      const old = coins.shift();
      M.Composite.remove(engine.world, old);
    }
    sfx('chip');
    message.className = 'dice-message';
    message.textContent = '';
    updateCounts();
  }

  function clearShelf() {
    if (!ready) return;
    for (const c of coins) M.Composite.remove(engine.world, c);
    coins = [];
    updateCounts();
    message.textContent = 'The shelf is clear. Keep tapping.';
  }

  // A big drop: a burst from the tray and a short "N coins!" plaque. It fires once per run of coins, and never within
  // CELEBRATE_GAP_MS of the last one, so the view does not stack.
  function noteDrop(got) {
    const now = performance.now();
    if (now - dropRun.at > DROP_WINDOW_MS) dropRun = { n: 0, at: now, shown: false };
    dropRun.n += got;
    dropRun.at = now;
    if (dropRun.n >= BIG_DROP && dropRun.shown) {
      // the run's plaque is still up: it keeps the running count, with no second burst
      if (plaque.classList.contains('show')) {
        plaque.textContent = `${dropRun.n} coins!`;
        clearTimeout(plaqueTimer);
        plaqueTimer = setTimeout(() => plaque.classList.remove('show'), 1200);
      }
      return;
    }
    if (dropRun.n < BIG_DROP || now - lastCelebrateAt < CELEBRATE_GAP_MS) return;
    dropRun.shown = true;
    lastCelebrateAt = now;
    chipBurst(tray, 12);
    plaque.textContent = `${dropRun.n} coins!`;
    plaque.classList.add('show');
    clearTimeout(plaqueTimer);
    plaqueTimer = setTimeout(() => plaque.classList.remove('show'), 1200);
  }

  function updateCounts() {
    countEl.textContent = String(pushed);
    shelfEl.textContent = `on the shelf: ${coins.length}`;
  }

  function step() {
    // The plate sweeps forward (left) to push coins off, then comes back to the wall.
    plateX += dir * PLATE_SPEED;
    if (plateX <= PLATE_MIN) dir = 1;
    if (plateX >= PLATE_MAX) dir = -1;
    M.Body.setPosition(plate, { x: plateX, y: SHELF_Y - PLATE_H / 2 });
    M.Engine.update(engine, STEP);

    let got = 0;
    coins = coins.filter((c) => {
      if (c.position.x < EDGE - COIN_R * 0.4 && !c.counted) {
        c.counted = true;
        got++;
        flashes.push({ x: EDGE - 10, life: 1 });
      }
      if (c.counted && c.position.y > H + 40) {
        M.Composite.remove(engine.world, c);
        return false;
      }
      return true;
    });
    if (got) {
      pushed += got;
      sfx(got >= 3 ? 'coins' : 'coin', got);
      noteDrop(got);
      updateCounts();
    }
  }

  function updateFx(dt) {
    for (const f of flashes) f.life -= dt / 600;
    flashes = flashes.filter((f) => f.life > 0);
  }

  function rrect(x, y, w, hh, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + hh, r);
    g.arcTo(x + w, y + hh, x, y + hh, r);
    g.arcTo(x, y + hh, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function drawCoin(x, y, angle, counted) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    // the rendered coin (js/ball-sprite.js, assets/coinpusher/coin.webp), turned to this coin's angle; the drawn coin below is the fallback until it has loaded
    const pic = spriteCanvas(pieceUrl('token', 'assets/coinpusher/coin.webp'), COIN_R * 2 * (window.devicePixelRatio || 1));
    if (pic) {
      g.globalAlpha = counted ? 0.7 : 1;
      g.drawImage(pic, -COIN_R, -COIN_R, COIN_R * 2, COIN_R * 2);
      g.restore();
      return;
    }
    const grad = g.createRadialGradient(-4, -5, 2, 0, 0, COIN_R);
    grad.addColorStop(0, '#fff3b0');
    grad.addColorStop(0.5, '#f7c948');
    grad.addColorStop(1, '#8a5a00');
    g.globalAlpha = counted ? 0.7 : 1;
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, COIN_R, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(138, 90, 0, 0.9)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, COIN_R - 3.5, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = 'rgba(255, 244, 200, 0.85)'; // a small star on the face
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 2.2 : 5.2;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
    g.restore();
  }

  function draw(dt) {
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(W * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    // cabinet back
    paintBackdrop(g, (window.devicePixelRatio || 1) > 1.5 ? 'assets/bg-pusher-1440.webp' : 'assets/bg-pusher-720.webp', W, H, () => {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#1d1250');
      bg.addColorStop(1, '#07041a');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      for (let y = 0; y < H; y += 28) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
      }
    });

    // the tray, where coins fall through the edge
    const tray = g.createLinearGradient(0, SHELF_Y, 0, H);
    tray.addColorStop(0, '#5a3414');
    tray.addColorStop(1, '#140b33');
    g.fillStyle = tray;
    g.fillRect(0, SHELF_Y, EDGE, H - SHELF_Y);
    // a wood rim round the tray (art lane, round one hundred and twenty-two, item WC), in the backdrop's wood: a lit top lip and a dark inner
    // edge, so the tray reads as part of the cabinet and not a separate block beside it
    g.fillStyle = '#9a6a34';
    g.fillRect(0, SHELF_Y, EDGE, 4);
    g.fillStyle = '#6a4220';
    g.fillRect(EDGE - 4, SHELF_Y + 4, 4, H - SHELF_Y - 4);
    for (const f of flashes) {
      g.globalAlpha = Math.max(0, f.life);
      g.fillStyle = '#ffe28a';
      g.beginPath();
      g.arc(f.x, SHELF_Y + 30 + (1 - f.life) * 60, 5, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    // shelf
    if (loaded(SHELF_PIC)) g.drawImage(SHELF_PIC, EDGE, SHELF_Y, W - EDGE, SHELF_T);
    else {
      const sh = g.createLinearGradient(0, SHELF_Y, 0, SHELF_Y + SHELF_T);
      sh.addColorStop(0, '#f7c948');
      sh.addColorStop(1, '#8a5a00');
      g.fillStyle = sh;
      rrect(EDGE, SHELF_Y, W - EDGE, SHELF_T, 6);
      g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.35)';
      g.fillRect(EDGE + 6, SHELF_Y + 2, W - EDGE - 12, 3);
    }

    // coins (drawn before the plate so the plate sits in front of them)
    for (const c of coins) drawCoin(c.position.x, c.position.y, c.angle, c.counted);

    // plate: a chrome paddle that sweeps along the shelf
    if (loaded(PLATE_PIC)) g.drawImage(PLATE_PIC, plateX - PLATE_W / 2, SHELF_Y - PLATE_H, PLATE_W, PLATE_H);
    else {
      const pg = g.createLinearGradient(plateX - PLATE_W / 2, 0, plateX + PLATE_W / 2, 0);
      pg.addColorStop(0, '#ff8ad0');
      pg.addColorStop(0.5, '#ffd0ee');
      pg.addColorStop(1, '#ff4fa3');
      g.fillStyle = pg;
      rrect(plateX - PLATE_W / 2, SHELF_Y - PLATE_H, PLATE_W, PLATE_H, 4);
      g.fill();
    }

    // drop guide: where the next coin will fall
    if (ready && !reducedMotion()) {
      g.setLineDash([3, 6]);
      g.strokeStyle = 'rgba(255, 226, 138, 0.5)';
      g.beginPath();
      g.moveTo(hoverX, 0);
      g.lineTo(hoverX, SHELF_Y - COIN_R);
      g.stroke();
      g.setLineDash([]);
    }
    if (ready) {
      g.globalAlpha = 0.85;
      drawCoin(hoverX, 24, 0, false);
      g.globalAlpha = 1;
    }
  }

  function frame(now) {
    if (!alive) return;
    const dt = Math.min(100, now - last);
    last = now;
    if (M) {
      acc += dt;
      while (acc >= STEP) {
        step();
        acc -= STEP;
      }
      updateFx(dt);
      draw(dt);
    }
    raf = requestAnimationFrame(frame);
  }

  root.append(
    h(
      'section',
      { class: 'game coinpusher' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Coin Pusher' }), h('span', { class: 'muted small', text: 'Free play · no tokens' })),
      h('div', { class: 'gs-hud' }, h('div', { class: 'gs-stat' }, h('span', { class: 'label', text: 'PUSHED OFF' }), countEl), shelfEl),
      h('div', { class: 'gs-screen' }, canvas, tray, plaque),
      message,
      h('div', { class: 'gs-actions' }, dropBtn, resetBtn),
      h('p', { class: 'hint', text: 'Tap the shelf to drop a coin where you want it. The plate pushes coins off the front edge. Nothing here uses tokens or pays out: it is just for fun.' }),
    ),
  );

  loadMatter()
    .then((m) => {
      if (!alive) return;
      M = m;
      setup();
      ready = true;
      dropBtn.disabled = false;
      message.textContent = 'Tap the shelf to drop a coin.';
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
      clearTimeout(plaqueTimer);
      offSpace();
      if (M && engine) M.Engine.clear(engine);
    },
  };
}
