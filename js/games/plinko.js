// Plinko: drop a ball through rows of pegs. The whole path is drawn first (plinko-math.js); the canvas only replays it.
// Low and Medium risk, 8 or 12 rows. No autoplay, and a round takes at least 5 seconds (see arcade-kit.js).
import { h, fmt, reducedMotion } from '../ui.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { ROWS, RISKS, table, weights, rtp, winShare, drop } from './plinko-math.js';
import { mountArcade } from './arcade-kit.js';

const W = 640;
const BETS = [100, 200, 500, 1000, 2500];
const RISK_LABEL = { low: 'Low', medium: 'Medium' };

const mult = (m) => `${m}×`;
const tier = (m) => (m >= 10 ? { fill: '#ff4d6d', text: '#2a0010' } : m >= 3 ? { fill: '#ff9f43', text: '#2a1200' } : m >= 1.5 ? { fill: '#ffd166', text: '#2a1c00' } : m >= 1 ? { fill: '#7bd88f', text: '#06240f' } : { fill: '#6f7cf0', text: '#ffffff' });

function geometry(rows) {
  const dx = W / (rows + 1);
  const dy = rows === 8 ? 38 : 31;
  const top = 50;
  const pocketY = top + (rows - 1) * dy + dy * 0.95;
  const pocketH = 44;
  return { rows, dx, dy, top, pegR: rows === 8 ? 6 : 5, ballR: rows === 8 ? 10 : 8, pocketY, pocketH, H: Math.round(pocketY + pocketH + 16) };
}

