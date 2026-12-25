// Balance Beam: six chips numbered 1 to 6 are split three and three onto a seesaw at random. The beam tips toward the heavier pan, and the pay grows with
// how lopsided it is: a difference of 1 pays 0.1x, 3 pays 0.4x, 5 pays 1x, 7 pays 2x, 9 pays 4.1x. Return 96.0000%, exact over all 20 splits
// (tools/simulate-balancebeam.mjs). Shared with the player-favored Boost (js/games/balancebeam-boost.js). With reduced motion the beam does not swing.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { CHIPS, SPLITS, PAYS, WILD_PAYS, difference, returnFor } from './balancebeam-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/balancebeam.css'); // this game's sheet loads with the game, not with every page

const CHIP_KEYS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = { 1: 6, 3: 6, 5: 4, 7: 2, 9: 2 }; // splits by difference, counted in tools/simulate-balancebeam.mjs

export function mount(root, ctx) {
  return mountBeam(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Balance Beam', pct: 96 });
}

/** Shared by Balance Beam (96%) and its Boost (102%): the same chips and rule, a bigger top pay. */
export function mountBeam(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.balancebeam.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const chipEl = (n) => h('span', { class: 'bb-chip', 'data-n': String(n), text: String(n) });
  const leftPan = h('div', { class: 'bb-pan left' });
  const rightPan = h('div', { class: 'bb-pan right' });
  const beam = h('div', { class: 'bb-beam' }, leftPan, rightPan);
  const board = h('div', { class: 'bb-board', role: 'img', 'aria-label': 'A balance with two empty pans, not dealt yet' }, beam, h('div', { class: 'bb-post', 'aria-hidden': 'true' }));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal six chips onto the beam. A lopsided beam pays more.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'bb-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'bb-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIP_KEYS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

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
    board.classList.remove('done');
    beam.style.setProperty('--tilt', '0deg');
    leftPan.replaceChildren();
    rightPan.replaceChildren();
    const order = shuffle([...CHIPS]);
    const left = order.slice(0, 3).sort((a, b) => a - b);
    const right = order.slice(3).sort((a, b) => a - b);
    const pays = tables();
    const ret = returnFor(stake, left, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (let i = 0; i < 6; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 70 : 170);
      if (dead) return;
      (i % 2 === 0 ? leftPan : rightPan).append(chipEl(i % 2 === 0 ? left[i / 2] : right[(i - 1) / 2]));
      sfx('card');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    const diff = difference(left);
    const heavier = left.reduce((a, b) => a + b, 0) > right.reduce((a, b) => a + b, 0) ? 'left' : 'right';
    owed.pay();
    // the beam tips toward the heavier pan: up to 14 degrees for the biggest difference of 9
    beam.style.setProperty('--tilt', `${(heavier === 'left' ? -1 : 1) * Math.round((diff / 9) * 14 * 10) / 10}deg`);
    if (!reducedMotion()) sfx('stop');
    board.classList.add('done');
    board.dataset.diff = String(diff);
    board.dataset.heavier = heavier;
    board.setAttribute('aria-label', `Left pan ${left.join(', ')} weighs ${left.reduce((a, b) => a + b, 0)}, right pan ${right.join(', ')} weighs ${right.reduce((a, b) => a + b, 0)}. Difference ${diff}.`);
    const pay = pays[diff];
    const line = `${left.reduce((a, b) => a + b, 0)} against ${right.reduce((a, b) => a + b, 0)}: a difference of ${diff}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(diff >= 7 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(diff >= 7 ? 90 : 50);
      if (diff === 9) winBanner('TIPPED OVER', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = [1, 3, 5, 7, 9].map((k) => h('tr', {}, h('td', { text: String(k) }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${COUNTS[k]} of ${SPLITS}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Six chips numbered 1 to 6 weigh their numbers (21 in all). Three go on the left pan and three on the right, chosen at random: all 20 splits are equally likely. The beam tips toward the heavier pan. The pay depends on the difference between the pans, as a multiple of your stake with the stake back inside it, and a lopsided beam pays more.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Difference' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Splits' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'A difference of 9 is 1-2-3 against 4-5-6, either way round: 2 splits in 20 (1 in 10).' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 20 equally likely splits. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six chips split three and three. The bigger the difference between the pans, the more it pays. ${risk === 'wild' ? 'Wild: a difference of 1 or 3 pays nothing, 9 pays ' + fmtX(tables()[9]) + '.' : 'Calm: 1 pays ' + fmtX(tables()[1]) + ', 9 pays ' + fmtX(tables()[9]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game balancebeam' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return { unmount() { dead = true; offSpace(); owed.close(); } };
}
