// Gap Fill: three different numbers are drawn from 1 to 9 and shown on a number line, with the gaps between neighbors labeled. The smaller gap
// decides the pay: 1 pays 0.2x, 2 pays 1x, 3 pays 4x, 4 (only 1-5-9) pays 9.84x. Return 96.0000%, exact over all 84 draws (tools/simulate-gapfill.mjs).
// Shared with the player-favored Boost (js/games/gapfill-boost.js).
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { MAX, DRAWS, PAYS, WILD_PAYS, minGap, returnFor } from './gapfill-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [0, 49, 25, 9, 1]; // draws by smallest gap, counted in tools/simulate-gapfill.mjs

export function mount(root, ctx) {
  return mountGap(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Gap Fill', pct: 96 });
}

/** Shared by Gap Fill (96%) and its Boost (102%): the same draw and rule, a bigger gap-4 pay. */
export function mountGap(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.gapfill.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const cells = Array.from({ length: MAX }, (_, i) => h('div', { class: 'gf-cell', 'data-n': String(i + 1) }, h('b', { text: String(i + 1) })));
  const gaps = h('div', { class: 'gf-gaps', 'aria-hidden': 'true' });
  const line = h('div', { class: 'gf-line', role: 'img', 'aria-label': 'Number line from 1 to 9, no numbers drawn yet' }, h('div', { class: 'gf-cells' }, cells), gaps);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal three numbers from 1 to 9. A wider smallest gap pays more.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'gf-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'gf-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function pickRisk(id) {
    if (busy) return;
    risk = id;
    try { localStorage.setItem(RISK_KEY, id); } catch { /* blocked storage: the choice is just not remembered */ }
    riskBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.risk === id ? 'true' : 'false'));
    sfx('chip');
    hintEl.textContent = hintText();
  }
  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }
  function paint() {
    dealBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    riskBtns.forEach((b) => (b.disabled = busy));
  }

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    line.classList.remove('done');
    cells.forEach((c) => c.classList.remove('drawn', 'tight'));
    gaps.replaceChildren();
    delete line.dataset.drawn;
    const drawn = shuffle(Array.from({ length: MAX }, (_, i) => i + 1)).slice(0, 3);
    const pays = tables();
    const ret = returnFor(stake, drawn, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (const n of drawn) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 150 : 380);
      if (dead) return;
      cells[n - 1].classList.add('drawn');
      sfx('card');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    const sorted = [...drawn].sort((a, b) => a - b);
    const g = minGap(sorted);
    owed.pay();
    // label the two gaps; the smaller one is the one that pays
    const g1 = sorted[1] - sorted[0], g2 = sorted[2] - sorted[1];
    [[sorted[0], sorted[1], g1], [sorted[1], sorted[2], g2]].forEach(([a, b, w]) => {
      gaps.append(h('span', { class: 'gf-gap' + (w === g ? ' min' : ''), style: `left:${((a + b) / 2 - 0.5) * (100 / MAX)}%`, text: String(w) }));
    });
    line.classList.add('done');
    line.dataset.drawn = sorted.join(',');
    line.setAttribute('aria-label', `Numbers drawn: ${sorted.join(', ')}. Gaps ${g1} and ${g2}. Smallest gap ${g}.`);
    const pay = pays[g];
    const text = `${sorted.join(', ')}: gaps ${g1} and ${g2}, smallest gap ${g}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${text}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${text}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(g >= 3 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${text}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(g >= 3 ? 90 : 50);
      if (g >= 3) winBanner(g === 4 ? 'PERFECT SPREAD' : 'WIDE SPREAD', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = [1, 2, 3, 4].map((k) => h('tr', {}, h('td', { text: String(k) }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${COUNTS[k]} of ${DRAWS}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Three different numbers are drawn from 1 to 9, all 84 possible draws equally likely. Put them in order and look at the two gaps between neighbors: the smaller gap decides the pay, as a multiple of your stake with the stake back inside it. The wider the smallest gap, the more spread out the numbers, and the more it pays.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Smallest gap' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Draws' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'A smallest gap of 4 is the single draw 1, 5 and 9 (1 in 84). A gap of 1 happens in 49 of 84 draws (58.33%).' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 84 equally likely draws. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Three numbers from 1 to 9. The smaller gap between neighbors pays. ${risk === 'wild' ? 'Wild: a gap of 1 pays nothing, 4 pays ' + fmtX(tables()[4]) + '.' : 'Calm: a gap of 1 pays ' + fmtX(tables()[1]) + ', 4 pays ' + fmtX(tables()[4]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game gapfill' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      line,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return { unmount() { dead = true; offSpace(); owed.close(); } };
}
