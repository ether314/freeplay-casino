// Fortune Wheel: 32 equal wedges. The wedge is drawn first (wheel-math.js); the wheel only turns to show it.
// No autoplay, and a round takes at least 5 seconds (see arcade-kit.js).
import { h, reducedMotion } from '../ui.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { WEDGES, rtp, winShare, spin } from './wheel-math.js';
import { mountArcade } from './arcade-kit.js';

const SIZE = 560;
const BETS = [100, 200, 500, 1000, 2500];
const N = WEDGES.length;
const TWO_PI = Math.PI * 2;
const A = TWO_PI / N;
const C = SIZE / 2;
const R = 226; // wedge radius
const RIM = 252; // outer rim radius

const mult = (m) => `${m}×`;
const COLORS = { 0.5: '#4f8cff', 1: '#2ec4b6', 1.5: '#7bd88f', 2: '#ffd166', 3: '#ff9f43', 5: '#ff6b6b', 10: '#ff3d81' };
const TEXT = { 0.5: '#ffffff', 1: '#032a27', 1.5: '#06240f', 2: '#2a1c00', 3: '#2a1200', 5: '#2a0000', 10: '#ffffff' };
const indexUnder = (theta) => Math.floor((((-theta % TWO_PI) + TWO_PI) % TWO_PI) / A);

