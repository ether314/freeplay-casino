// Gem Breaker: a free-play breakout game. Bounce the ball off the paddle and break the gems. Clear the wall for a new,
// faster level; you have three lives. Free play: no tokens are staked or paid, and rounds do not count toward the daily
// limit. Physics: Matter.js, loaded through js/physics.js.
import { h, isModalOpen, onSpace, reducedMotion } from '../ui.js';
import { sfx } from '../audio.js';
import { loadMatter } from '../physics.js';
import { paintBackdrop } from '../backdrop.js';
import { familyPicture } from '../families.js';

const W = 360;
const H = 540;
const WALL = 24; // the side walls and the ceiling sit this far outside the play area
const PAD_Y = H - 46;
const PAD_W = 88;
const PAD_H = 14;
const BALL_R = 7;
const COLS = 7;
const ROWS = 5;
const BRICK_H = 18;
const BRICK_GAP = 4;
const BRICK_TOP = 96;
const STEP = 1000 / 60;
const PAUSE_BEAT = 700; // ms the ball waits after a dialog or a hidden tab lets go of the round
const LIVES = 3;
const COLORS = ['#ff5d6c', '#ffd24a', '#22d283', '#7be8ff', '#b58cff'];
// the bricks are rendered stones side by side in the order of COLORS, and the paddle a gold rod (art lane, tools/assets/gem-bars.py); the drawn ones stay until the pictures are in
const BARS = new Image();
BARS.src = 'assets/pieces/gem-bars.webp';
const ROD = new Image();
ROD.src = 'assets/pieces/gem-paddle.webp';
const BRICK_SCORE = [50, 40, 30, 20, 10]; // the top row is worth most

