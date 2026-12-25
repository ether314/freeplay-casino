// Tightrope: a marker starts in the middle of a rope with three steps each side and is moved by up to 14 coin flips, one step right for heads and one left for tails. Reaching either end drops it
// off and stops the walk; it can only fall on an odd step (3 to 13). The step it falls on, or staying on all 14, pays. Return 96.0000%, exact over all 16,384 flip lists
// (tools/simulate-tightrope.mjs). Shared with the player-favored Boost (js/games/tightrope-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { EDGE, STEPS, LISTS, BANDS, COUNTS, PAYS, WILD_PAYS, flipsOf, walk, bandOf, returnFor } from './tightrope-math.js';

const CHIPS = [100, 500, 1000, 5000];
const ART = 'assets/tightrope/'; // the rendered stage (tools/assets/tightrope-stage.py), 2x: the 372 px board is 744 px wide
/** The rendered stage shows once all its pictures have loaded. Until then, or if one is missing, the CSS stage stays and no broken picture shows. */
function artReady(stage, pictures) {
  Promise.all(pictures.map((src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(true); i.onerror = () => ok(false); i.src = src; })))
    .then((loaded) => { if (loaded.every(Boolean)) stage.classList.add('trp-art'); });
}
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountRope(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Tightrope', pct: 96 });
}

/** Shared by Tightrope (96%) and its Boost (102%): the same rope, small changes in the pays. */
export function mountRope(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.tightrope.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const cells = Array.from({ length: 2 * EDGE + 1 }, (_, i) => h('div', { class: 'trp-cell' + (Math.abs(i - EDGE) === EDGE ? ' edge' : '') + (i === EDGE ? ' mid' : ''), 'data-pos': String(i - EDGE), 'aria-hidden': 'true' }, h('small', { text: i - EDGE > 0 ? `+${i - EDGE}` : String(i - EDGE) }), h('b', { text: '' })));
  // The rendered stage (tools/assets/tightrope-stage.py): its pictures replace the CSS tent, posts and coin once all three have loaded (artReady).
  const walker = h('div', { class: 'trp-walker', 'aria-hidden': 'true', 'data-pos': '0' }, h('i', { class: 'trp-pole' }), h('i', { class: 'trp-coin' }),
    h('img', { class: 'trp-sprite walk', src: ART + 'walker-144.webp', alt: '', 'aria-hidden': 'true', draggable: 'false' }),
    h('img', { class: 'trp-sprite fall', src: ART + 'walker-fall-144.webp', alt: '', 'aria-hidden': 'true', draggable: 'false' }));
  const stage = h('div', { class: 'trp-stage', 'aria-hidden': 'true' }, h('i', { class: 'trp-tent' }), h('i', { class: 'trp-post l' }), h('i', { class: 'trp-post r' }), h('i', { class: 'trp-line' }), walker);
  artReady(stage, [ART + 'backdrop-744.webp', ART + 'walker-144.webp', ART + 'walker-fall-144.webp']);
  const rope = h('div', { class: 'trp-rope' }, cells);
  const steps = h('div', { class: 'trp-steps', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'trp-count', 'aria-hidden': 'true', text: 'Step: –' });
  const board = h('div', { class: 'trp-board', role: 'img', 'aria-label': 'A rope with a marker in the middle' }, stage, rope, steps, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then flip. The step the marker falls on pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'trp-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'trp-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const placeMarker = (pos, fell = false) => {
    cells.forEach((c, i) => { const here = i - EDGE === pos; c.classList.toggle('here', here); c.classList.toggle('fell', here && fell); c.querySelector('b').textContent = here ? (fell ? '✕' : '●') : ''; });
    // the walker stands over the same cell: the cells are 1/7 of the rope each, so its centre is (pos + EDGE + 0.5) / 7 across
    walker.dataset.pos = String(pos);
    // the position goes to the stylesheet as --trp-x: the plain CSS marker is held further in when it falls, the rendered one is not
    walker.style.setProperty('--trp-x', `${((pos + EDGE + 0.5) / (2 * EDGE + 1)) * 100}%`);
    walker.classList.toggle('fell', fell);
    walker.classList.toggle('fell-l', fell && pos < 0);
    walker.classList.toggle('fell-r', fell && pos > 0);
  };
  const clearRope = () => { placeMarker(0); steps.replaceChildren(); counter.textContent = 'Step: –'; };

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
    message.textContent = 'Flipping…';
    board.classList.remove('done');
    ['flips', 'path', 'fell', 'side'].forEach((k) => delete board.dataset[k]);
    clearRope();
    const id = Array.from({ length: STEPS }, () => randInt(2)).reduce((acc, bit, i) => acc | (bit << i), 0);
    const w = walk(flipsOf(id));
    const flips = flipsOf(id);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    const taken = w.path.length - 1;
    for (let i = 1; i <= taken; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 40 : 260, () => !dead);
      if (dead) return;
      steps.append(h('span', { class: 'trp-step ' + (flips[i - 1] ? 'r' : 'l'), 'data-step': flips[i - 1] ? 'R' : 'L', text: flips[i - 1] ? '→' : '←' }));
      placeMarker(w.path[i], Math.abs(w.path[i]) === EDGE);
      counter.textContent = `Step: ${i}`;
      sfx('click');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 300, () => !dead);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.flips = flips.slice(0, taken).map((f) => (f ? 'R' : 'L')).join('');
    board.dataset.path = w.path.join(',');
    board.dataset.fell = String(w.fell);
    board.dataset.side = w.side || '';
    board.dataset.list = String(id);
    board.setAttribute('aria-label', w.fell ? `The marker fell off the ${w.side} end on step ${w.fell}.` : `The marker stayed on the rope for all ${STEPS} steps.`);
    counter.textContent = w.fell ? `Fell off the ${w.side} on step ${w.fell}` : `Stayed on all ${STEPS} steps`;
    const band = bandOf(w);
    const pay = pays[band];
    const line = w.fell ? `Fell off the ${w.side} end on step ${w.fell}` : `Stayed on for all ${STEPS} steps`;
    const payText = pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay);
    if (ret < stake) {
      sfx('click');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      const top = band >= 4;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band === 5) winBanner('LONG WALK', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map((lbl, i) => h('tr', {}, h('td', { text: lbl }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${LISTS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A marker stands in the middle of a rope with three steps of rope on each side. It is moved by up to 14 coin flips, one step right for heads and one step left for tails: all 16,384 flip lists are equally likely. If it reaches either end (3 steps from the middle) it falls off and the walk stops, which can only happen on an odd step: 3, 5, 7, 9, 11 or 13. The step it falls on, or staying on for all 14 steps, pays as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Walk' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Lists' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the marker falls on step 3.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 16,384 equally likely flip lists. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A marker on a rope moves one step per coin flip and falls off at either end; the step it falls on pays. ${risk === 'wild' ? 'Wild: falling on step 3 pays nothing, step 13 pays ' + fmtX(tables()[5]) + '.' : 'Calm: falling on step 3 pays ' + fmtX(tables()[0]) + ', step 13 pays ' + fmtX(tables()[5]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  placeMarker(0);
  paint();
  root.append(
    h('section', { class: 'game tightrope' },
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