export function mount(root, ctx) {
  let rows = 8;
  let risk = 'low';
  let geo = geometry(rows);
  let ball = null;
  let trail = [];
  let landed = -1;
  let raf = 0;
  const glow = new Map(); // peg -> glow strength
  const dpr = Math.min(2, window.devicePixelRatio || 1);

  const canvas = h('canvas', { class: 'plinko-canvas', role: 'img' });
  const g = canvas.getContext('2d');

  const peg = (i, j) => ({ x: W / 2 + (j - i / 2) * geo.dx, y: geo.top + i * geo.dy });
  const roundRect = (x, y, w, hgt, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + hgt, r);
    g.arcTo(x + w, y + hgt, x, y + hgt, r);
    g.arcTo(x, y + hgt, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };

  function render() {
    const c = geo;
    const t = table(rows, risk);
    g.clearRect(0, 0, W, c.H);
    // pegs
    for (let i = 0; i < c.rows; i++) {
      for (let j = 0; j <= i; j++) {
        const p = peg(i, j);
        const gl = glow.get(i * 32 + j) || 0;
        if (gl > 0.02) {
          const halo = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, c.pegR * 5);
          halo.addColorStop(0, `rgba(255, 226, 138, ${0.85 * gl})`);
          halo.addColorStop(1, 'rgba(255, 226, 138, 0)');
          g.fillStyle = halo;
          g.beginPath();
          g.arc(p.x, p.y, c.pegR * 5, 0, 6.2832);
          g.fill();
        }
        const grad = g.createRadialGradient(p.x - c.pegR * 0.3, p.y - c.pegR * 0.4, 0.5, p.x, p.y, c.pegR);
        grad.addColorStop(0, '#fffbe0');
        grad.addColorStop(1, gl > 0.3 ? '#ffd24a' : '#c79a3a');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(p.x, p.y, c.pegR, 0, 6.2832);
        g.fill();
      }
    }
    // pockets
    const pw = c.dx - 5;
    t.forEach((m, k) => {
      const x = (k + 0.5) * c.dx - pw / 2;
      const hit = landed === k;
      const y = c.pocketY + (hit ? -4 : 0);
      const col = tier(m);
      g.save();
      if (hit) {
        g.shadowColor = 'rgba(255, 244, 190, 0.95)';
        g.shadowBlur = 22;
      }
      roundRect(x, y, pw, c.pocketH, 8);
      const grad = g.createLinearGradient(0, y, 0, y + c.pocketH);
      grad.addColorStop(0, col.fill);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
      g.fillStyle = col.fill;
      g.fill();
      g.fillStyle = grad;
      g.globalAlpha = 0.45;
      g.fill();
      g.globalAlpha = 1;
      if (hit) {
        g.lineWidth = 3;
        g.strokeStyle = '#fff';
        g.stroke();
      }
      g.restore();
      g.fillStyle = col.text;
      g.font = `${rows === 8 ? 24 : 19}px "Lilita One", system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(mult(m), x + pw / 2, y + c.pocketH / 2 + 1);
    });
    // ball with a short trail
    trail.forEach((p, i) => {
      g.fillStyle = `rgba(255, 190, 80, ${(0.28 * (i + 1)) / trail.length})`;
      g.beginPath();
      g.arc(p.x, p.y, c.ballR * (0.45 + (0.45 * (i + 1)) / trail.length), 0, 6.2832);
      g.fill();
    });
    if (ball) {
      g.save();
      g.shadowColor = 'rgba(255, 190, 80, 0.95)';
      g.shadowBlur = 16;
      const grad = g.createRadialGradient(ball.x - c.ballR * 0.35, ball.y - c.ballR * 0.4, 1, ball.x, ball.y, c.ballR);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, '#ffb347');
      grad.addColorStop(1, '#c2410c');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(ball.x, ball.y, c.ballR, 0, 6.2832);
      g.fill();
      g.restore();
    }
  }

  function size() {
    geo = geometry(rows);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(geo.H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas.setAttribute('aria-label', `Plinko board, ${rows} rows, ${RISK_LABEL[risk]} risk. Multipliers from left to right: ${table(rows, risk).map(mult).join(', ')}.`);
  }

  // Replays a drop that is already decided: the ball's left/right choice at each row came from outcome.path.
  function animate(outcome, { alive }) {
    return new Promise((resolve) => {
      const c = geo;
      const R = c.pegR + c.ballR - 1;
      const keys = [{ x: W / 2, y: c.top - R - 38 }, { x: W / 2, y: c.top - R, hit: [0, 0] }];
      let s = 0;
      for (let i = 0; i < c.rows; i++) {
        s += outcome.path[i];
        if (i < c.rows - 1) {
          const p = peg(i + 1, s);
          keys.push({ x: p.x, y: p.y - R, hit: [i + 1, s] });
        } else {
          keys.push({ x: (s + 0.5) * c.dx, y: c.pocketY - c.ballR + 2, slot: s });
        }
      }
      const legMs = reducedMotion() ? 40 : rows === 8 ? 290 : 240;
      let leg = 0;
      let legStart = performance.now();
      let settleStart = 0;
      trail = [];
      landed = -1;
      ball = { x: keys[0].x, y: keys[0].y };

      const frame = (now) => {
        raf = 0;
        if (!alive()) return resolve();
        for (const [k, v] of glow) {
          const nv = v * 0.9;
          if (nv < 0.02) glow.delete(k);
          else glow.set(k, nv);
        }
        if (settleStart) {
          const u = Math.min(1, (now - settleStart) / (reducedMotion() ? 80 : 520));
          const base = keys[keys.length - 1];
          ball = { x: base.x, y: base.y - Math.abs(Math.sin(u * Math.PI * 2.2)) * 13 * (1 - u) };
          trail = [];
          render();
          if (u < 1) raf = requestAnimationFrame(frame);
          else {
            ball = null;
            render();
            setTimeout(resolve, reducedMotion() ? 0 : 380);
          }
          return;
        }
        const a = keys[leg];
        const b = keys[leg + 1];
        const t = (now - legStart) / (leg === 0 ? legMs * 1.15 : legMs);
        if (t >= 1) {
          ball = { x: b.x, y: b.y };
          if (b.hit) {
            glow.set(b.hit[0] * 32 + b.hit[1], 1);
            sfx('click');
          }
          leg++;
          legStart = now;
          if (leg >= keys.length - 1) {
            landed = b.slot;
            sfx('chime', b.slot);
            settleStart = now;
          }
        } else {
          const x = leg === 0 ? a.x : a.x + (b.x - a.x) * (1 - (1 - t) * (1 - t));
          const hop = leg === 0 ? 0 : c.dy * 0.4 * 4 * t * (1 - t) * (1 - t);
          ball = { x, y: a.y + (b.y - a.y) * t * t - hop };
        }
        trail.push({ x: ball.x, y: ball.y });
        if (trail.length > 7) trail.shift();
        render();
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    });
  }

  // ---- options ----
  const rowBtns = ROWS.map((r) => h('button', { type: 'button', class: 'pm-opt', text: `${r} rows`, onclick: () => setRows(r) }));
  const riskBtns = RISKS.map((k) => h('button', { type: 'button', class: 'pm-opt', text: RISK_LABEL[k], onclick: () => setRisk(k) }));
  const odds = h('p', { class: 'arcade-odds' });
  const tools = h(
    'div',
    { class: 'arcade-tools' },
    h('div', { class: 'arcade-opts' }, h('div', { class: 'pm-group' }, h('div', { class: 'pm-label', text: 'Rows' }), h('div', { class: 'pm-opts', role: 'group', 'aria-label': 'Rows' }, rowBtns)), h('div', { class: 'pm-group' }, h('div', { class: 'pm-label', text: 'Risk' }), h('div', { class: 'pm-opts', role: 'group', 'aria-label': 'Risk' }, riskBtns))),
    odds,
  );
  function sync() {
    rowBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(ROWS[i] === rows)));
    riskBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(RISKS[i] === risk)));
    const t = table(rows, risk);
    odds.textContent = `Pays back ${(rtp(rows, risk) * 100).toFixed(1)}% on average · only ${(winShare(rows, risk) * 100).toFixed(0)}% of drops return more than your bet · top slot ${mult(Math.max(...t))}`;
    size();
    render();
  }
  function setRows(r) {
    if (r === rows) return;
    rows = r;
    landed = -1;
    sync();
  }
  function setRisk(k) {
    if (k === risk) return;
    risk = k;
    landed = -1;
    sync();
  }

  function help() {
    const body = h('div', { class: 'paytable' });
    for (const r of ROWS) {
      for (const k of RISKS) {
        const { counts, denom } = weights(r);
        body.append(
          h('h3', { class: 'arcade-h3', text: `${r} rows, ${RISK_LABEL[k]} risk: pays back ${(rtp(r, k) * 100).toFixed(2)}%` }),
          h('table', { class: 'arcade-table' }, h('tbody', {}, h('tr', {}, h('th', { text: 'Slot' }), table(r, k).map((_, i) => h('td', { text: String(i + 1) }))), h('tr', {}, h('th', { text: 'Pays' }), table(r, k).map((m) => h('td', { text: mult(m) }))), h('tr', {}, h('th', { text: 'Odds' }), counts.map((n) => h('td', { text: (100 * n / denom).toFixed(n / denom < 0.01 ? 2 : 1) + '%' })))),
          ),
        );
      }
    }
    body.append(
      h('p', { class: 'muted', text: 'The ball makes a fair left or right choice at every peg, so the middle slots are by far the most likely. The table is the whole house edge, and it pays back about 96% on average.' }),
      h('p', { class: 'honest', text: 'Most drops return less than you bet, and a drop that returns less than your bet is a loss, so it gets no celebration. There is no High risk setting on purpose: it loses almost every drop. Each round takes at least 5 seconds and there is no autoplay.' }),
    );
    return body;
  }

  const api = mountArcade(root, ctx, {
    title: 'PLINKO',
    tagline: 'Drop the ball. Where it lands is the multiplier.',
    theme: 'plinko',
    playLabel: 'DROP',
    bets: BETS,
    betIdx: 1,
    board: h('div', { class: 'plinko-wrap' }, canvas),
    tools,
    hint: 'Space to drop · One ball per round, at least 5 seconds each, no autoplay · Dollar tokens are play money',
    playing: 'Dropping…',
    draw: (bet) => drop(rows, risk, bet, randInt),
    animate,
    describe: (o) => `Landed on ${mult(o.mult)}`,
    lock: (on) => [...rowBtns, ...riskBtns].forEach((b) => (b.disabled = on)),
    help,
    destroy: () => cancelAnimationFrame(raf),
  });

  sync();
  document.fonts?.ready.then(render);
  return api;
}
