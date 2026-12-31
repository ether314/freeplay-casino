// Marble Race: back one of five marbles, then watch them roll down a zig-zag of ramps. The first across the finish line wins.
// The physics decides the order, so there is no return to set: free play, nothing is staked or paid, and a race is not counted
// in Your numbers. A marble that gets stuck is nudged, and after a long stall the rest are placed by how far they got.
// Physics: Matter.js, loaded through js/physics.js.
import { h, onSpace, reducedMotion } from '../ui.js';
import { sfx } from '../audio.js';
import { resultGlow, chipBurst } from '../fx.js';
import { loadMatter } from '../physics.js';
import { paintBackdrop } from '../backdrop.js';
import { drawSphere, sphereReady } from '../ball-sprite.js';

const W = 360;
const H = 540;
const MARBLE_R = 8;
const FINISH_Y = 470; // a marble below this line has finished
const RAMP_W = 250;
const RAMP_H = 10;
const RAMP_YS = [118, 212, 306, 400];
const RAIL = Object.assign(new Image(), { src: 'assets/pieces/mb-rail.webp' }); // tools/assets/game-pieces.py
const EYES = Object.assign(new Image(), { src: 'assets/pieces/cats-eye.webp' }); // the five glass marbles, tools/assets/cats-eye.py
const STEP = 1000 / 60;
const NUDGE_MS = 22000; // a marble still rolling this long is nudged
const FORCE_MS = 45000; // after this, the rest are placed by how far down they are
const COLORS = ['#ff5d6c', '#ffd24a', '#22d283', '#7be8ff', '#b58cff'];
const NAMES = ['Red', 'Gold', 'Green', 'Blue', 'Violet'];
// the rack before a race: the start's staircase (same x as start()), lifted so all five sit on the track above the first ramp
const IDLE_SPOT = (i) => ({ x: 100 + i * 12, y: 24 + (4 - i) * 12 });