export function mount(root, ctx) {
  let M = null;
  let engine = null;
  let alive = true;
  let ready = false;
  let raf = 0;
  let last = 0;
  let acc = 0;
  let ball = null;
  let paddle = null;
  let paddleX = W / 2;
  let launched = false;
  let speed = 5.2;
  let level = 1;
  let lives = LIVES;
  let score = 0;
  let bricks = []; // { body, row, col, cx, cy, bw }
  let pendingBreak = [];
  let pendingLost = false;
  let particles = [];
  let keys = { left: false, right: false };
  const offSpace = onSpace(() => launch());
  const onKey = (down) => (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = down;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = down;
  };
  const kd = onKey(true);
  const ku = onKey(false);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);

  const canvas = h('canvas', { class: 'gs-canvas', width: W, height: H, role: 'img', 'aria-label': 'Gem Breaker play area. Move the paddle with the pointer or the arrow keys, and launch with Space.' });
  const g = canvas.getContext('2d');
  const scoreEl = h('span', { class: 'gs-score', text: '0' });
  const livesEl = h('span', { class: 'gs-best', text: 'Lives ' + '● '.repeat(LIVES).trim() + ' · Level 1' });
  const message = h('div', { class: 'dice-message', text: 'Loading the physics…' });
  const launchBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Launch', disabled: true, onclick: () => launch() });
  const againBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'New game', hidden: true, onclick: () => newGame() });

  const toPlay = (e) => {
    const r = canvas.getBoundingClientRect();
    return ((e.clientX - r.left) * W) / r.width;
  };
  canvas.addEventListener('pointermove', (e) => {
    paddleX = clampPaddle(toPlay(e));
  });
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    paddleX = clampPaddle(toPlay(e));
    launch();
  });

  const clampPaddle = (x) => Math.max(WALL + PAD_W / 2, Math.min(W - WALL - PAD_W / 2, x));

  function buildBricks() {
    for (const b of bricks) M.Composite.remove(engine.world, b.body);
    bricks = [];
    const pad = WALL + 8;
    const bw = (W - 2 * pad) / COLS;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const cx = pad + col * bw + bw / 2;
        const cy = BRICK_TOP + row * (BRICK_H + BRICK_GAP) + BRICK_H / 2;
        const body = M.Bodies.rectangle(cx, cy, bw - 4, BRICK_H, { isStatic: true, label: 'brick', chamfer: { radius: 3 } });
        M.Composite.add(engine.world, body);
        bricks.push({ body, row, col, cx, cy, bw: bw - 4 });
      }
    }
  }

  function setup() {
    engine = M.Engine.create();
    engine.gravity.y = 0;
    engine.positionIterations = 8;
    engine.velocityIterations = 6;
    const walls = [
      M.Bodies.rectangle(W / 2, -WALL / 2, W + 2 * WALL, WALL, { isStatic: true, label: 'wall' }), // ceiling
      M.Bodies.rectangle(-WALL / 2, H / 2, WALL, H * 2, { isStatic: true, label: 'wall' }), // left
      M.Bodies.rectangle(W + WALL / 2, H / 2, WALL, H * 2, { isStatic: true, label: 'wall' }), // right
    ];
    paddle = M.Bodies.rectangle(paddleX, PAD_Y, PAD_W, PAD_H, { isStatic: true, label: 'paddle', chamfer: { radius: 7 } });
    ball = M.Bodies.circle(paddleX, PAD_Y - PAD_H / 2 - BALL_R - 1, BALL_R, { label: 'ball', restitution: 1, friction: 0, frictionAir: 0, frictionStatic: 0, inertia: Infinity });
    M.Composite.add(engine.world, [...walls, paddle, ball]);
    buildBricks();
    M.Events.on(engine, 'collisionStart', (ev) => {
      for (const pair of ev.pairs) {
        const { bodyA: a, bodyB: b } = pair;
        const other = a.label === 'ball' ? b : b.label === 'ball' ? a : null;
        if (!other) continue;
        if (other.label === 'brick') pendingBreak.push(other);
        if (other.label === 'paddle') bounceOffPaddle();
      }
    });
  }

  function bounceOffPaddle() {
    if (!launched) return;
    // the further from the middle of the paddle, the sharper the angle
    const offset = Math.max(-1, Math.min(1, (ball.position.x - paddle.position.x) / (PAD_W / 2)));
    const angle = offset * (Math.PI / 3); // up to 60 degrees from straight up
    M.Body.setVelocity(ball, { x: Math.sin(angle) * speed, y: -Math.cos(angle) * speed });
    sfx('tick');
  }

  function launch() {
    if (!ready || !alive) return;
    if (!launched && ctx.ensureNoBreak()) {
      launched = true;
      const angle = (Math.random() - 0.5) * 0.5;
      M.Body.setVelocity(ball, { x: Math.sin(angle) * speed, y: -Math.cos(angle) * speed });
      launchBtn.disabled = true;
      message.className = 'dice-message';
      message.textContent = '';
      sfx('click');
    }
  }

  function resetBall() {
    launched = false;
    M.Body.setVelocity(ball, { x: 0, y: 0 });
    M.Body.setAngularVelocity(ball, 0);
    M.Body.setPosition(ball, { x: paddle.position.x, y: PAD_Y - PAD_H / 2 - BALL_R - 1 });
    launchBtn.disabled = false;
  }

  function burst(x, y, color, n) {
    if (reducedMotion()) return;
    for (let i = 0; i < n; i++) particles.push({ x, y, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, life: 1, c: color });
  }

  function breakBricks() {
    for (const body of pendingBreak) {
      const b = bricks.find((x) => x.body === body);
      if (!b) continue;
      bricks = bricks.filter((x) => x !== b);
      M.Composite.remove(engine.world, body);
      score += BRICK_SCORE[b.row];
      burst(b.cx, b.cy, COLORS[b.row], 12);
      sfx('coin');
    }
    pendingBreak = [];
    scoreEl.textContent = String(score);
    if (bricks.length === 0 && ready) nextLevel();
  }

  function nextLevel() {
    level++;
    speed = Math.min(9, speed + 0.6);
    sfx('chime');
    buildBricks();
    resetBall();
    message.className = 'dice-message win';
    message.textContent = `Level ${level}. The ball is faster now.`;
    livesEl.textContent = livesText();
  }

  const livesText = () => 'Lives ' + '● '.repeat(lives).trim() + (lives < LIVES ? ' ' + '○ '.repeat(LIVES - lives).trim() : '') + ` · Level ${level}`;

  function loseLife() {
    lives--;
    sfx('bust');
    livesEl.textContent = livesText();
    if (lives <= 0) {
      message.className = 'dice-message lose';
      message.textContent = `Game over at ${score}. Play again?`;
      launchBtn.disabled = true;
      againBtn.hidden = false;
      launched = false;
      return;
    }
    message.className = 'dice-message lose';
    message.textContent = lives === 1 ? 'One life left.' : `${lives} lives left.`;
    resetBall();
  }

  function newGame() {
    if (!ctx.ensureNoBreak()) return;
    lives = LIVES;
    level = 1;
    speed = 5.2;
    score = 0;
    scoreEl.textContent = '0';
    livesEl.textContent = livesText();
    againBtn.hidden = true;
    buildBricks();
    resetBall();
    message.className = 'dice-message';
    message.textContent = 'Launch when you are ready.';
  }

  function step() {
    // keyboard steering, then the paddle moves to where it should be
    if (keys.left) paddleX = clampPaddle(paddleX - 6);
    if (keys.right) paddleX = clampPaddle(paddleX + 6);
    M.Body.setPosition(paddle, { x: paddleX, y: PAD_Y });
    if (!launched) M.Body.setPosition(ball, { x: paddle.position.x, y: PAD_Y - PAD_H / 2 - BALL_R - 1 });
    M.Engine.update(engine, STEP);
    if (launched) {
      // keep the speed constant, and stop the ball running flat
      const v = ball.velocity;
      const s = Math.hypot(v.x, v.y) || 1;
      let vx = (v.x / s) * speed;
      let vy = (v.y / s) * speed;
      if (Math.abs(vy) < 1.6) vy = (vy < 0 ? -1 : 1) * 1.6;
      M.Body.setVelocity(ball, { x: vx, y: vy });
      if (ball.position.y > H + BALL_R * 2) pendingLost = true;
    }
    breakBricks();
    if (pendingLost) {
      pendingLost = false;
      loseLife();
    }
  }

  function updateFx(dt) {
    for (const p of particles) {
      p.x += (p.vx * dt) / 16;
      p.y += (p.vy * dt) / 16;
      p.life -= dt / 500;
    }
    particles = particles.filter((p) => p.life > 0);
  }

  const rrect = (x, y, w, hh, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + hh, r);
    g.arcTo(x + w, y + hh, x, y + hh, r);
    g.arcTo(x, y + hh, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(W * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas.dataset.ball = String(Math.round(ball.position.x));
    canvas.dataset.paddle = String(Math.round(paddle.position.x));
    canvas.dataset.lives = String(lives);
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2a1a6a');
    bg.addColorStop(1, '#07041a');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    paintBackdrop(g, (window.devicePixelRatio || 1) > 1.5 ? 'assets/bg-breaker-1440.webp' : 'assets/bg-breaker-720.webp', W, H, () => {}); // the gradient above stays underneath as the fallback

    // bricks
    for (const b of bricks) {
      if (BARS.complete && BARS.naturalWidth) {
        g.drawImage(BARS, b.row * 120, 0, 120, 56, b.cx - b.bw / 2, b.cy - BRICK_H / 2, b.bw, BRICK_H);
        continue;
      }
      const c = COLORS[b.row];
      const grad = g.createLinearGradient(0, b.cy - BRICK_H / 2, 0, b.cy + BRICK_H / 2);
      grad.addColorStop(0, c);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
      g.fillStyle = grad;
      rrect(b.cx - b.bw / 2, b.cy - BRICK_H / 2, b.bw, BRICK_H, 4);
      g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.4)';
      g.fillRect(b.cx - b.bw / 2 + 5, b.cy - BRICK_H / 2 + 2, b.bw - 10, 2.5);
    }

    // paddle
    const pg = g.createLinearGradient(0, PAD_Y - PAD_H / 2, 0, PAD_Y + PAD_H / 2);
    pg.addColorStop(0, '#fff3b0');
    pg.addColorStop(1, '#b8780a');
    g.fillStyle = pg;
    if (ROD.complete && ROD.naturalWidth) g.drawImage(ROD, paddle.position.x - PAD_W / 2, PAD_Y - PAD_H / 2, PAD_W, PAD_H);
    else {
      rrect(paddle.position.x - PAD_W / 2, PAD_Y - PAD_H / 2, PAD_W, PAD_H, 7);
      g.fill();
    }

    // ball, with a soft glow
    g.save();
    g.shadowColor = 'rgba(255, 226, 138, 0.9)';
    g.shadowBlur = 14;
    const token = familyPicture('token'); // the arcade family's token on its route, the glowing disc elsewhere
    if (token) g.drawImage(token, ball.position.x - BALL_R, ball.position.y - BALL_R, BALL_R * 2, BALL_R * 2);
    else {
      g.fillStyle = '#fffbe0';
      g.beginPath();
      g.arc(ball.position.x, ball.position.y, BALL_R, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    // a guide line before launch
    if (!launched && ready) {
      g.setLineDash([3, 6]);
      g.strokeStyle = 'rgba(255, 226, 138, 0.45)';
      g.beginPath();
      g.moveTo(ball.position.x, ball.position.y - BALL_R);
      g.lineTo(ball.position.x, 60);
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

  // A round stands still while the tab is hidden or a dialog (Your numbers, the reality check) is over the page: no step, no
  // lost life, and the time it stands still is not owed later. It is drawn as it is. When the player is back, the ball waits
  // a short beat before it moves again.
  let away = false;
  let beatUntil = 0;
  function frame(now) {
    if (!alive) return;
    const dt = Math.min(100, now - last);
    last = now;
    if (M && ready) {
      if (document.hidden || isModalOpen()) {
        if (!away) keys.left = keys.right = false;
        away = true;
        acc = 0;
      } else {
        if (away) beatUntil = now + PAUSE_BEAT;
        away = false;
        acc = now < beatUntil ? 0 : acc + dt;
        while (acc >= STEP) {
          step();
          acc -= STEP;
        }
        updateFx(dt);
      }
      draw();
    }
    raf = requestAnimationFrame(frame);
  }

  root.append(
    h(
      'section',
      { class: 'game gembreaker' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Gem Breaker' }), h('span', { class: 'muted small', text: 'Free play · no tokens' })),
      h('div', { class: 'gs-hud' }, h('div', { class: 'gs-stat' }, h('span', { class: 'label', text: 'SCORE' }), scoreEl), livesEl),
      h('div', { class: 'gs-screen' }, canvas),
      message,
      h('div', { class: 'gs-actions' }, launchBtn, againBtn),
      h('p', { class: 'hint', text: 'Move the paddle with the pointer or the arrow keys. Launch with a tap or Space. Break every gem to move up a level. Nothing here uses tokens or pays out.' }),
    ),
  );

  loadMatter()
    .then((m) => {
      if (!alive) return;
      M = m;
      setup();
      ready = true;
      launchBtn.disabled = false;
      message.textContent = 'Launch when you are ready.';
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
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      if (M && engine) {
        M.Events.off(engine, 'collisionStart');
        M.Engine.clear(engine);
      }
    },
  };
}
