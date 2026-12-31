// Plinko, as online casinos stage it: a dark felt board with a rim and a pyramid of brass pegs (8 to 16 rows, three pegs in the first), red balls
// that bounce down it, and a row of buckets under the last row coloured from yellow in the middle to red at the edges. A panel beside the board (under it on
// a phone) holds the bet amount with its ½ and 2× keys, the risk, the rows and a gold Bet button. Each press of Bet drops one more ball, so
// several can be falling at once; the last four results stack up at the board's right side.
//
// Each ball's result is drawn when it is dropped: `rows` random bits, one per peg (1 is right), and the bucket is the number of set bits, so
// bucket k has C(rows, k) / 2^rows chance. The fall only shows that path. The stake is taken at the drop and the bucket's multiplier is paid
// when the ball lands (or at once, if the screen is left while it falls). The tables and their returns are in plinko-math.js.
import { h, fmt, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { ROW_CHOICES, RISKS, multsFor, bucketFor, pathOf, multText } from './plinko-math.js';
import { owedRound } from './owed.js';
import { familyImage, familyPicture } from '../families.js';

// the rendered peg and ball (art lane: the brass stud from tools/assets/plinko_board.py, the ball from tools/assets/game-pieces.py); the board draws
// plain dots until they load
const piece = (name) => Object.assign(new Image(), { src: `assets/pieces/${name}.webp` });
const PEG = piece('plk-peg-brass');
const BALL = piece('plk-ball');
const ready = (img) => img.complete && img.naturalWidth > 0;

const MAX_BALLS = 30; // in flight at once
const HOP_MS = 185; // one row at 16 rows; fewer rows put the pegs farther apart, and a hop takes longer by the square root of that
const HALO_MS = 340;
const RISK_NAME = { low: 'Low', medium: 'Medium', high: 'High' };

/** A bucket's colour: yellow in the middle, through orange, to red at the edges. `t` is 0 in the middle and 1 at an edge. */
const bucketColor = (t, k = 1) => `rgb(${Math.round(255 * k)}, ${Math.round(192 * (1 - t) * k)}, ${Math.round(63 * t * k)})`;

/** The base game: a 96% return at every setting. */
export function mount(root, ctx) {
  return mountPlinko(root, ctx, {
    variant: 'base',
    title: 'Plinko',
    subtitle: '8 to 16 rows · 96% return',
    note: 'Each peg sends the ball left or right at random, so the middle buckets are the most likely. More rows and a higher risk put bigger multipliers at the edges and smaller ones in the middle. The return is 96% on average at every setting.',
  });
}

/** Shared by Plinko (96%) and its player-favored variant: the same board, with each variant's own multiplier tables. */
export function mountPlinko(root, ctx, { variant, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let risk = 'medium';
  let rows = 16;
  let mults = multsFor(variant, risk, rows);
  let alive = true;
  let frame = 0;
  let lastTick = 0;
  let lastLand = 0;
  let lastDrop = 0;
  const balls = [];
  const owed = owedRound(); // the balls still falling (js/games/owed.js)
  const payFalling = () => { for (const b of balls.splice(0)) land(b, false); };
  const halos = [];
  const G = { w: 0, h: 0, g: 0, gy: 0, pr: 0, br: 0, cx: 0, y0: 0, dpr: 1 }; // the board's measures, in CSS px

  // ---- the board
  const canvas = h('canvas', { class: 'plk-canvas', 'aria-hidden': 'true' });
  const g2 = canvas.getContext('2d');
  [PEG, BALL, familyImage('pellet'), familyImage('token')].forEach((img) => { if (img && !ready(img)) img.addEventListener('load', () => draw(performance.now()), { once: true }); }); // a still board repaints with them
  const bucketRow = h('div', { class: 'plk-buckets', role: 'img' });
  const lastStack = h('div', { class: 'plk-last', 'aria-hidden': 'true' });
  const boardBox = h('div', { class: 'plk-pegs' }, canvas);
  const board = h('div', { class: 'plk-board' }, boardBox, bucketRow, lastStack);

  // ---- the panel
  const message = h('div', { class: 'dice-message plk-msg', role: 'status', text: 'Pick a bet and drop a ball.' });
  const amount = h('input', { class: 'plk-amount-input', type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Bet amount, in crypto tokens', value: (bet / 100).toFixed(2) });
  amount.addEventListener('change', () => setBet(Math.floor((parseFloat(amount.value.replace(',', '.')) || 0) + 1e-9) * 100));
  amount.addEventListener('focus', () => amount.select());
  amount.addEventListener('keydown', (e) => { if (e.key === 'Enter') amount.blur(); });
  const halfBtn = h('button', { class: 'plk-key', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => { sfx('click'); setBet(Math.max(MIN_BET, Math.floor(bet / 200) * 100)); } });
  const dblBtn = h('button', { class: 'plk-key', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => { sfx('click'); setBet(bet * 2); } });
  const riskSel = h('select', { class: 'plk-select', 'aria-label': 'Risk' }, RISKS.map((r) => h('option', { value: r, text: RISK_NAME[r] })));
  riskSel.value = risk;
  riskSel.addEventListener('change', () => { risk = riskSel.value; retable(); });
  const rowsSel = h('select', { class: 'plk-select', 'aria-label': 'Rows' }, ROW_CHOICES.map((n) => h('option', { value: String(n), text: String(n) })));
  rowsSel.value = String(rows);
  rowsSel.addEventListener('change', () => { rows = Number(rowsSel.value); retable(); });
  const dropBtn = h('button', { class: 'btn btn-primary big plk-go', type: 'button', text: 'Bet', onclick: () => drop() });
  const field = (label, ...kids) => h('div', { class: 'plk-field' }, h('span', { class: 'plk-label', text: label }), ...kids);
  const panel = h(
    'div',
    { class: 'plk-panel' },
    field('Bet amount', h('div', { class: 'plk-amount' }, h('span', { class: 'plk-cur', 'aria-hidden': 'true', text: CURRENCY }), amount, halfBtn, dblBtn)),
    h('div', { class: 'plk-pair' }, field('Risk', riskSel), field('Rows', rowsSel)),
    dropBtn,
    message,
  );
  const offSpace = onSpace(() => drop());

  const balance = () => Math.floor(store.getState().balance / 100) * 100;
  function setBet(v) {
    bet = Math.max(0, Math.min(Number.isFinite(v) ? v : 0, balance()));
    amount.value = (bet / 100).toFixed(2);
    paint();
  }
  function paint() {
    const flying = balls.length > 0;
    dropBtn.disabled = bet < MIN_BET || balls.length >= MAX_BALLS;
    halfBtn.disabled = bet < MIN_BET * 2;
    dblBtn.disabled = bet === 0 || bet * 2 > balance();
    riskSel.disabled = rowsSel.disabled = flying; // the board cannot change under a falling ball
  }

  // ---- the buckets and the measures
  function retable() {
    mults = multsFor(variant, risk, rows);
    bucketRow.replaceChildren(
      ...mults.map((m, k) => {
        const t = Math.abs(k - rows / 2) / (rows / 2);
        const el = h('div', { class: 'plk-bucket' }, h('span', { text: multText(m) }));
        el.style.setProperty('--plk-c', bucketColor(t));
        el.style.setProperty('--plk-d', bucketColor(t, 0.62));
        return el;
      }),
    );
    bucketRow.setAttribute('aria-label', `Multipliers, left to right: ${mults.map(multText).join(', ')}`);
    measure();
  }
  function measure() {
    const w = boardBox.clientWidth;
    if (!w) return;
    // On a phone held sideways (css/plinko.css sets --plk-wide there) the board is as wide as it can be and its rows move closer together to fit the
    // screen's height: with one pitch for both directions the board was 270 px wide, a bucket 16 px and its label 7 px. `sq` is the rows' pitch over
    // the columns', 1 everywhere else.
    const style = getComputedStyle(boardBox);
    const wide = style.getPropertyValue('--plk-wide').trim() === '1';
    // A small phone held upright (css/plinko.css sets --plk-max-h there) keeps the board's full width, so the buckets stay wide enough for their
    // labels, and moves the rows closer until the board is that tall. At 140 px wide a 16-row bucket was 4.6 px and "10.4" spilled over three of them.
    const maxH = parseFloat(style.getPropertyValue('--plk-max-h')) || 0;
    const sq = wide ? Math.min(1, Math.max(0.55, (window.innerHeight - 110) / (w * 0.94))) : maxH ? Math.min(1, Math.max(0.45, maxH / (w * 0.94))) : 1;
    const hgt = Math.round(w * 0.94 * sq);
    const g = Math.min(w / (rows + 2.2), hgt / sq / (rows + 1.15));
    const gy = g * sq;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    // a ball and a peg must fit between two rows, so both shrink with the rows' pitch
    const fit = Math.min(g, gy * 1.3);
    Object.assign(G, { w, h: hgt, g, gy, pr: Math.max(1.6, fit * 0.105), br: fit * 0.24, cx: w / 2, y0: hgt - 0.75 * gy - (rows - 1) * gy, dpr });
    canvas.style.height = hgt + 'px';
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hgt * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(hgt * dpr);
    }
    board.style.setProperty('--plk-g', g.toFixed(2) + 'px');
    board.style.setProperty('--plk-n', String(rows + 1));
    const tight = g < 30; // no room for the × sign: "980", "8.7", "0.2" ("107×" touched both edges of a 26 px bucket at g 28.6)
    bucketRow.classList.toggle('tight', tight);
    [...bucketRow.children].forEach((el, k) => { el.firstChild.textContent = tight ? multText(mults[k]).slice(0, -1) : multText(mults[k]); });
    draw(performance.now());
  }
  const pegX = (row, j) => G.cx + (j - (row + 2) / 2) * G.g;
  const pegY = (row) => G.y0 + row * G.gy;

  // ---- one ball's place at time `now`: a fall onto the first row's middle peg, then one ballistic hop per row, then into its bucket
  function place(b, now) {
    const { g, gy, pr, br } = G;
    const e = (now - b.t0) / b.hop; // hops elapsed; the first fall is one hop long
    const rest = pr + br;
    const stop = (i) => {
      // where the ball touches row i's peg (i = rows: the mouth of its bucket)
      if (i >= rows) return [G.cx + (b.bucket - rows / 2) * g, G.h + br * 1.2];
      let rights = 0;
      for (let r = 0; r < i; r++) rights += b.path[r];
      return [pegX(i, 1 + rights) + b.lean * g * 0.5, pegY(i) - rest];
    };
    if (e < 1) {
      const [x, y] = stop(0);
      const ys = Math.max(br, y - 1.25 * gy);
      return [x + b.lean * g * 0.5 * (1 - e), ys + (y - ys) * e * e, -1];
    }
    const i = Math.min(rows - 1, Math.floor(e - 1));
    const u = Math.min(1, e - 1 - i);
    const [x0, y0] = stop(i);
    const [x1, y1] = stop(i + 1);
    const lift = gy * b.lift[i % b.lift.length] * (i === rows - 1 ? 0.6 : 1);
    const s = Math.sqrt(2 * lift) + Math.sqrt(2 * lift + 2 * (y1 - y0)); // a ballistic arc that rises `lift` and reaches the next stop at u = 1
    return [x0 + (x1 - x0) * u, y0 - Math.sqrt(2 * lift) * s * u + 0.5 * s * s * u * u, i];
  }

  function draw(now) {
    const { w, h: hgt, pr, br, dpr } = G;
    if (!w) return;
    g2.setTransform(dpr, 0, 0, dpr, 0, 0);
    g2.clearRect(0, 0, w, hgt);
    // the lit rings around pegs a ball has just struck
    for (let i = halos.length - 1; i >= 0; i--) {
      const a = (now - halos[i].t) / HALO_MS;
      if (a >= 1) { halos.splice(i, 1); continue; }
      g2.fillStyle = `rgba(255, 255, 255, ${(0.34 * (1 - a)).toFixed(3)})`;
      g2.beginPath();
      g2.arc(halos[i].x, halos[i].y, pr * (1.7 + 1.5 * a), 0, Math.PI * 2);
      g2.fill();
    }
    // every peg's shadow in one path, then the rendered studs over them (a plain white dot until the picture has arrived)
    const pegs = [];
    for (let r = 0; r < rows; r++) for (let j = 0; j < r + 3; j++) pegs.push([pegX(r, j), pegY(r)]);
    const dots = (dx, dy, rad, fill) => {
      g2.fillStyle = fill;
      g2.beginPath();
      for (const [x, y] of pegs) { g2.moveTo(x + dx + rad, y + dy); g2.arc(x + dx, y + dy, rad, 0, Math.PI * 2); }
      g2.fill();
    };
    dots(pr * 0.55, pr * 0.9, pr * 1.15, 'rgba(0, 0, 0, 0.45)');
    const stud = pr * 1.25;
    const pegPic = familyPicture('pellet') || PEG; // the arcade family's pellet on its route, the brass stud elsewhere
    if (ready(pegPic)) for (const [x, y] of pegs) g2.drawImage(pegPic, x - stud, y - stud, stud * 2, stud * 2);
    else dots(0, 0, pr, '#d9a441');
    for (const b of balls) {
      const [x, y] = place(b, now);
      g2.fillStyle = 'rgba(0, 0, 0, 0.4)';
      g2.beginPath();
      g2.arc(x + br * 0.35, y + br * 0.55, br, 0, Math.PI * 2);
      g2.fill();
      const ball = br * 1.08;
      const ballPic = familyPicture('token') || BALL; // the arcade family's token on its route
      if (ready(ballPic)) g2.drawImage(ballPic, x - ball, y - ball, ball * 2, ball * 2);
      else {
        g2.fillStyle = '#ff0a37';
        g2.beginPath();
        g2.arc(x, y, br, 0, Math.PI * 2);
        g2.fill();
      }
    }
  }

  function tick(now) {
    frame = 0;
    if (!alive) return;
    for (let k = balls.length - 1; k >= 0; k--) {
      const b = balls[k];
      const e = (now - b.t0) / b.hop;
      // each peg rings and lights as the ball reaches it
      while (b.seen < rows && e >= b.seen + 1) {
        let rights = 0;
        for (let r = 0; r < b.seen; r++) rights += b.path[r];
        halos.push({ x: pegX(b.seen, 1 + rights), y: pegY(b.seen), t: now });
        if (now - lastTick > 45) { lastTick = now; sfx('peg', b.seen); } // each peg rings a little higher than the last (art lane, 2026-12-14)
        b.seen++;
      }
      if (e >= rows + 1) {
        balls.splice(k, 1);
        if (!balls.length) owed.clear();
        land(b, true);
      }
    }
    draw(now);
    if (balls.length || halos.length) frame = requestAnimationFrame(tick);
  }
  const run = () => { if (!frame && alive) frame = requestAnimationFrame(tick); };

  // ---- a drop and its landing
  function drop() {
    if (!alive) return;
    const now = performance.now();
    if (now - lastDrop < 90 || balls.length >= MAX_BALLS) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    lastDrop = now;
    const draw_ = randInt(2 ** rows);
    const b = { stake: bet, mult: mults[bucketFor(draw_)], bucket: bucketFor(draw_), path: pathOf(draw_, rows), t0: now, seen: 0 };
    if (reducedMotion() || !G.w) {
      land(b, true);
      paint();
      return;
    }
    b.hop = HOP_MS * Math.sqrt(G.gy / (G.w / 18.2)) * (0.95 + Math.random() * 0.1); // a shorter fall between closer rows takes less time
    b.lean = (Math.random() - 0.5) * 0.3; // a little off the peg's middle, so two balls on one path do not hide each other
    b.lift = Array.from({ length: 5 }, () => 0.26 + Math.random() * 0.16);
    balls.push(b);
    owed.set(payFalling); // leaving, or closing the tab, pays every ball in the air
    if (balls.length === 1) { message.className = 'dice-message plk-msg'; message.textContent = 'Dropping…'; }
    paint();
    run();
  }

  /** Pays a landed ball. `show` is false when the screen is being left: the tokens are paid and nothing is drawn. */
  function land(b, show) {
    const ret = Math.round(b.stake * b.mult); // whole cents by design (whole-token stakes, one-decimal multipliers); round removes float noise
    if (ret > 0) store.payout(ret);
    // the host beside the table (js/seats.js) judges this ball alone: the session's totals also hold the stakes still in the air
    dispatchEvent(new CustomEvent('freeplay:round', { detail: { stake: b.stake, ret } }));
    store.finishRound({ stake: b.stake }); // other balls are still falling: this round is this ball's stake alone
    if (!show) return;
    const el = bucketRow.children[b.bucket];
    if (el) {
      el.classList.remove('hit');
      void el.offsetWidth; // restart the dip
      el.classList.add('hit');
      const chip = h('div', { class: 'plk-chip', text: multText(b.mult) });
      chip.style.setProperty('--plk-c', el.style.getPropertyValue('--plk-c'));
      lastStack.prepend(chip);
      while (lastStack.children.length > 4) lastStack.lastElementChild.remove();
    }
    resultGlow(root, ret, b.stake);
    const now = performance.now();
    const loud = now - lastLand > 130;
    lastLand = now;
    const x = multText(b.mult);
    if (ret < b.stake) {
      if (loud) sfx('lose');
      message.className = 'dice-message plk-msg lose';
      message.textContent = `${x}. You get back ${fmt(ret)}.`;
    } else if (isQuietWin(ret, b.stake)) {
      if (loud) sfx('click');
      message.className = 'dice-message plk-msg';
      message.textContent = `${x}. ${quietLine(ret, b.stake)}.`;
    } else {
      if (loud) sfx('bucket', b.mult >= 100 ? 3 : b.mult >= 10 ? 2 : b.mult >= 3 ? 1 : 0); // the bucket rings with more bells the bigger its multiplier
      message.className = 'dice-message plk-msg win';
      message.textContent = `${x}! You win ${fmt(ret - b.stake)}.`;
      if (ret >= b.stake * 5) {
        coinShower(70);
        if (ret >= 10 * b.stake) winBanner('PLINKO', ret - b.stake);
      }
    }
    if (bet > balance()) setBet(balance());
    paint();
  }

  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(() => measure()) : null;
  root.append(
    h(
      'section',
      { class: 'game plinko' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'plk-stage' }, panel, board),
      h('p', { class: 'hint', text: note }),
    ),
  );
  retable();
  watch?.observe(boardBox);
  requestAnimationFrame(() => measure());
  paint();
  return {
    unmount() {
      alive = false;
      if (frame) cancelAnimationFrame(frame);
      watch?.disconnect();
      offSpace();
      owed.close(); // a ball still falling is paid now
    },
  };
}