export function mount(root, ctx) {
  let theta = Math.random() * TWO_PI;
  let flap = 0;
  let landed = -1;
  let pulse = 0;
  let raf = 0;
  const dpr = Math.min(2, window.devicePixelRatio || 1);

  const canvas = h('canvas', { class: 'fw-canvas', role: 'img', 'aria-label': `Fortune wheel with ${N} wedges. Half of them pay nothing; the best pays ${mult(Math.max(...WEDGES))}.` });
  canvas.width = Math.round(SIZE * dpr);
  canvas.height = Math.round(SIZE * dpr);
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  function wedgePath(i) {
    const a0 = theta + i * A - Math.PI / 2;
    g.beginPath();
    g.moveTo(C, C);
    g.arc(C, C, R, a0, a0 + A);
    g.closePath();
  }

  function render() {
    g.clearRect(0, 0, SIZE, SIZE);
    // rim with bulbs
    const rim = g.createRadialGradient(C, C, RIM - 40, C, C, RIM + 6);
    rim.addColorStop(0, '#7a4b00');
    rim.addColorStop(0.55, '#e9b92f');
    rim.addColorStop(0.8, '#fff1b0');
    rim.addColorStop(1, '#8a5200');
    g.save();
    g.shadowColor = 'rgba(0, 0, 0, 0.55)';
    g.shadowBlur = 26;
    g.shadowOffsetY = 12;
    g.fillStyle = rim;
    g.beginPath();
    g.arc(C, C, RIM, 0, TWO_PI);
    g.fill();
    g.restore();
    for (let i = 0; i < N; i++) {
      const a = theta * 0.5 + i * A;
      const lit = (i + Math.floor(theta * 6)) % 2 === 0;
      g.fillStyle = lit ? '#fffbe0' : '#b8780a';
      g.shadowColor = lit ? 'rgba(255, 240, 160, 0.9)' : 'transparent';
      g.shadowBlur = lit ? 8 : 0;
      g.beginPath();
      g.arc(C + Math.cos(a) * (RIM - 12), C + Math.sin(a) * (RIM - 12), 3.6, 0, TWO_PI);
      g.fill();
    }
    g.shadowBlur = 0;
    // wedges
    for (let i = 0; i < N; i++) {
      const m = WEDGES[i];
      wedgePath(i);
      g.fillStyle = m === 0 ? '#2b1659' : COLORS[m];
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(10, 4, 32, 0.55)';
      g.stroke();
    }
    // shading so the wheel reads as a solid disc
    const shade = g.createRadialGradient(C, C, 20, C, C, R);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
    shade.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    shade.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
    g.fillStyle = shade;
    g.beginPath();
    g.arc(C, C, R, 0, TWO_PI);
    g.fill();
    // labels
    g.textBaseline = 'middle';
    for (let i = 0; i < N; i++) {
      const m = WEDGES[i];
      g.save();
      g.translate(C, C);
      g.rotate(theta + (i + 0.5) * A - Math.PI / 2);
      if (m === 0) {
        g.fillStyle = 'rgba(255, 255, 255, 0.22)';
        g.beginPath();
        g.arc(R - 24, 0, 3.2, 0, TWO_PI);
        g.fill();
      } else {
        g.fillStyle = TEXT[m];
        g.font = `${m >= 10 ? 26 : 22}px "Lilita One", system-ui, sans-serif`;
        g.textAlign = 'right';
        g.fillText(mult(m), R - 14, 1);
      }
      g.restore();
    }
    // the wedge that won
    if (landed >= 0) {
      wedgePath(landed);
      g.fillStyle = `rgba(255, 255, 255, ${0.18 + 0.22 * pulse})`;
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = '#fff';
      g.stroke();
    }
    // hub
    const hub = g.createRadialGradient(C - 8, C - 10, 4, C, C, 50);
    hub.addColorStop(0, '#fffbe0');
    hub.addColorStop(0.5, '#e9b92f');
    hub.addColorStop(1, '#7a4b00');
    g.fillStyle = hub;
    g.beginPath();
    g.arc(C, C, 46, 0, TWO_PI);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#3a2200';
    g.stroke();
    g.fillStyle = '#3a2200';
    g.font = '20px "Lilita One", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('GEM', C, C - 1);
    // pointer, kicked sideways by every wedge that passes
    g.save();
    g.translate(C, C - RIM - 4);
    g.rotate(flap);
    g.shadowColor = 'rgba(0, 0, 0, 0.5)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 4;
    const ptr = g.createLinearGradient(0, 0, 0, 50);
    ptr.addColorStop(0, '#ffffff');
    ptr.addColorStop(1, '#ffb347');
    g.fillStyle = ptr;
    g.beginPath();
    g.moveTo(-17, 0);
    g.lineTo(17, 0);
    g.lineTo(0, 54);
    g.closePath();
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#3a2200';
    g.stroke();
    g.restore();
  }

  function animate(outcome, { alive }) {
    return new Promise((resolve) => {
      landed = -1;
      const theta0 = theta;
      const turns = 5 + randInt(2);
      const target = ((((-(outcome.wedge + outcome.offset) * A - theta0) % TWO_PI) + TWO_PI) % TWO_PI);
      const delta = target + turns * TWO_PI;
      const dur = reducedMotion() ? 500 : 4700;
      const t0 = performance.now();
      let lastIdx = indexUnder(theta0);
      let lastTick = 0;
      let settleStart = 0;

      const frame = (now) => {
        raf = 0;
        if (!alive()) return resolve();
        if (settleStart) {
          const u = Math.min(1, (now - settleStart) / (reducedMotion() ? 100 : 900));
          pulse = 0.5 + 0.5 * Math.sin(u * Math.PI * 5);
          flap *= 0.85;
          render();
          if (u < 1) raf = requestAnimationFrame(frame);
          else {
            pulse = 1;
            render();
            resolve();
          }
          return;
        }
        const u = Math.min(1, (now - t0) / dur);
        theta = theta0 + delta * (1 - Math.pow(1 - u, 3.6));
        const idx = indexUnder(theta);
        if (idx !== lastIdx) {
          lastIdx = idx;
          flap = 0.55;
          if (now - lastTick > 45) {
            sfx('click');
            lastTick = now;
          }
        }
        flap *= 0.86;
        render();
        if (u < 1) raf = requestAnimationFrame(frame);
        else {
          theta = theta0 + delta;
          landed = outcome.wedge;
          if (outcome.mult > 0) sfx('chime', Math.min(7, Math.round(outcome.mult)));
          settleStart = now;
          raf = requestAnimationFrame(frame);
        }
      };
      raf = requestAnimationFrame(frame);
    });
  }

  const odds = h('p', { class: 'arcade-odds', text: `Pays back ${(rtp() * 100).toFixed(1)}% on average · half of all spins land on 0× · ${(winShare() * 100).toFixed(0)}% return more than your bet · top wedge ${mult(Math.max(...WEDGES))}` });

  function help() {
    const counts = {};
    for (const m of WEDGES) counts[m] = (counts[m] || 0) + 1;
    const keys = Object.keys(counts).map(Number).sort((a, b) => b - a);
    return h(
      'div',
      { class: 'paytable' },
      h('table', { class: 'arcade-table' }, h('tbody', {}, h('tr', {}, h('th', { text: 'Wedge' }), keys.map((k) => h('td', { text: mult(k) }))), h('tr', {}, h('th', { text: 'Wedges' }), keys.map((k) => h('td', { text: String(counts[k]) }))), h('tr', {}, h('th', { text: 'Chance' }), keys.map((k) => h('td', { text: ((100 * counts[k]) / N).toFixed(1) + '%' }))))),
      h('p', { class: 'muted', text: `There are ${N} equal wedges, so every wedge is exactly a 1 in ${N} chance. The wedge is chosen before the wheel moves; the spin only shows it. The multipliers add up to 31, so the wheel pays back 31 / 32 = ${(rtp() * 100).toFixed(3)}% on average.` }),
      h('p', { class: 'honest', text: 'Half of all spins land on 0×, and about 19% more return only half your bet, so most spins lose money. A spin that returns no more than your bet gets no celebration. Each round takes at least 5 seconds and there is no autoplay.' }),
    );
  }

  const api = mountArcade(root, ctx, {
    title: 'FORTUNE WHEEL',
    tagline: 'Spin the wheel. The wedge under the pointer is your multiplier.',
    theme: 'wheel',
    playLabel: 'SPIN',
    bets: BETS,
    betIdx: 1,
    board: h('div', { class: 'fw-wrap' }, canvas),
    tools: h('div', { class: 'arcade-tools' }, odds),
    hint: 'Space to spin · One spin per round, at least 5 seconds each, no autoplay · Dollar tokens are play money',
    playing: 'Spinning…',
    draw: (bet) => spin(bet, randInt),
    animate,
    describe: (o) => `Landed on ${mult(o.mult)}`,
    help,
    destroy: () => cancelAnimationFrame(raf),
  });

  render();
  document.fonts?.ready.then(render);
  return api;
}
