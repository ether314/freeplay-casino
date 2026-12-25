// Weighing Scale: ten weights marked 1 to 10 are put on the left or right pan of a scale one at a time, each side with equal chance. The scale tips by the difference of the two pans (never 0,
// since the weights add up to 55). The size of the tip pays, in eight bands; a big tip is rare. Return 96.0000%, exact over all 1,024 placements (tools/simulate-weighingscale.mjs). Shared with
// the player-favored Boost (js/games/weighingscale-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { WEIGHTS, PLACEMENTS, BANDS, COUNTS, PAYS, WILD_PAYS, sidesOf, weighOf, bandOf, returnFor } from './weighingscale-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/weighingscale.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountScale(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Weighing Scale', pct: 96 });
}

/** Shared by Weighing Scale (96%) and its Boost (102%): the same scale, bigger pays for the biggest tips. */
export function mountScale(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.weighingscale.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const leftPan = h('div', { class: 'wsc-pan l', 'data-side': 'L', 'aria-hidden': 'true' });
  const rightPan = h('div', { class: 'wsc-pan r', 'data-side': 'R', 'aria-hidden': 'true' });
  const leftTotal = h('b', { class: 'wsc-total', 'data-side': 'L', text: '0' });
  const rightTotal = h('b', { class: 'wsc-total', 'data-side': 'R', text: '0' });
  const beam = h('div', { class: 'wsc-beam', 'aria-hidden': 'true' }, h('span', { class: 'wsc-post' }));
  const pans = h('div', { class: 'wsc-pans' }, h('div', { class: 'wsc-col' }, leftPan, h('div', { class: 'wsc-cap' }, 'Left ', leftTotal)), h('div', { class: 'wsc-col' }, rightPan, h('div', { class: 'wsc-cap' }, 'Right ', rightTotal)));
  const counter = h('div', { class: 'wsc-count', 'aria-hidden': 'true', text: 'Tip: –' });
  const board = h('div', { class: 'wsc-board', role: 'img', 'aria-label': 'A scale with two empty pans' }, beam, pans, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then load the weights. The size of the tip pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'wsc-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'wsc-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const setBeam = (diff) => { beam.style.setProperty('--tilt', `${Math.max(-14, Math.min(14, diff * 0.45)).toFixed(1)}deg`); };
  const clearScale = () => {
    leftPan.replaceChildren(); rightPan.replaceChildren();
    leftTotal.textContent = '0'; rightTotal.textContent = '0';
    setBeam(0);
    counter.textContent = 'Tip: –';
  };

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
    message.textContent = 'Loading weights…';
    board.classList.remove('done');
    ['placement', 'sides', 'left', 'right', 'tip'].forEach((k) => delete board.dataset[k]);
    clearScale();
    const id = Array.from({ length: WEIGHTS }, () => randInt(2)).reduce((acc, bit, i) => acc | (bit << i), 0);
    const sides = sidesOf(id);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    let l = 0, r = 0;
    for (let i = 0; i < WEIGHTS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 30 : 230);
      if (dead) return;
      const chip = h('span', { class: 'wsc-weight', 'data-w': String(i + 1), text: String(i + 1) });
      if (sides[i] === 'R') { rightPan.append(chip); r += i + 1; rightTotal.textContent = String(r); } else { leftPan.append(chip); l += i + 1; leftTotal.textContent = String(l); }
      setBeam(r - l);
      counter.textContent = `Tip: ${Math.abs(r - l)}`;
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 300);
    if (dead) return;
    const w = weighOf(id);
    owed.pay();
    board.classList.add('done');
    board.dataset.placement = String(id);
    board.dataset.sides = sides.join('');
    board.dataset.left = String(w.left);
    board.dataset.right = String(w.right);
    board.dataset.tip = String(w.tip);
    board.setAttribute('aria-label', `Left pan ${w.left}, right pan ${w.right}. The scale tips by ${w.tip} to the ${w.heavier === 'R' ? 'right' : 'left'}.`);
    counter.textContent = `Tip: ${w.tip} to the ${w.heavier === 'R' ? 'right' : 'left'}`;
    const band = bandOf(w.tip);
    const pay = pays[band];
    const line = `The scale tips by ${w.tip}`;
    const payText = pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay);
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      const top = band >= 6;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band === 7) winBanner('BIG TIP', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map((lbl, i) => h('tr', {}, h('td', { text: lbl }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${PLACEMENTS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Ten weights marked 1 to 10 are put on the left or the right pan of a scale, each on its own side with equal chance: all 1,024 placements are equally likely. The scale tips by the difference of the two pans. The weights add up to 55, an odd number, so the pans can never balance and the tip is always odd, from 1 up to 55. The size of the tip pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Tip' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Placements' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for a tip of 1 to 11.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 1,024 equally likely placements. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Ten weights on two pans; the size of the tip pays. ${risk === 'wild' ? 'Wild: a tip of 1 to 11 pays nothing, 47 or more pays ' + fmtX(tables()[7]) + '.' : 'Calm: a tip of 1 to 5 pays ' + fmtX(tables()[0]) + ', 47 or more pays ' + fmtX(tables()[7]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game weighingscale' },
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
