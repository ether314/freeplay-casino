// Gem Scratch: scratch a card and match three of the same prize to win it. The card is drawn first (scratch-math.js);
// the foil only hides it, so scratching is just a way to reveal what is already decided. "Reveal all" does the same.
// No autoplay, and a card takes at least 5 seconds (see arcade-kit.js).
import { h, fmt } from '../ui.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { PRIZES, TOTAL_WEIGHT, TIER_SYMBOL, rtp, winShare, draw } from './scratch-math.js';
import { mountArcade } from './arcade-kit.js';

const BETS = [100, 200, 500, 1000];
const mult = (m) => `${m}×`;

export function mount(root, ctx) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let active = false; // a card is in play and can be scratched
  let down = false;
  let last = null;
  let lastSound = 0;
  let current = null;
  let finish = () => {};

  const cells = Array.from({ length: 9 }, () => h('div', { class: 'sc-cell' }, h('img', { class: 'sc-gem', alt: '', draggable: 'false', src: 'assets/symbols/star.svg' }), h('span', { class: 'sc-amt', text: '?' })));
  const foil = h('canvas', { class: 'sc-foil', 'aria-hidden': 'true' });
  const field = h('div', { class: 'sc-field' }, h('div', { class: 'sc-grid' }, cells), foil);
  const card = h('div', { class: 'sc-card' }, h('div', { class: 'sc-title', text: 'MATCH 3 TO WIN' }), field);
  const fctx = foil.getContext('2d', { willReadFrequently: true });

  function paintFoil() {
    const r = field.getBoundingClientRect();
    const w = Math.max(40, Math.round(r.width));
    const hh = Math.max(40, Math.round(r.height));
    foil.width = Math.round(w * dpr);
    foil.height = Math.round(hh * dpr);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.globalCompositeOperation = 'source-over';
    const grad = fctx.createLinearGradient(0, 0, w, hh);
    [[0, '#c9ccd6'], [0.25, '#f6f7fc'], [0.5, '#9aa1b5'], [0.75, '#e4e7f0'], [1, '#a7adc0']].forEach(([o, c]) => grad.addColorStop(o, c));
    fctx.fillStyle = grad;
    fctx.fillRect(0, 0, w, hh);
    for (let i = 0; i < 220; i++) {
      fctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.4})`;
      fctx.fillRect(Math.random() * w, Math.random() * hh, 2, 2);
    }
    fctx.strokeStyle = 'rgba(80, 90, 120, 0.12)';
    fctx.lineWidth = 6;
    for (let x = -hh; x < w; x += 26) {
      fctx.beginPath();
      fctx.moveTo(x, hh);
      fctx.lineTo(x + hh, 0);
      fctx.stroke();
    }
    fctx.fillStyle = 'rgba(52, 62, 96, 0.55)';
    fctx.font = `${Math.round(w / 9)}px "Lilita One", system-ui, sans-serif`;
    fctx.textAlign = 'center';
    fctx.textBaseline = 'middle';
    fctx.fillText('SCRATCH HERE', w / 2, hh / 2);
    fctx.globalCompositeOperation = 'destination-out';
  }

  const point = (e) => {
    const r = foil.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * foil.width) / dpr / r.width, y: ((e.clientY - r.top) * foil.height) / dpr / r.height };
  };
  function erase(a, b) {
    fctx.lineWidth = Math.max(28, foil.width / dpr / 11);
    fctx.lineCap = 'round';
    fctx.lineJoin = 'round';
    fctx.strokeStyle = '#000';
    fctx.beginPath();
    fctx.moveTo(a.x, a.y);
    fctx.lineTo(b.x, b.y);
    fctx.stroke();
  }
  function cleared() {
    const step = Math.max(4, Math.round(14 * dpr));
    const data = fctx.getImageData(0, 0, foil.width, foil.height).data;
    let total = 0;
    let gone = 0;
    for (let y = 0; y < foil.height; y += step) {
      for (let x = 0; x < foil.width; x += step) {
        total++;
        if (data[(y * foil.width + x) * 4 + 3] < 40) gone++;
      }
    }
    return gone / total;
  }

  foil.addEventListener('pointerdown', (e) => {
    if (!active) return;
    down = true;
    try {
      foil.setPointerCapture(e.pointerId); // keep scratching even if the pointer leaves the card
    } catch {
      /* not every pointer can be captured */
    }
    last = point(e);
    erase(last, last);
    e.preventDefault();
  });
  foil.addEventListener('pointermove', (e) => {
    if (!down || !active) return;
    const p = point(e);
    erase(last, p);
    last = p;
    const now = performance.now();
    if (now - lastSound > 130) {
      sfx('card');
      lastSound = now;
    }
  });
  const release = () => {
    if (!down) return;
    down = false;
    if (active && cleared() >= 0.55) finish(); // enough is scratched: show the rest
  };
  foil.addEventListener('pointerup', release);
  foil.addEventListener('pointercancel', release);

  const revealBtn = h('button', { class: 'pm-btn', type: 'button', disabled: true, text: 'Reveal all', onclick: () => finish() });
  const odds = h('p', { class: 'arcade-odds', text: `Pays back ${(rtp() * 100).toFixed(1)}% on average · ${(winShare() * 100).toFixed(0)}% of cards win something · only ${((100 * PRIZES.filter((p) => p.m > 1).reduce((s, p) => s + p.w, 0)) / TOTAL_WEIGHT).toFixed(0)}% win more than the card cost · top prize ${mult(PRIZES[PRIZES.length - 1].m)}` });

  // Fills the card from a draw that is already decided, covers it with fresh foil, and waits for it to be revealed.
  function animate(outcome, { bet, kit }) {
    current = outcome;
    cells.forEach((cell, i) => {
      const v = outcome.grid[i];
      cell.className = 'sc-cell';
      cell.querySelector('img').src = `assets/symbols/${TIER_SYMBOL[v]}.svg`;
      cell.querySelector('.sc-amt').textContent = fmt(bet * v);
    });
    foil.classList.remove('gone');
    paintFoil();
    active = true;
    revealBtn.disabled = false;
    kit.winLines.textContent = 'Scratch the card, or press Reveal all.';
    return new Promise((resolve) => {
      finish = () => {
        if (!active) return;
        active = false;
        down = false;
        revealBtn.disabled = true;
        foil.classList.add('gone');
        setTimeout(() => {
          if (current.m) {
            current.hits.forEach((i) => cells[i].classList.add('hit'));
            cells.forEach((cell, i) => !current.hits.includes(i) && cell.classList.add('dim'));
          }
          resolve();
        }, 480);
      };
    });
  }

  function help() {
    const rows = PRIZES.map((p) => h('tr', {}, h('th', { text: mult(p.m) }), h('td', { text: ((100 * p.w) / TOTAL_WEIGHT).toFixed(p.w < 100 ? 3 : 1) + '%' }), h('td', { text: `1 in ${Math.round(TOTAL_WEIGHT / p.w).toLocaleString('en-US')}` })));
    return h(
      'div',
      { class: 'paytable' },
      h('table', { class: 'arcade-table wide' }, h('thead', {}, h('tr', {}, h('th', { text: 'Match 3 of' }), h('th', { text: 'Chance per card' }), h('th', { text: 'Odds' }))), h('tbody', {}, rows)),
      h('p', { class: 'muted', text: `Whether a card wins, and which prize, is drawn when you buy it. The nine cells are then laid out to agree with that draw: a winner shows its prize exactly three times, and no card shows any prize three times unless it won. The table pays back ${(rtp() * 100).toFixed(1)}% on average.` }),
      h('p', { class: 'honest', text: `Only ${(winShare() * 100).toFixed(0)}% of cards win anything, and many of those return only your card price back or a little more. A card that returns no more than it cost gets no celebration. Scratching is just a way to uncover the result, and Reveal all does the same. Each card takes at least 5 seconds and there is no autoplay.` }),
    );
  }

  const api = mountArcade(root, ctx, {
    title: 'GEM SCRATCH',
    tagline: 'Buy a card, scratch it, match 3 prizes to win.',
    theme: 'scratch',
    playLabel: 'BUY CARD',
    bets: BETS,
    betIdx: 1,
    board: h('div', { class: 'scratch-wrap' }, card),
    tools: h('div', { class: 'arcade-tools' }, h('div', { class: 'arcade-opts' }, revealBtn), odds),
    hint: 'Space to buy a card · One card per round, at least 5 seconds each, no autoplay · Dollar tokens are play money',
    playing: 'Dealing your card…',
    draw: (bet) => draw(bet, randInt),
    animate,
    describe: (o) => (o.m ? `Three matching ${mult(o.m)} prizes` : 'No three matching'),
    help,
    destroy: () => {
      active = false;
    },
  });

  requestAnimationFrame(() => {
    paintFoil();
    document.fonts?.ready.then(() => !active && !current && paintFoil());
  });
  return api;
}