export function mount(root, ctx) {
  let M = null;
  let engine = null;
  let ready = false;
  let alive = true;
  let raf = 0;
  let last = 0;
  let acc = 0;
  let racing = false;
  let t = 0; // race time, ms
  let marbles = []; // { body, i, done, place }
  let order = []; // finishing order, as marble indices
  let pick = null;
  let races = 0;
  let wins = 0;
  let particles = [];
  const offSpace = onSpace(() => start());

  const canvas = h('canvas', { class: 'gs-canvas', width: W, height: H, role: 'img', 'aria-label': 'Marble race. Pick a marble, then start the race.' });
  const g = canvas.getContext('2d');
  const pickBtns = COLORS.map((c, i) =>
    h('button', { class: 'mb-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': `Back the ${NAMES[i]} marble`, style: `--mc:${c}`, onclick: () => choose(i) }, h('span', { text: String(i + 1) })),
  );
  const standings = h('div', { class: 'mb-standings', 'aria-live': 'polite' });
  const message = h('div', { class: 'dice-message', text: 'Back a marble, then start the race.' });
  const winsEl = h('span', { class: 'gs-best', text: 'Wins 0 of 0' });
  const startBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Start race', disabled: true, onclick: () => start() });

  function choose(i) {
    if (racing) return;
    pick = i;
    pickBtns.forEach((b, k) => {
      b.classList.toggle('on', k === i);
      b.setAttribute('aria-pressed', String(k === i));
    });
    startBtn.disabled = false;
    message.className = 'dice-message';
    message.textContent = `You are backing ${NAMES[i]}.`;
    sfx('click');
  }

  function buildTrack() {
    const bodies = [
      M.Bodies.rectangle(-10, H / 2, 20, H * 2, { isStatic: true, label: 'wall' }),
      M.Bodies.rectangle(W + 10, H / 2, 20, H * 2, { isStatic: true, label: 'wall' }),
      M.Bodies.rectangle(W / 2, H + 20, W * 2, 40, { isStatic: true, label: 'floor' }),
    ];
    // ramps zig-zag: even ramps tip right, odd ramps tip left, so a marble rolls off one end onto the next
    RAMP_YS.forEach((y, k) => {
      const even = k % 2 === 0;
      const cx = even ? 140 : 220;
      // 0.3 rad: at 0.2 two marbles crept on the first ramp (static friction holds a round body on a gentle slope)
      const angle = even ? 0.3 : -0.3;
      bodies.push(M.Bodies.rectangle(cx, y, RAMP_W, RAMP_H, { isStatic: true, angle, friction: 0.01, frictionStatic: 0, label: 'ramp' }));
    });
    M.Composite.add(engine.world, bodies);
  }

  function setup() {
    engine = M.Engine.create();
    engine.positionIterations = 8;
    engine.velocityIterations = 6;
    buildTrack();
  }

  function clearRace() {
    for (const m of marbles) M.Composite.remove(engine.world, m.body);
    marbles = [];
    order = [];
    particles = [];
  }

  function start() {
    if (!ready || racing || pick === null || !ctx.ensureNoBreak()) return;
    clearRace();
    racing = true;
    t = 0;
    pickBtns.forEach((b) => (b.disabled = true));
    startBtn.disabled = true;
    message.className = 'dice-message';
    message.textContent = 'Off they go…';
    // release the five marbles one after another from the top, with a little sideways scatter
    COLORS.forEach((c, i) => {
      const x = 100 + i * 12 + (Math.random() - 0.5) * 6;
      const body = M.Bodies.circle(x, 40 - i * 14, MARBLE_R, { restitution: 0.25, friction: 0.01, frictionStatic: 0, frictionAir: 0.002, density: 0.004, label: 'marble' });
      M.Composite.add(engine.world, body);
      marbles.push({ body, i, done: false, place: 0, nudged: false });
    });
    sfx('spin');
    standings.replaceChildren();
  }

  function finish(m) {
    m.done = true;
    order.push(m.i);
    m.place = order.length;
    sfx(m.i === pick ? (m.place === 1 ? 'big' : 'lose') : 'tick'); // your marble's finish is the result
    if (m.i === pick) resultGlow(root, m.place === 1 ? 2 : 0, 1);
    if (m.i === pick && m.place === 1) chipBurst(root); // the picked marble wins: the coins fly (item 183; a celebration, no money)
    particles.push(...burst(m.body.position.x, FINISH_Y, COLORS[m.i], reducedMotion() ? 0 : 8));
  }

  function endRace(forced) {
    if (forced) {
      // place whoever is still rolling by how far down they are
      const rest = marbles.filter((m) => !m.done).sort((a, b) => b.body.position.y - a.body.position.y);
      rest.forEach((m) => finish(m));
    }
    racing = false;
    races++;
    const won = order[0] === pick;
    if (won) wins++;
    const mine = order.indexOf(pick) + 1;
    winsEl.textContent = `Wins ${wins} of ${races}`;
    message.className = 'dice-message ' + (won ? 'win' : '');
    message.textContent = won ? `${NAMES[pick]} wins the race!` : `${NAMES[pick]} came ${ordinal(mine)} of five.`;
    pickBtns.forEach((b) => (b.disabled = false));
    startBtn.disabled = false;
    showStandings();
    if (won && !reducedMotion()) particles.push(...burst(W / 2, FINISH_Y - 20, COLORS[pick], 36));
  }

  const ordinal = (n) => ['first', 'second', 'third', 'fourth', 'fifth'][n - 1] || `${n}th`;

  function showStandings() {
    standings.replaceChildren(
      ...order.map((i, k) => h('span', { class: 'mb-place' + (i === pick ? ' mine' : ''), style: `--mc:${COLORS[i]}` }, h('b', { text: String(k + 1) }), ` ${NAMES[i]}`)),
    );
  }

  function burst(x, y, c, n) {
    const out = [];
    for (let i = 0; i < n; i++) out.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5 - 1, life: 1, c });
    return out;
  }

  function step() {
    if (racing) {
      t += STEP;
      for (const m of marbles) {
        if (m.done) continue;
        if (m.body.position.y > FINISH_Y) finish(m);
        else if (t > NUDGE_MS && !m.nudged && m.body.speed < 0.15) {
          m.nudged = true;
          M.Body.applyForce(m.body, m.body.position, { x: (Math.random() < 0.5 ? -1 : 1) * 0.0004, y: 0 });
        }
      }
      if (marbles.every((m) => m.done)) endRace(false);
      else if (t > FORCE_MS) endRace(true);
    }
    M.Engine.update(engine, STEP);
  }

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(W * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintBackdrop(g, (window.devicePixelRatio || 1) > 1.5 ? 'assets/bg-marbles-1440.webp' : 'assets/bg-marbles-720.webp', W, H, () => {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#2a1a6a');
      bg.addColorStop(1, '#07041a');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
    });

    // finish line
    g.fillStyle = 'rgba(255, 226, 138, 0.25)';
    g.fillRect(0, FINISH_Y - 2, W, 4);
    g.fillStyle = '#ffe28a';
    // the label is 16 px on the canvas (art lane, round one hundred and twenty-five, item ZE): at 13 px it was about 10 px on screen on a short desktop
    // screen, where the stage is zoomed to 0.75
    g.font = "16px 'Lilita One', Impact, system-ui, sans-serif";
    g.textAlign = 'right';
    g.fillText('FINISH', W - 8, FINISH_Y - 6);

    // ramps
    for (const b of engine.world.bodies) {
      if (b.label !== 'ramp') continue;
      g.save();
      g.translate(b.position.x, b.position.y);
      g.rotate(b.angle);
      // the rendered brass rail (art lane), a canvas px taller than the body on each side; the gradient stands in until it loads
      if (RAIL.complete && RAIL.naturalWidth) g.drawImage(RAIL, -RAMP_W / 2, -RAMP_H / 2 - 1, RAMP_W, RAMP_H + 2);
      else {
        const grad = g.createLinearGradient(0, -RAMP_H / 2, 0, RAMP_H / 2);
        grad.addColorStop(0, '#f7c948');
        grad.addColorStop(1, '#8a5a00');
        g.fillStyle = grad;
        g.fillRect(-RAMP_W / 2, -RAMP_H / 2, RAMP_W, RAMP_H);
      }
      g.restore();
    }

    // marbles, with a highlight on the one you backed; before a race the five wait on the track at their rack spots (not stepped by physics)
    const shown = marbles.length ? marbles : COLORS.map((c, i) => ({ body: { position: IDLE_SPOT(i), angle: 0 }, i, done: false, place: 0 }));
    for (const m of shown) {
      const { x, y } = m.body.position;
      const mine = m.i === pick;
      if (mine) {
        g.beginPath();
        g.arc(x, y, MARBLE_R + 4, 0, Math.PI * 2);
        g.strokeStyle = 'rgba(255, 240, 180, 0.9)';
        g.lineWidth = 2;
        g.stroke();
      }
      const grad = g.createRadialGradient(x - 3, y - 3, 1, x, y, MARBLE_R);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, COLORS[m.i]);
      grad.addColorStop(1, '#1b1230');
      const lit = sphereReady('assets/balls/marble.webp'); // the rendered swirl's light over the marble's color (js/ball-sprite.js); the gradient is the fallback
      const eye = EYES.complete && EYES.naturalWidth; // the glass cat's eye turns as the marble rolls
      if (eye) {
        g.save();
        g.translate(x, y);
        g.rotate(m.body.angle);
        g.drawImage(EYES, m.i * EYES.naturalHeight, 0, EYES.naturalHeight, EYES.naturalHeight, -MARBLE_R, -MARBLE_R, MARBLE_R * 2, MARBLE_R * 2);
        g.restore();
      } else {
        g.fillStyle = lit ? COLORS[m.i] : grad;
        g.beginPath();
        g.arc(x, y, MARBLE_R, 0, Math.PI * 2);
        g.fill();
        if (lit) drawSphere(g, 'assets/balls/marble.webp', x, y, MARBLE_R);
      }
      if (m.done) {
        g.fillStyle = '#fff';
        g.font = "bold 11px system-ui";
        g.textAlign = 'center';
        g.fillText(String(m.place), x, y + 4);
      }
    }
    for (const p of particles) {
      g.globalAlpha = Math.max(0, p.life);
      g.fillStyle = p.c;
      g.beginPath();
      g.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function updateFx(dt) {
    for (const p of particles) {
      p.x += (p.vx * dt) / 16;
      p.y += (p.vy * dt) / 16;
      p.vy += 0.2 * (dt / 16);
      p.life -= dt / 700;
    }
    particles = particles.filter((p) => p.life > 0);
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
      { class: 'game marbles' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Marble Race' }), h('span', { class: 'muted small', text: 'Free play · no tokens' })),
      h('div', { class: 'gs-hud' }, h('div', { class: 'gs-stat' }, h('span', { class: 'label', text: 'BACK A MARBLE' }), h('div', { class: 'mb-picks' }, pickBtns)), h('div', { class: 'gs-stat gs-stat-right' }, winsEl)),
      h('div', { class: 'gs-screen' }, canvas),
      standings,
      message,
      h('div', { class: 'gs-actions' }, startBtn),
      h('p', { class: 'hint', text: 'Back one of five marbles, then start the race. The ramps decide the order, so a race is a fair guess, not a sure thing. Nothing here uses tokens or pays out.' }),
    ),
  );

  loadMatter()
    .then((m) => {
      if (!alive) return;
      M = m;
      setup();
      ready = true;
      message.textContent = 'Back a marble, then start the race.';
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
        M.Engine.clear(engine);
      }
    },
  };
}
